// Isolation (web Opus). Times are measured from sample zero, independent of device rate.
let songBuffer, songAudio, songSource, songGain, songFrame, songStart = 0, songOffset = 0;
let songChart = [], songIndex = 0, songActive = [], songPreparing = false;
const songLead = 2, songTravel = 1.65;
const lastSongMiss = new Map();
let songDelay = 0;
function songTime() { return songSource ? songOffset + songAudio.currentTime - songStart : songOffset; }
const songLaneColors = {A:'#53e5ff',D:'#bb91ff',J:'#ff80b5',L:'#ffd76b'};
function renderSongRules() {
    const rows = currentLang === 'id' ? [
        'Pilih Isolation, lalu batas miss 10, 25, atau 40. Ronde berakhir saat batas tercapai atau lagu selesai.',
        'Tekan A/D/J/L di keyboard, atau sentuh jalur di layar. Note ◆ pada dua jalur harus ditekan bersamaan.',
        'Tekan saat pusat note menyentuh garis. Perfect sampai 60 ms, Good sampai 140 ms. Note terlewat menambah 1 miss. Menekan tanpa note yang bisa dinilai menambah 2 miss.',
        'Jalur note diacak setiap mulai, restart, dan replay. Waktu ketukan pada chart tetap mengikuti lagu.',
        'Pause lewat tombol ⏸ atau ESC. Pindah tab atau jendela menjeda permainan. Restart mengulang lagu dan mempertahankan batas miss.',
        'Song Mode belum memiliki pilihan difficulty. Untuk memberi catatan beat, gunakan waktu lagu pada indikator ISOLATION setelah hitungan mundur.'
    ] : currentLang === 'ja' ? [
        'Isolation を選び、ミス上限を 10・25・40 から選択。上限到達または曲の終了でラウンド終了。',
        'A/D/J/L キー、または画面のレーンをタッチ。2 レーンの ◆ は同時押し。',
        'ノート中心がラインに来たら入力。Perfect は60ms以内、Good は140ms以内。見逃しはミス+1、空打ちは+2。',
        '開始・リスタート・リプレイごとにレーンをランダム化。チャートの時刻は維持。',
        '⏸ または ESC で一時停止。別タブやウィンドウへの移動でも停止。リスタートでは曲を最初から再生しミス上限は維持。',
        '難易度選択はありません。タイミングの報告にはカウントダウン後の ISOLATION 曲時間を使用。'
    ] : [
        'Select Isolation and a miss limit of 10, 25 or 40. The round ends at the limit or when the song finishes.',
        'Use A/D/J/L or touch the screen lanes. Two ◆ notes must be hit together.',
        'Hit when the note center meets the line. Perfect is within 60 ms, Good within 140 ms. A missed note adds 1 miss. An empty hit adds 2 misses.',
        'Lanes shuffle on every start, restart and replay. Chart hit times stay aligned to the song timeline.',
        'Pause with ⏸ or ESC. Switching tabs or windows pauses play. Restart begins the song again and keeps the miss limit.',
        'There is no difficulty selector. Use the ISOLATION song clock after the countdown when reporting musical timing.'
    ];
    return `<section id="song-rules" style="text-align:left;line-height:1.6;padding:12px;overflow-wrap:anywhere"><h3>Song Mode · Isolation</h3><ul>${rows.map(row=>`<li>${row}</li>`).join('')}</ul></section>`;
}
function decorateSongChart(notes) {
    const orders = ['ADJL', 'LJDA', 'ALDJ', 'DAJL', 'AJDL', 'JALD'];
    const result = [];
    let lastTime = -1, lastKey = '';
    notes.forEach((entry, i) => {
        const phrase = Math.floor(entry.time / 4.8);
        const order = orders[phrase % orders.length];
        let key = order[i % 4];
        if (key === lastKey && entry.time-lastTime<0.65) key=order[(i+1)%4];
        const pattern = phrase%3===0 ? 'sweep' : phrase%3===1 ? 'alternate' : 'jump';
        const note = {...entry,key,pattern,color:songLaneColors[key]};
        result.push(note);
        // Sparse two-hand accents, at most one pair per 19.2-second phrase.
        if (entry.time>24 && entry.time<188 && phrase%4===1 && !result.some(n=>n.pattern==='chord' && Math.floor(n.time/4.8)===phrase)) {
            const partner = {A:'J',D:'L',J:'A',L:'D'}[key];
            const previous = result.slice(0,-1).findLast(n=>n.key===partner);
            const next = notes[i+1];
            if ((!previous || entry.time-previous.time>0.45) && (!next || next.time-entry.time>0.45)) {
                note.pattern='chord';
                result.push({...note,key:partner,color:songLaneColors[partner]});
            }
        }
        lastKey=key;lastTime=entry.time;
    });
    return result;
}
function showSongSetup() {
    const id = currentLang === 'id', ja = currentLang === 'ja';
    showMenu(`<h1>♫ Song Mode</h1><h2>Isolation</h2><p>A D J L · 3:19</p>
        <p>${ja?'ラインにノートの中心を合わせよう':id?'Tekan saat tengah note menyentuh garis.':'Hit when the note center meets the line.'}</p>
        <p>${ja?'色はレーンを示します。◆ は同時押し。':id?'Warna menunjukkan jalur. ◆ berarti dua tombol bersamaan.':'Colors show lanes. ◆ means press two keys together.'}</p>
        <button class="btn btn-blue" onclick="prepareSong()">${ja?'Isolation を選択':id?'PILIH ISOLATION':'SELECT ISOLATION'}</button><p id="song-status" role="status"></p>`);
}
function randomizeSongLanes(chart) {
    const usedAt = new Map(), result = [];
    for (let index=0; index<chart.length;) {
        const group=[];
        const time=chart[index].time;
        while (index<chart.length && chart[index].time===time) group.push(chart[index++]);
        let keys=Object.keys(songLaneColors);
        for (let i=keys.length-1;i>0;i--) {
            const j=Math.floor(Math.random()*(i+1));[keys[i],keys[j]]=[keys[j],keys[i]];
        }
        keys.sort((a,b)=>Number(time-(usedAt.get(a)??-1)<0.299)-Number(time-(usedAt.get(b)??-1)<0.299));
        group.forEach((entry,i)=>{
            const key=keys[i];usedAt.set(key,time);
            result.push({...entry,key,color:songLaneColors[key],pattern:group.length>1?'chord':'tap'});
        });
    }
    return result;
}
function chooseSongMissLimit(value) {
    if (![10,25,40].includes(value) || !songBuffer || songPreparing) return;
    game.maxMiss = value;
    startGameplaySession();
}
function makeSongChart() {
    // Each 4.8 s phrase has 16 eighth-note slots. Accents shift by a
    // sixteenth in the syncopated sections. Rest through the final decay.
    const patterns = {
        intro: [0,4,8,12],
        verse: [0,2,4,6,8,10,12,14],
        lift: [0,2,3,4,6,8,10,11,12,14],
        drive: [0,1,2,3,4,6,7,8,9,10,11,12,14,15],
        end: [0,2,4,6,8,10]
    };
    // First phrase index, pattern, delay in ms.
    const sections = [
        [2,'verse',0],[4,'lift',150],[6,'drive',150],
        [8,'verse',150],[10,'lift',150],[11,'drive',0],[12,'lift',150],
        [14,'drive',150],[18,'verse',150],[20,'drive',0],[22,'lift',150],
        [24,'drive',150],[26,'verse',150],[28,'intro',150],[30,'verse',0],
        [32,'drive',0],[34,'lift',150],[36,'drive',0],[38,'verse',0],[39,'end',0]
    ];
    const lanes = ['AJDLJALD','DLJADJLA','JDLALDJA','LDAJDLJA'];
    // Sparse pickup before the repeating pulse, plus three softer attacks.
    const notes = [2.165,3.495,4.8,6.155,7.26,8.38].map((time,i)=>({time,key:'ADJLJD'[i]}));
    const corrections = new Map([[14405,14425],[16805,16795],[18605,18680]]);
    for (let phrase=2; phrase<40; phrase++) {
        const [,pattern,shift] = sections.filter(row => row[0] <= phrase).pop();
        const order = lanes[phrase % lanes.length];
        for (const slot of patterns[pattern]) {
            const grid = phrase*4800 + slot*300 + shift + 5;
            const ms = corrections.get(grid) ?? grid;
            if (ms - notes.at(-1).time*1000 < 290) continue;
            let key = order[notes.length % order.length];
            if (notes.at(-1)?.key === key) key = order[(notes.length+2)%order.length];
            notes.push({time:ms/1000, key});
        }
    }
    return decorateSongChart(notes);
}
async function prepareSong() {
    if (songPreparing) return;
    songPreparing = true;
    const status = document.getElementById('song-status');
    status.textContent = 'Loading audio…';
    try {
        songAudio ??= new (window.AudioContext || window.webkitAudioContext)();
        await songAudio.resume();
        if (!songBuffer) {
            const response = await fetch('./Isolation%20-%20Game.opus');
            if (!response.ok) throw Error('Audio HTTP ' + response.status);
            songBuffer = await songAudio.decodeAudioData(await response.arrayBuffer());
            songChart = makeSongChart();
        }
        if (!songChart.length) throw Error('No chart notes detected');
        if (!status.isConnected) return;
        game.mode = 'song'; game.lanes = 4; game.difficulty = '';
        game.duration = Math.ceil(songBuffer.duration + songLead); game.timeLeft = game.duration;
        game.isEndless = false; game.dynamicDifficulty = false; game.maxMiss = 25;
        showMenu(`<h1>♫ Isolation</h1><p>${currentLang==='id'?'PILIH BATAS MISS':'CHOOSE MISS LIMIT'}</p>
            <p>${currentLang==='id'?'Ronde selesai saat batas miss tercapai. Jalur note diacak setiap main.':'The round ends at the miss limit. Note lanes shuffle each round.'}</p>
            ${[10,25,40].map(n=>`<button class="btn btn-blue" onclick="chooseSongMissLimit(${n})">${n} MISS</button>`).join('')}`);
    } catch (error) { if (status.isConnected) status.textContent = 'Audio gagal dimuat: ' + error.message; }
    finally { songPreparing = false; }
}
function stopSongPlayback() {
    cancelAnimationFrame(songFrame);
    songFrame = null;
    lastSongMiss.clear();
    document.getElementById('song-now-playing')?.remove();
    document.body.classList.remove('song-playing');
    if (songSource) { songSource.stop(); songSource.disconnect(); songSource = null; }
    if (songGain) { songGain.disconnect(); songGain = null; }
    songOffset = 0; songIndex = 0; songActive = [];
}
function startSongSource() {
    songSource = songAudio.createBufferSource(); songSource.buffer = songBuffer;
    songGain = songAudio.createGain(); songGain.gain.value = 0.9;
    songSource.connect(songGain); songGain.connect(songAudio.destination);
    songStart = songAudio.currentTime;
    if (songOffset < songLead) songSource.start(songStart + songLead - songOffset, 0);
    else songSource.start(songStart, Math.min(songBuffer.duration, songOffset - songLead));
}
function startSongPlayback() {
    stopSongPlayback();
    songChart = randomizeSongLanes(makeSongChart());
    songDelay = Math.min(0.4, (songAudio.baseLatency || 0) + (songAudio.outputLatency || 0));
    const line = document.querySelector('#game-screen .target-line');
    const lanes = document.getElementById('p1-lanes');
    document.body.classList.add('song-playing');
    const badge=document.createElement('div');badge.id='song-now-playing';
    badge.setAttribute('aria-live','off');document.body.appendChild(badge);
    if (!game.isPaused) startSongSource();
    const session = game.sessionId;
    function frame() {
        if (game.mode !== 'song' || game.state !== 'INGAME' || session !== game.sessionId) return;
        if (!game.isPaused) {
            const now = songTime();
            const position=Math.max(0,now-songLead-songDelay);
            const stage=position<19.2?'INTRO':position<28.8?'BUILD':position<134.4?'PULSE':position<144?'BREAK':position<190.5?'FINALE':'OUTRO';
            badge.textContent=now<songLead?`♫ ISOLATION · ${Math.ceil(songLead-now)}`:`♫ ISOLATION · ${stage} · ${formatClock(Math.floor(position))} / 3:19 · MISS ${game.miss1}/${game.maxMiss}`;
            const target = line.offsetTop + line.offsetHeight/2 - lanes.offsetTop;
            game.timeLeft = Math.max(0, Math.ceil(songLead + songBuffer.duration - now));
            game.elapsedTime = Math.floor(now);
            document.getElementById('timer-display').textContent = formatClock(game.timeLeft);
            while (songIndex < songChart.length && songChart[songIndex].time + songLead + songDelay <= now + songTravel) {
                const entry = songChart[songIndex++], node = document.createElement('div');
                node.className = `note song-note song-note-${entry.pattern}`;
                node.dataset.pattern = entry.pattern;
                node.dataset.key = entry.key;
                node.textContent=entry.pattern==='chord'?'◆':entry.key;
                node.style.cssText = `top:0;background:${entry.color};color:${entry.color};`;
                document.getElementById('l-' + entry.key).appendChild(node);
                songActive.push({...entry, time: entry.time + songLead + songDelay, node});
            }
            songActive = songActive.filter(entry => {
                if (!entry.node.isConnected) return false;
                if (game.miss1 >= game.maxMiss) return true;
                const delta = entry.time - now;
                entry.node.laneTop = target - delta / songTravel * (target + 50);
                entry.node.style.transform = `translateY(${entry.node.laneTop}px) translateY(-50%)`;
                if (delta < -0.140000001) {
                    lastSongMiss.set(entry.key, entry.time);
                    entry.node.remove();
                    recordPlayerMiss('p1', 1);
                    showFeedback('MISS');
                    updateHUD();
                    return false;
                }
                return true;
            });
            checkGameOver();
            if (game.state !== 'INGAME') return;
            updateIngameTimerBar();
            if (now >= songLead + songBuffer.duration && !songActive.length) { endGame('finished'); return; }
        }
        songFrame = requestAnimationFrame(frame);
    }
    songFrame = requestAnimationFrame(frame);
}
function pauseSongPlayback(pause) {
    if (!songFrame) return;
    if (pause && songSource) { songOffset = songTime(); songSource.stop(); songSource.disconnect(); songSource = null; songGain.disconnect(); songGain = null; }
    else if (!pause && !songSource) { songAudio.resume().catch(() => {}); startSongSource(); }
}
function hitSongNote(key) {
    if (!songSource) return;
    const now = songTime();
    const closest = songActive.filter(x => x.key === key && x.node.isConnected).sort((a,b) => Math.abs(a.time-now)-Math.abs(b.time-now))[0];
    const delta = closest ? Math.abs(closest.time - now) : Infinity;
    if (delta <= 0.140000001) {
        const perfect = delta <= 0.060000001;
        recordPlayerHit('p1', perfect ? 'perfect' : 'good', perfect ? 1000 : 500);
        const lane=closest.node.parentElement;
        lane.classList.add('hit-flash');setTimeout(()=>lane.classList.remove('hit-flash'),100);
        showFeedback(perfect ? 'PERFECT' : 'GOOD');
        closest.node.remove();
    } else {
        // An input just after expiry may arrive before or after the miss frame.
        const missedAt = closest && closest.time < now ? closest.time : lastSongMiss.get(key);
        if (missedAt != null && now - missedAt <= 0.2) return;
        applyGhostHitPenalty(key);
    }
    updateHUD();
}
