// Isolation (web Opus). Times are measured from sample zero, independent of device rate.
let songBuffer, songAudio, songSource, songGain, songFrame, songStart = 0, songOffset = 0;
let songChart = [], songIndex = 0, songActive = [], songPreparing = false;
const songLead = 2;
const SONG_MISS_LIMITS = [25, 40, 65];
const ISOLATION_NOTE_COUNT = 1150;
const ISOLATION_ELITE_COUNT = 850;
const ISOLATION_DIFFICULTIES = { ELITE: ISOLATION_ELITE_COUNT, INSANE: ISOLATION_NOTE_COUNT };
const SONG_RARITIES = {
    golden: { color: '#ffd84e', mark: '★', points: 3000, feedback: 'PERFECT_GOLD', miss: 2 },
    diamond: { color: '#73d8ff', mark: '◇', points: 5000, feedback: 'PERFECT_DIAMOND', miss: 3 },
    cosmic: { color: '#7dffd9', mark: '✦', points: 20000, feedback: 'PERFECT_COSMIC', miss: 5 },
    ultrarare: { color: '#fff0a8', mark: '♛', points: 50000, feedback: 'PERFECT_ULTRARARE', miss: 10 }
};
// Segment boundaries are song seconds, excluding the pre-song countdown.
const ISOLATION_SEGMENTS = [
    {start:0, end:10, speed:'slow', density:'few', spacing:0.6},
    {start:10, end:23, speed:'medium', density:'medium', spacing:0.6},
    {start:23, end:47, speed:'fast', density:'many', spacing:0.3, gaps:'short'},
    {start:47, end:52, speed:'slow', density:'few', spacing:0.6},
    {start:52, end:66, speed:'medium', density:'medium', spacing:0.6},
    {start:66, end:86, speed:'fast', density:'many', spacing:0.3},
    {start:86, end:115, speed:'fast', density:'many', spacing:0.3, gaps:'bursts'},
    {start:115, end:133, speed:'fast', density:'many', spacing:0.3},
    {start:133, end:143, speed:'slow', density:'few', spacing:0.6},
    {start:143, end:162, speed:'fast', density:'many', spacing:0.3, gaps:'bursts'},
    {start:162, end:171, speed:'medium', density:'medium', spacing:0.6},
    {start:171, end:191, speed:'fast', density:'many', spacing:0.3, gaps:'short'},
    {start:191, end:197, speed:'slow', density:'few', spacing:0.6},
    {start:197, end:199.24, speed:'slow', density:'none', spacing:Infinity}
];
const SONG_TRAVEL = {slow:2.4, medium:1.8, fast:1.2};
// One extra lane on evenly spaced existing hits in each playable section.
const ISOLATION_EXTRA_ACCENTS = [4,6,12,4,6,12,12,10,4,10,6,11,4,0];
const ISOLATION_ADDITIONAL_ACCENTS = [6,10,17,4,11,18,18,17,8,13,9,14,5,0];
function songSegmentAt(time) {
    return ISOLATION_SEGMENTS.find(s=>time>=s.start && time<s.end) ||
        (time<0 ? ISOLATION_SEGMENTS[0] : ISOLATION_SEGMENTS.at(-1));
}
// Integral of scroll speed. Every note shares this coordinate, so changing
// section changes velocity without jumping position or reordering notes.
function songScrollAt(time) {
    if (time<0) return time / SONG_TRAVEL.slow;
    let distance=0;
    for(const s of ISOLATION_SEGMENTS) {
        if(time<=s.start) break;
        distance+=(Math.min(time,s.end)-s.start)/SONG_TRAVEL[s.speed];
    }
    return distance+Math.max(0,time-ISOLATION_SEGMENTS.at(-1).end)/SONG_TRAVEL.slow;
}
const lastSongMiss = new Map();
let songDelay = 0;
let songResuming = false, songResumeId = 0;
function songTime() { return songSource ? songOffset + songAudio.currentTime - songStart : songOffset; }
const SONG_HIT_WINDOW = 0.140000001;
const songLaneColors = {A:'#53e5ff',D:'#bb91ff',J:'#ff80b5',L:'#ffd76b'};
function renderSongRules() {
    const [first, second, third] = SONG_MISS_LIMITS;
    const rows = currentLang === 'id' ? [
        `Isolation punya dua tingkat kesulitan. Elite berisi ${ISOLATION_ELITE_COUNT} note dan Insane berisi ${ISOLATION_NOTE_COUNT} note. Pilih batas miss ${first}, ${second}, atau ${third}. Ronde berakhir saat batas tercapai atau lagu selesai.`,
        'Perfect: biasa 1.000, Golden 3.000, Diamond 5.000, Cosmic 20.000, Ultra Rare 50.000 poin. Good memberi 500. Note spesial yang terlewat menambah 2, 3, 5, atau 10 miss sesuai urutan.',
        `Tekan ${keybinds[4].join('/')} di keyboard, atau sentuh jalur di layar. Note ◆ pada beberapa jalur harus ditekan bersamaan,.`,
        'Note panjang ▰ mengikuti ketukan lagu. Tahan sampai ujung untuk Perfect 10.000 poin. Lepas lebih awal mendapat Good 500 poin. Note yang terlewat atau hold terputus saat jeda menambah 4 miss. Tombol bisa diatur di Atur Tombol.',
        'Tekan saat pusat note menyentuh garis. Untuk note biasa, Perfect sampai 60 ms dan Good sampai 140 ms. Note biasa terlewat menambah 1 miss; menekan tanpa note yang bisa dinilai menambah 2 miss.',
        'Jalur note diacak setiap mulai, restart, dan replay. Kecepatan jatuh, kepadatan dan jeda mengikuti bagian lagu. Tidak ada note pada 03:17 sampai lagu selesai.',
        'Jeda lewat tombol ⏸ atau ESC. Pindah tab, pindah jendela, atau audio terhenti juga menjeda permainan. Lanjutkan memulai hitung mundur 3 detik dengan arena tetap terlihat. ESC atau Tetap Jeda membatalkannya. Restart mempertahankan batas miss.',
        'Untuk memberi catatan beat, gunakan waktu lagu pada indikator ISOLATION setelah hitungan mundur.'
    ] : currentLang === 'ja' ? [
        `Isolation の難易度はエリート（${ISOLATION_ELITE_COUNT}ノート）とインセイン（${ISOLATION_NOTE_COUNT}ノート）。ミス上限は25・40・65から選択。上限到達または曲の終了でラウンド終了。`,
        'パーフェクトは通常1,000点、ゴールデン3,000点、ダイヤモンド5,000点、コズミック20,000点、ウルトラレア50,000点。グッドは500点。特殊ノートの見逃しは順にミス+2、+3、+5、+10。',
        `${keybinds[4].join('/')} キー、または画面のレーンをタッチ。複数レーンの ◆ は同時押し。`,
        '長押しノート ▰ は曲の拍に合わせます。終点まで押すとパーフェクト10,000点、早く離すとグッド500点。見逃しや長押し中の一時停止はミス+4。キー設定で操作キーを変更できます。',
        'ノート中心がラインに来たら入力。通常ノートのパーフェクトは60 ms以内、グッドは140 ms以内。通常ノートの見逃しはミス+1、空打ちは+2。',
        '開始・リスタート・リプレイごとにレーンをランダム化。落下速度・密度・休符は曲の区間に合わせて変化。03:17以降はノートなし。',
        '⏸ または ESC で一時停止。別タブへの移動や音声の停止でも一時停止。再開を押すとレーンが見える状態で3秒カウントします。ESCまたは一時停止に戻るで取り消せます。リスタート時もミス上限は維持。',
        'タイミングの報告にはカウントダウン後の ISOLATION 曲時間を使用。'
    ] : [
        `Isolation has two difficulties. Elite has ${ISOLATION_ELITE_COUNT} notes and Insane has ${ISOLATION_NOTE_COUNT} notes. Choose a miss limit of ${first}, ${second}, or ${third}. The round ends at the limit or when the song finishes.`,
        'Perfect awards 1,000 for a regular note, 3,000 for Golden, 5,000 for Diamond, 20,000 for Cosmic and 50,000 for Ultra Rare. Good awards 500. Missing a special note adds 2, 3, 5 or 10 misses respectively.',
        `Use ${keybinds[4].join('/')} or touch the screen lanes. ◆ notes on multiple lanes must be hit together.`,
        'Long ▰ notes follow the song beat. Hold to the tail for Perfect and 10,000 points. Release early for Good and 500 points. Missing one or pausing mid-hold adds 4 misses. Change keys in Key Settings.',
        'Hit when the note center meets the line. For regular notes, Perfect is within 60 ms and Good within 140 ms. Missing a regular note adds 1 miss; an empty hit adds 2.',
        'Lanes shuffle on every start, restart and replay. Scroll speed, density and breaks follow song sections. There are no notes from 03:17 to the end.',
        'Pause with ⏸ or ESC. Switching tabs or windows, or an audio interruption, also pauses play. Resume starts a three-second countdown with the playfield visible. ESC or Stay Paused cancels it. Restart keeps the miss limit.',
        'Use the ISOLATION song clock after the countdown when reporting musical timing.'
    ];
    return `<section id="song-rules" class="rules-card"><h3>${songModeTitle()} · Isolation</h3><ul>${rows.map(row=>`<li>${row}</li>`).join('')}</ul></section>`;
}
function showSongSetup() {
    if (!hasEliteModeAccess()) return showEliteModeLock();
    const id = currentLang === 'id', ja = currentLang === 'ja';
    showMenu(`<h1>♫ ${songModeTitle()}</h1><h2>Isolation</h2><p>${keybinds[4].join(' ')} · 3:19</p>
        <p>${ja?'ラインにノートの中心を合わせよう':id?'Tekan saat tengah note menyentuh garis.':'Hit when the note center meets the line.'}</p>
        <p>${ja?'色はレーンを示します。◆ は複数キーの同時押し。':id?'Warna menunjukkan jalur. ◆ berarti beberapa tombol bersamaan.':'Colors show lanes. ◆ means press multiple keys together.'}</p>
        <button class="btn btn-blue" onclick="prepareSong()">${ja?'Isolation を選択':id?'PILIH ISOLATION':'SELECT ISOLATION'}</button><p id="song-status" role="status"></p>`);
}
function randomizeSongLanes(chart) {
    const usedAt = new Map(), result = [];
    const lanes = Object.keys(songLaneColors);
    const combinations = Array.from({length: 1 << lanes.length}, (_, mask) =>
        lanes.filter((_, bit) => mask & (1 << bit)));
    let previous = [], older = [];
    for (let index=0; index<chart.length;) {
        const group=[];
        const time=chart[index].time;
        while (index<chart.length && chart[index].time===time) group.push(chart[index++]);
        // Draw a whole chord. A shared key is fine after a beat, even on doubles.
        const available = combinations.filter(pair => pair.length === group.length &&
            pair.every(key => time - (usedAt.get(key) ?? -1) >= 0.299));
        const varied = available.filter(pair => pair !== previous && pair !== older);
        const rested = varied.filter(pair => !pair.some(key => previous.includes(key) && older.includes(key)));
        const pool = rested.length ? rested : varied.length ? varied : available;
        const selected = pool[Math.floor(Math.random() * pool.length)];
        older = previous;
        previous = selected;
        const keys = selected.slice();
        for (let i=keys.length-1;i>0;i--) {
            const j=Math.floor(Math.random()*(i+1));[keys[i],keys[j]]=[keys[j],keys[i]];
        }
        group.forEach((entry,i)=>{
            const key=keys[i];usedAt.set(key,entry.endTime ?? time);
            result.push({...entry,key,color:songLaneColors[key],pattern:entry.pattern==='hold'?'hold':group.length>1?'chord':'tap'});
        });
    }
    return result;
}
function chooseSongMissLimit(value) {
    if (!SONG_MISS_LIMITS.includes(value) || !songBuffer || songPreparing) return;
    game.maxMiss = value;
    startGameplaySession();
}
function makeSongChart(difficulty = 'INSANE') {
    // Retain the previously measured accent phase in each musical phrase.
    // User sections control speed, selection density and rests independently.
    const phases = [[0,0],[4,150],[11,0],[12,150],[20,0],[22,150],[30,0],[34,150],[36,0]];
    // Keep the intro's hand-timed accents and add pickups in the wider gaps.
    const candidates=[2.165,2.83,3.495,4.15,4.8,5.48,6.155,7.26,8.38,9.0];
    for(let base=9600;base<197000;base+=300) {
        const phrase=Math.floor(base/4800);
        const shift=phases.filter(p=>p[0]<=phrase).at(-1)[1];
        candidates.push((base+shift+5)/1000);
    }
    const pairCount = difficulty === 'ELITE' ? 150 : 225;
    const holdCount = difficulty === 'ELITE' ? 75 : 100;
    const result=[];
    let last=-Infinity, lastSection=null, lastChord=-Infinity;
    for(const time of candidates) {
        const section=songSegmentAt(time);
        if(section.density==='none' || time+0.14>=197) continue;
        const local=time-section.start;
        if(section.gaps==='short' && local%4.8>=3.6) continue;
        if(section.gaps==='bursts' && local%3.6>=2.4) continue;
        const tick=Math.floor(time/0.3);
        // Medium sections retain the main pulse with one extra pickup per
        // eight slots. Fast sections keep their existing beat times and rests.
        if(section.speed==='medium' && tick%4===3) continue;
        const minimum=section===lastSection && section.speed!=='medium' ? section.spacing : 0.3;
        if(time-last<minimum-0.025) continue;
        const note={time,scroll:songScrollAt(time),key:'A',color:songLaneColors.A,pattern:'tap'};
        result.push(note);
        if(section.speed==='fast' && time-lastChord>=0.85 && tick%3===0) {
            note.pattern='chord';
            result.push({...note,key:'J',color:songLaneColors.J});
            lastChord=time;
        }
        last=time;lastSection=section;
    }
    for (const accents of [ISOLATION_EXTRA_ACCENTS, ISOLATION_ADDITIONAL_ACCENTS]) {
        ISOLATION_SEGMENTS.forEach((section, index) => {
            const solo = result.filter(note => note.time >= section.start && note.time < section.end && note.pattern === 'tap');
            const extra = accents[index];
            for (let accent = 0; accent < extra; accent++) {
                const note = solo[Math.floor((accent + 1) * solo.length / (extra + 1))];
                note.pattern = 'chord';
                result.push({...note, key:'J', color:songLaneColors.J});
            }
        });
    }
    result.sort((a,b) => a.time - b.time);
    // Use existing musical grid points to break up the longest rests.
    const heads = result.filter((note, i) => i === 0 || result[i - 1].time !== note.time);
    for (let i = 1; i < heads.length; i++) {
        const start = heads[i - 1].time, end = heads[i].time;
        if (end - start < 1.05) continue;
        const middle = (start + end) / 2;
        const pickup = candidates.filter(time => time >= start + 0.299 && time <= end - 0.299)
            .sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0];
        if (pickup !== undefined) result.push({time: pickup, scroll: songScrollAt(pickup), key: 'A', color: songLaneColors.A, pattern: 'tap'});
    }
    result.sort((a,b) => a.time - b.time);
    // Preserve the musical hit times, then favor single taps on most beats.
    const pairs = [];
    for (let i = 0; i < result.length;) {
        let end = i + 1;
        while (end < result.length && result[end].time === result[i].time) end++;
        if (end - i !== 2) { i = end; continue; }
        const section = songSegmentAt(result[i].time);
        const weight = section.speed === 'fast' ? 0.48 : section.speed === 'medium' ? 0.32 : 0.16;
        const fraction = Math.abs(Math.sin(result[i].time * 12.9898) * 43758.5453) % 1;
        pairs.push({second:result[i + 1], priority:fraction / weight});
        i = end;
    }
    const keep = new Set(pairs.sort((a,b)=>a.priority-b.priority)
        .slice(0, pairCount).map(pair=>pair.second));
    const remove = new Set(pairs.filter(pair=>!keep.has(pair.second)).map(pair=>pair.second));
    for (let i=result.length-1; i>=0; i--) if (remove.has(result[i])) result.splice(i,1);
    result.forEach((note, i) => {
        if (note.time !== result[i - 1]?.time && note.time !== result[i + 1]?.time) note.pattern = 'tap';
    });
    // Add single-key offbeats halfway between nearby accents. Keep musical rests.
    const headsAfter = result.filter((note, i) => i === 0 || note.time !== result[i - 1].time);
    const pickups = [];
    for (let i = 0; i < headsAfter.length - 1; i++) {
        const start = headsAfter[i].time, end = headsAfter[i + 1].time;
        const section = songSegmentAt(start);
        if (section !== songSegmentAt(end) || end - start > 1.05 || end - start < 0.299) continue;
        const time = Math.round((start + end) * 500) / 1000;
        if (time - start < 0.149 || end - time < 0.149) continue;
        const weight = section.speed === 'fast' ? 0.95 : section.speed === 'medium' ? 0.85 : 0.35;
        const fraction = Math.abs(Math.sin(time * 18.181) * 32768.331) % 1;
        pickups.push({time, priority:fraction / weight});
    }
    const needed = (ISOLATION_DIFFICULTIES[difficulty] ?? ISOLATION_NOTE_COUNT) - result.length;
    if (pickups.length < needed) throw Error('Isolation chart has too few safe pickups');
    const insanePickups = pickups.sort((a,b)=>a.priority-b.priority).slice(0, ISOLATION_NOTE_COUNT - result.length);
    insanePickups.sort((a,b)=>a.time-b.time);
    for (let i = 0; i < needed; i++) {
        const {time} = insanePickups[Math.floor((i + 0.5) * insanePickups.length / needed)];
        result.push({time, scroll:songScrollAt(time), key:'A', color:songLaneColors.A, pattern:'tap'});
    }
    result.sort((a,b)=>a.time-b.time);
    const eligibleHolds = result.filter((note, i) => note.time !== result[i-1]?.time &&
        note.time !== result[i+1]?.time && note.time + 0.6 < songSegmentAt(note.time).end && note.time < 196);
    // Reserve a lane until the tail passes, plus the standard reuse interval.
    const reservedUntil = result.map(note => note.time + 0.299);
    const indexes = new Map(result.map((note, i) => [note, i]));
    for (let slot = 0; slot < holdCount; slot++) {
        const target = eligibleHolds[Math.floor((slot + 0.5) * eligibleHolds.length / holdCount)].time;
        const nearby = eligibleHolds.filter(note => note.pattern !== 'hold').sort((a,b) => Math.abs(a.time-target) - Math.abs(b.time-target));
        const note = nearby.find(candidate => {
            const index = indexes.get(candidate);
            for (let i = index + 1; i < result.length && result[i].time - candidate.time < 0.899; i++) {
                const time = result[i].time;
                if (time < reservedUntil[index]) continue;
                let occupied = 1;
                for (let j = i - 1; j >= 0 && time - result[j].time < 0.9; j--) {
                    if (j !== index && time < reservedUntil[j]) occupied++;
                }
                if (occupied >= 4) return false;
            }
            return true;
        });
        if (!note) throw Error('Isolation chart has too few playable holds');
        note.pattern = 'hold';
        note.endTime = note.time + 0.6;
        reservedUntil[indexes.get(note)] = note.endTime + 0.299;
    }
    const raritySlots = result.filter((note, i) => note.pattern !== 'hold' && note.time >= 10 && note.time < 196 &&
        (i === 0 || result[i - 1].time !== note.time));
    // Fixed chart accents keep rarity and scoring consistent between replays.
    raritySlots.forEach((note, i) => {
        if (i === Math.floor(raritySlots.length * 0.82)) note.rarity = 'ultrarare';
        else if (i % 83 === 27) note.rarity = 'cosmic';
        else if (i % 29 === 14) note.rarity = 'diamond';
        else if (i % 7 === 3) note.rarity = 'golden';
    });
    return result;
}
async function prepareSong() {
    const status = document.getElementById('song-status');
    if (songPreparing || !status || !hasEliteModeAccess()) return;
    songPreparing = true;
    status.textContent = currentLang === 'ja' ? '音声を読み込み中…' : currentLang === 'id' ? 'Memuat audio…' : 'Loading audio…';
    try {
        songAudio ??= new (window.AudioContext || window.webkitAudioContext)();
        await songAudio.resume();
        if (!songBuffer) {
            const response = await fetch('./Isolation%20-%20Game.opus');
            if (!response.ok) throw Error('Audio HTTP ' + response.status);
            songBuffer = await songAudio.decodeAudioData(await response.arrayBuffer());
        }
        if (!status.isConnected || !hasEliteModeAccess()) return;
        status.textContent = '';
        showMenu(`<h1>♫ Isolation</h1><h2>${currentLang === 'ja' ? '難易度を選択' : currentLang === 'id' ? 'PILIH TINGKAT KESULITAN' : 'CHOOSE DIFFICULTY'}</h2>
            ${Object.entries(ISOLATION_DIFFICULTIES).map(([level, count]) =>
                `<button class="btn btn-blue" onclick="chooseSongDifficulty('${level}')">${songDifficultyLabel(level)} · ${count} ${currentLang === 'ja' ? 'ノート' : currentLang === 'id' ? 'NOTE' : 'NOTES'}</button>`).join('')}`);
    } catch (error) {
        console.error('Song audio load failed', error);
        if (status.isConnected) status.textContent = currentLang === 'ja' ? '音声を読み込めませんでした。もう一度お試しください。' : currentLang === 'id' ? 'Audio gagal dimuat. Coba lagi.' : 'Could not load audio. Try again.';
    }
    finally { songPreparing = false; }
}

function songDifficultyLabel(level) {
    if (currentLang === 'ja') return level === 'ELITE' ? 'エリート' : 'インセイン';
    return level;
}

function chooseSongDifficulty(level) {
    if (!Object.hasOwn(ISOLATION_DIFFICULTIES, level) || !songBuffer || songPreparing || !hasEliteModeAccess()) return;
    game.mode = 'song'; game.lanes = 4; game.difficulty = level;
    songChart = makeSongChart(level);
    game.duration = Math.ceil(songBuffer.duration + songLead); game.timeLeft = game.duration;
    game.isEndless = false; game.dynamicDifficulty = false; game.maxMiss = SONG_MISS_LIMITS[0];
    const ja = currentLang === 'ja', id = currentLang === 'id';
    showMenu(`<h1>♫ Isolation · ${songDifficultyLabel(level)}</h1><p>${ja?'ミス上限を選択':id?'PILIH BATAS MISS':'CHOOSE MISS LIMIT'}</p>
        <p>${ja?'ミスが上限に達するとラウンド終了。レーン配置は毎回変わります。':id?'Ronde selesai saat batas miss tercapai. Jalur note diacak setiap main.':'The round ends at the miss limit. Note lanes shuffle each round.'}</p>
        ${SONG_MISS_LIMITS.map(n=>`<button class="btn btn-blue" onclick="chooseSongMissLimit(${n})">${ja?`${n}ミス`:`${n} MISS`}</button>`).join('')}`);
}
function stopSongPlayback() {
    ++songResumeId;songResuming=false;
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
    songChart = randomizeSongLanes(makeSongChart(game.difficulty));
    songDelay = Math.min(0.4, (songAudio.baseLatency || 0) + (songAudio.outputLatency || 0));
    const line = document.querySelector('#game-screen .target-line');
    const lanes = document.getElementById('p1-lanes');
    document.body.classList.add('song-playing');
    const badge=document.createElement('div');badge.id='song-now-playing';
    badge.setAttribute('aria-live','off');document.body.appendChild(badge);
    const timer = document.getElementById('timer-display');
    let badgeText, timerText, target, width, height;
    if (!game.isPaused) startSongSource();
    const session = game.sessionId;
    function frame() {
        if (game.mode !== 'song' || game.state !== 'INGAME' || session !== game.sessionId) return;
        if (!game.isPaused && !songResuming && songAudio.state && songAudio.state !== 'running') {
            reportSongAudioPause();
        }
        if (!game.isPaused && !songResuming) {
            if (target == null || width !== globalThis.innerWidth || height !== globalThis.innerHeight) {
                width = globalThis.innerWidth;
                height = globalThis.innerHeight;
                target = line.offsetTop + line.offsetHeight/2 - lanes.offsetTop;
            }
            const now = songTime();
            const position=Math.max(0,now-songLead-songDelay);
            const section=songSegmentAt(position);
            const words=currentLang==='id'?{slow:'LAMBAT',medium:'SEDANG',fast:'CEPAT',none:'JEDA PENUTUP'}:currentLang==='ja'?{slow:'低速',medium:'中速',fast:'高速',none:'アウトロ'}:{slow:'SLOW',medium:'MEDIUM',fast:'FAST',none:'OUTRO'};
            const stage=words[section.density==='none'?'none':section.speed];
            if (badge.dataset.section !== String(section.start)) {
                badge.dataset.speed = section.speed;
                badge.dataset.section = String(section.start);
            }
            const scrollNow=songScrollAt(now-songLead-songDelay);
            const missLabel = currentLang === 'ja' ? 'ミス' : 'MISS';
            const status = now<songLead?`♫ ISOLATION · ${Math.ceil(songLead-now)}`:`♫ ISOLATION · ${stage} · ${formatClock(Math.floor(position))} / 3:19 · ${missLabel} ${game.miss1}/${game.maxMiss}`;
            if (status !== badgeText) badge.textContent = badgeText = status;
            game.timeLeft = Math.max(0, Math.ceil(songLead + songBuffer.duration - now));
            game.elapsedTime = Math.floor(now);
            if (timerText !== game.timeLeft) {
                timerText = game.timeLeft;
                timer.textContent = formatClock(timerText);
                updateIngameTimerBar();
            }
            while (songIndex < songChart.length && songChart[songIndex].scroll <= scrollNow+1) {
                const entry = songChart[songIndex++], node = document.createElement('div');
                node.className = `note song-note song-note-${entry.pattern}`;
                node.dataset.pattern = entry.pattern;
                node.dataset.key = entry.key;
                const rarity = SONG_RARITIES[entry.rarity];
                const color = rarity?.color ?? entry.color;
                node.textContent = entry.pattern === 'chord' ? `◆${rarity?.mark ?? ''}` : (rarity?.mark ?? (entry.pattern === 'hold' ? '▰' : entry.key));
                node.style.cssText = `top:0;background:${color};color:${color};`;
                const tailScroll = entry.pattern === 'hold' ? songScrollAt(entry.endTime) : null;
                document.getElementById('l-' + entry.key).appendChild(node);
                songActive.push({...entry, time: entry.time + songLead + songDelay, tailScroll, node});
            }
            songActive = songActive.filter(entry => {
                if (!entry.node.isConnected) return false;
                if (game.miss1 >= game.maxMiss) return true;
                const delta = entry.time - now;
                entry.node.laneTop = target - (entry.scroll-scrollNow) * (target + 50);
                if (entry.tailScroll != null) {
                    const headScroll = entry.holding ? Math.max(entry.scroll, scrollNow) : entry.scroll;
                    entry.node.style.setProperty('--hold-height', `${Math.max(0, entry.tailScroll - headScroll) * (target + 50)}px`);
                }
                if (entry.holding && delta <= 0) {
                    entry.node.style.transform = `translateY(${target}px) translateY(-50%)`;
                    if (now >= entry.endTime + songLead + songDelay) finishSongHold(entry.key);
                    return entry.node.isConnected;
                }
                // Leave a frame for queued input. Judging still uses the actual input time.
                entry.node.style.transform = `translateY(${entry.node.laneTop}px) translateY(-50%)`;
                if (delta < -(SONG_HIT_WINDOW + 0.035)) {
                    lastSongMiss.set(entry.key, entry.time);
                    entry.node.remove();
                    recordPlayerMiss('p1', entry.pattern === 'hold' ? 4 : (SONG_RARITIES[entry.rarity]?.miss ?? 1));
                    showFeedback('MISS');
                    _scheduleHUDUpdate();
                    return false;
                }
                return true;
            });
            checkGameOver();
            if (game.state !== 'INGAME') return;
            if (now >= songLead + songBuffer.duration && !songActive.length) { endGame('finished'); return; }
        }
        songFrame = requestAnimationFrame(frame);
    }
    songFrame = requestAnimationFrame(frame);
}
function pauseSongPlayback(pause) {
    if (!songFrame) return;
    if (pause) {
        ++songResumeId;songResuming=false;
        if(songSource) { songOffset = songTime(); songSource.stop(); songSource.disconnect(); songSource = null; songGain.disconnect(); songGain = null; }
    } else if (!songSource && !songResuming) {
        const session=game.sessionId;
        const request=++songResumeId;
        songResuming=true;
        const current=()=>request===songResumeId && session===game.sessionId && game.mode==='song' && game.state==='INGAME' && !game.isPaused;
        songAudio.resume().then(()=>{
            if(!current())return;
            if(songAudio.state!=='running')throw new Error('Audio unavailable');
            startSongSource();
        }).catch(() => {
            if(current()) reportSongAudioPause();
        }).finally(()=>{
            if(request===songResumeId)songResuming=false;
        });
    }
}
function reportSongAudioPause() {
    if(!game.isPaused) togglePause();
    if(document.getElementById('song-audio-status')) return;
    const text=document.createElement('p');text.id='song-audio-status';text.setAttribute('role','alert');
    text.textContent=currentLang==='id'?'Audio terhenti. Tekan Lanjut untuk mengaktifkan suara kembali.':currentLang==='ja'?'音声が停止しました。再開を押して音声を有効にしてください。':'Audio stopped. Press Resume to enable sound again.';
    document.getElementById('menu-container').appendChild(text);
}
function hitSongNote(key, inputDelay = 0) {
    if (!songSource || game.isPaused || game.state !== 'INGAME') return;
    if(songAudio.state && songAudio.state!=='running') { reportSongAudioPause();return; }
    const now = songTime() - inputDelay / 1000;
    let closest, delta = Infinity;
    for (const note of songActive) {
        if (note.key !== key || !note.node.isConnected || note.holding) continue;
        const distance = Math.abs(note.time - now);
        if (distance < delta) { closest = note; delta = distance; }
    }
    if (delta <= SONG_HIT_WINDOW) {
        if (closest.pattern === 'hold') {
            closest.holding = true;
            closest.node.classList.add('hold-active');
            return;
        }
        const perfect = delta <= 0.060000001;
        const rarity = SONG_RARITIES[closest.rarity];
        recordPlayerHit('p1', perfect ? 'perfect' : 'good', perfect ? (rarity?.points ?? 1000) : 500);
        const lane=closest.node.parentElement;
        lane.classList.add('hit-flash');setTimeout(()=>lane.classList.remove('hit-flash'),100);
        showFeedback(perfect ? (rarity?.feedback ?? 'PERFECT') : 'GOOD', 'songHit');
        closest.node.remove();
    } else {
        // An input just after expiry may arrive before or after the miss frame.
        const missedAt = closest && closest.time < now ? closest.time : lastSongMiss.get(key);
        if (missedAt != null && now - missedAt <= 0.2) return;
        applyGhostHitPenalty(key);
    }
    _scheduleHUDUpdate();
}
function finishSongHold(key) {
    const hold = songActive.find(entry => entry.key === key && entry.holding && entry.node.isConnected);
    if (!hold) return;
    const delta = songTime() - (hold.endTime + songLead + songDelay);
    const complete = delta >= 0;
    recordPlayerHit('p1', complete ? 'perfect' : 'good', complete ? 10000 : 500);
    showFeedback(complete ? 'PERFECT' : 'GOOD', 'songHit');
    hold.node.remove();
    _scheduleHUDUpdate();
}
