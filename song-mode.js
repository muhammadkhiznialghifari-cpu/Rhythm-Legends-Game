// Isolation (web Opus). Times are measured from sample zero, independent of device rate.
let songBuffer, songAudio, songSource, songGain, songFrame, songStart = 0, songOffset = 0;
let songChart = [], songIndex = 0, songActive = [], songPreparing = false;
const songLead = 2;
const SONG_MISS_LIMITS = typeof Resonance==='undefined' ? [25,40,70,130] : Resonance.limits;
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
    {start:0, end:10, speed:'slow', density:'few'},
    {start:10, end:23, speed:'medium', density:'medium'},
    {start:23, end:47, speed:'fast', density:'many'},
    {start:47, end:52, speed:'slow', density:'few'},
    {start:52, end:66, speed:'medium', density:'medium'},
    {start:66, end:86, speed:'fast', density:'many'},
    {start:86, end:115, speed:'fast', density:'many'},
    {start:115, end:133, speed:'fast', density:'many'},
    {start:133, end:143, speed:'slow', density:'few'},
    {start:143, end:162, speed:'fast', density:'many'},
    {start:162, end:171, speed:'medium', density:'medium'},
    {start:171, end:191, speed:'fast', density:'many'},
    {start:191, end:197, speed:'slow', density:'few'},
    {start:197, end:199.24, speed:'slow', density:'none'}
];
const SONG_TRAVEL = {slow:2.4, medium:1.8, fast:1.2};
let selectedSong = 'isolation';
const bossTitle = "Dr. Finkelfracken's Cure";
function songTitle(){return selectedSong==='boss'?bossTitle:'Isolation'}
const bossSections = [
    [5.9,'slow'],[17.6,'medium'],[41.1,'fast'],[43.9,'slow'],
    [67.3,'medium'],[79,'medium'],[99.5,'fast'],[114.2,'fast'],
    [125.8,'slow'],[127.408,'slow']
].map(([end,speed],i,all)=>({start:i?all[i-1][0]:0,end,speed,density:i===9?'none':speed}));
function sections(){return selectedSong==='boss'?bossSections:ISOLATION_SEGMENTS}
function bossChart(level,add){
    const hard=level==='INSANE';
    // Eighth notes at 164 BPM. Leave space at the ends of phrases.
    for(let tick=4;tick<688;tick++){
        const time=.02+tick*30/164;
        const part=bossSections.findIndex(s=>time<s.end);
        if(part>=9)break;
        const step=tick%16;
        const slow=bossSections[part].speed==='slow';
        const fast=bossSections[part].speed==='fast';
        if(slow && tick%(hard?3:4))continue;
        if(!slow&&!fast && tick%2 && !(hard&&step%4===3 || part===5&&step>=13))continue;
        if(part===2&&tick%32>=30 || part===7&&step>=13)continue;
        if(fast&&!hard&&[3,9,15].includes(step))continue;
        const hold=slow?tick%12===0:step===4&&tick%32===4;
        const double=fast?(hard?[0,3,8,11,14]:[0,8]).includes(step):!slow&&step===0&&hard;
        add(time,hold?'H':double?'D':'x');
    }
}
function songSegmentAt(time) {
    return sections().find(s=>time>=s.start && time<s.end) ||
        (time<0 ? sections()[0] : sections().at(-1));
}
// Integral of scroll speed. Every note shares this coordinate, so changing
// section changes velocity without jumping position or reordering notes.
function songScrollAt(time) {
    if (time<0) return time / SONG_TRAVEL.slow;
    let distance=0;
    for(const s of sections()) {
        if(time<=s.start) break;
        distance+=(Math.min(time,s.end)-s.start)/SONG_TRAVEL[s.speed];
    }
    return distance+Math.max(0,time-sections().at(-1).end)/SONG_TRAVEL.slow;
}
const lastSongMiss = new Map();
let songDelay = 0;
let songResuming = false, songResumeId = 0;
function songTime() { return songSource ? songOffset + songAudio.currentTime - songStart : songOffset; }
const SONG_HIT_WINDOW = 0.140000001;
const songLaneColors = {A:'#53e5ff',D:'#bb91ff',J:'#ff80b5',L:'#ffd76b'};
function renderSongRules() {
    const [first, second, third, fourth] = SONG_MISS_LIMITS;
    const rows = currentLang === 'id' ? [
        `Isolation punya dua tingkat kesulitan. Elite berisi ${ISOLATION_ELITE_COUNT} note dan Insane berisi ${ISOLATION_NOTE_COUNT} note. Pilih batas miss ${first}, ${second}, ${third}, atau ${fourth}. Ronde berakhir saat batas tercapai atau lagu selesai.`,
        'Perfect: biasa 1.000, Golden 3.000, Diamond 5.000, Cosmic 20.000, Ultra Rare 50.000 poin. Good memberi 500. Note spesial yang terlewat menambah 2, 3, 5, atau 10 miss sesuai urutan.',
        `Tekan ${keybinds[4].join('/')} di keyboard, atau sentuh jalur di layar. Note ◆ pada beberapa jalur harus ditekan bersamaan.`,
        'Note panjang ▰ berlangsung 0,3 detik. Ada jeda sebelum ketukan berikutnya. Tahan sampai ujung untuk Perfect 10.000 poin. Lepas lebih awal mendapat Good 500 poin. Note yang terlewat atau hold terputus saat jeda menambah 4 miss. Tombol bisa diatur di Atur Tombol.',
        'Tekan saat pusat note menyentuh garis. Untuk note biasa, Perfect sampai 60 ms dan Good sampai 140 ms. Note biasa terlewat menambah 1 miss; menekan tanpa note yang bisa dinilai menambah 2 miss.',
        'Jalur note diacak setiap mulai, restart, dan replay. Kecepatan jatuh, kepadatan dan jeda mengikuti bagian lagu. Tidak ada note pada 03:17 sampai lagu selesai.',
        'Jeda lewat tombol ⏸ atau ESC. Pindah tab, pindah jendela, atau audio terhenti juga menjeda permainan. Lanjutkan memulai hitung mundur 3 detik dengan arena tetap terlihat. ESC atau Tetap Jeda membatalkannya. Restart mempertahankan batas miss.',
        'Untuk memberi catatan beat, gunakan waktu lagu pada indikator lagu setelah hitungan mundur.'
    ] : currentLang === 'ja' ? [
        `Isolation の難易度はエリート（${ISOLATION_ELITE_COUNT}ノート）とインセイン（${ISOLATION_NOTE_COUNT}ノート）。ミス上限は${SONG_MISS_LIMITS.join('・')}から選択。上限到達または曲の終了でラウンド終了。`,
        'パーフェクトは通常1,000点、ゴールデン3,000点、ダイヤモンド5,000点、コズミック20,000点、ウルトラレア50,000点。グッドは500点。特殊ノートの見逃しは順にミス+2、+3、+5、+10。',
        `${keybinds[4].join('/')} キー、または画面のレーンをタッチ。複数レーンの ◆ は同時押し。`,
        '長押しノート ▰ は0.3秒間です。終点から次の入力まで少し間があります。終点まで押すとパーフェクト10,000点、早く離すとグッド500点。見逃しや長押し中の一時停止はミス+4。キー設定で操作キーを変更できます。',
        'ノート中心がラインに来たら入力。通常ノートのパーフェクトは60 ms以内、グッドは140 ms以内。通常ノートの見逃しはミス+1、空打ちは+2。',
        '開始・リスタート・リプレイごとにレーンをランダム化。落下速度・密度・休符は曲の区間に合わせて変化。03:17以降はノートなし。',
        '⏸ または ESC で一時停止。別タブへの移動や音声の停止でも一時停止。再開を押すとレーンが見える状態で3秒カウントします。ESCまたは一時停止に戻るで取り消せます。リスタート時もミス上限は維持。',
        'タイミングの報告にはカウントダウン後の曲時間を使用。'
    ] : [
        `Isolation has two difficulties. Elite has ${ISOLATION_ELITE_COUNT} notes and Insane has ${ISOLATION_NOTE_COUNT} notes. Choose a miss limit of ${first}, ${second}, ${third}, or ${fourth}. The round ends at the limit or when the song finishes.`,
        'Perfect awards 1,000 for a regular note, 3,000 for Golden, 5,000 for Diamond, 20,000 for Cosmic and 50,000 for Ultra Rare. Good awards 500. Missing a special note adds 2, 3, 5 or 10 misses respectively.',
        `Use ${keybinds[4].join('/')} or touch the screen lanes. ◆ notes on multiple lanes must be hit together.`,
        'Each ▰ hold lasts 0.3 seconds, with a short break before the next hit. Hold to the tail for Perfect and 10,000 points. Release early for Good and 500 points. Missing one or pausing mid-hold adds 4 misses. Change keys in Key Settings.',
        'Hit when the note center meets the line. For regular notes, Perfect is within 60 ms and Good within 140 ms. Missing a regular note adds 1 miss; an empty hit adds 2.',
        'Lanes shuffle on every start, restart and replay. Scroll speed, density and breaks follow song sections. There are no notes from 03:17 to the end.',
        'Pause with ⏸ or ESC. Switching tabs or windows, or an audio interruption, also pauses play. Resume starts a three-second countdown with the playfield visible. ESC or Stay Paused cancels it. Restart keeps the miss limit.',
        'Use the song clock after the countdown when reporting musical timing.'
    ];
    rows.push(`Bossfight · ${bossTitle} · 2:07 · 4K · Elite 450 / Insane 637 · ${currentLang==='ja'?'最後の1.6秒は休み':currentLang==='id'?'Jeda penutup 1,6 detik':'Final 1.6 seconds are silent on the lanes'}`);
    rows.push(currentLang==='ja'
        ? '難易度選択後、区間練習で開始・終了秒と速度を設定できます。報酬やミス上限はありません。オンライン時に2曲を保存すると同じブラウザでオフライン練習が可能です。ランクとサバイバルには接続が必要です。'
        : currentLang==='id'
        ? 'Setelah memilih kesulitan, buka Latihan Segmen. Atur detik awal, akhir, dan tempo. Latihan tanpa hadiah atau batas miss. Simpan kedua lagu saat online untuk latihan offline di browser ini. Ranked dan Survival perlu koneksi.'
        : 'After choosing difficulty, open Practice Segment. Set start and end seconds and speed. Practice has no rewards or miss cap. Save both songs while online to practice offline in this browser. Ranked and Survival require a connection.');
    return `<section id="song-rules" class="rules-card"><h3>${songModeTitle()} · Isolation / Bossfight</h3><ul>${rows.map(row=>`<li>${row}</li>`).join('')}</ul></section>`;
}
function showSongSetup() {
    if (!hasEliteModeAccess()) return showEliteModeLock();
    const id = currentLang === 'id', ja = currentLang === 'ja';
    showMenu(`<h1>♫ ${songModeTitle()}</h1><p>${keybinds[4].join(' ')} · 4K</p>
        <p>${ja?'ラインにノートの中心を合わせよう':id?'Tekan saat tengah note menyentuh garis.':'Hit when the note center meets the line.'}</p>
        <p>${ja?'色はレーンを示します。◆ は複数キーの同時押し。':id?'Warna menunjukkan jalur. ◆ berarti beberapa tombol bersamaan.':'Colors show lanes. ◆ means press multiple keys together.'}</p>
        <div class="rl-tracks">
        <button class="btn btn-blue" onclick="prepareSong()"><img alt="" src="assets/songs/isolation.webp">Isolation<small>Nighthawk22 · 3:19</small></button>
        <button class="btn btn-purple" onclick="prepareSong('boss')"><img alt="" src="assets/songs/dr-finkelfrackens-cure.webp">${bossTitle}<small>Bossfight · 2:07</small></button>
        </div>
        <button class="btn btn-blue" onclick="saveOfflineGame(this)">${ja?'ゲームと2曲を端末に保存':id?'Simpan game dan 2 lagu untuk offline':'Save game and both songs offline'}</button>
        <p id="offline-status" role="status"></p><p id="song-status" role="status"></p>`);
}
async function saveOfflineGame(btn){
    const status=document.getElementById('offline-status');
    const tr=(id,en,ja)=>currentLang==='ja'?ja:currentLang==='id'?id:en;
    btn.disabled=true;
    status.textContent=tr('Mengunduh…','Downloading…','ダウンロード中…');
    try{
        if(!navigator.serviceWorker || !navigator.onLine)throw Error();
        const reg=await navigator.serviceWorker.register('./astral-sw.js');
        const worker=reg.installing||reg.waiting||reg.active;
        if(!worker)throw Error();
        await new Promise((resolve,reject)=>{
            function check(){
                if(worker.state==='activated')resolve();
                if(worker.state==='redundant')reject();
            }
            worker.addEventListener('statechange',check);
            check();
        });
        const cache=await caches.open('rhythm-astral:'+reg.scope+':1');
        if(!await cache.match('./Isolation%20-%20Game.opus'))throw Error();
        status.textContent=tr('Tersedia offline di browser ini.','Available offline in this browser.','このブラウザでオフライン利用できます。');
    }catch{
        status.textContent=tr('Gagal menyimpan. Cek koneksi dan ruang penyimpanan.','Download failed. Check your connection and storage.','保存できません。接続と空き容量を確認してください。');
    }finally{btn.disabled=false}
}
const lastSongPatterns = new Map();
// A practice loop uses its own clock and never enters the score/reward pipeline.
function practiceSection(){
    if(!songBuffer || !songChart.length || document.querySelector('#loop-lab') || !hasEliteModeAccess())return;
    const tr=(id,en,ja)=>currentLang==='ja'?ja:currentLang==='id'?id:en;
    const d=document.createElement('dialog'), duration=Math.floor(songBuffer.duration);
    d.id='loop-lab';
    d.innerHTML=`<form><strong>${songTitle()} · ${songDifficultyLabel(game.difficulty)}</strong>
        <p>${tr('Latihan · Tanpa hadiah atau batas miss','Practice · No rewards or miss limit','練習 · 報酬なし、ミス無制限')}</p>
        <div class="loop-fields">
        <label>${tr('Mulai (dtk)','Start (s)','開始（秒）')}<input type="number" name="from" min="0" value="0" max="${duration-1}" required></label>
        <label>${tr('Akhir (dtk)','End (s)','終了（秒）')}<input type="number" name="to" min="1" max="${duration}" value="30" required></label>
        <label>${tr('Tempo','Speed','速度')}<select name="speed"><option value=".5">50%</option><option value=".75" selected>75%</option><option value=".9">90%</option><option value="1">100%</option></select></label></div>
        <label><input name="repeat" type="checkbox" checked> ${tr('Ulangi segmen','Loop segment','区間リピート')}</label>
        <output role="status"></output>
        <canvas width="480" height="420"></canvas>
        <div class="loop-fields"><button type="button">${tr('Kembali','Back','戻る')}</button><button type="submit"></button></div></form>`;
    document.body.append(d);
    const form=d.querySelector('form'), fields=form.elements, out=d.querySelector('output'),btn=d.querySelector('[type=submit]');
    const lanes=Object.keys(songLaneColors), keys=keybinds[4].map(k=>k.toUpperCase());
    const canvas=d.querySelector('canvas'),ctx=canvas.getContext('2d'),abort=new AbortController();
    const opts={signal:abort.signal};
    let source,raf,origin,start,end,rate,chart=[],hits=0,miss=0,active=false;
    const down=new Set(), pointers=new Map();
    const now=()=>start+(songAudio.currentTime-origin)*rate;
    const report=()=>out.textContent=tr('Kena','Hit','成功')+' '+hits+'  ·  '+tr('Lewat','Miss','ミス')+' '+miss;
    function paint(t){
        ctx.fillStyle='#060b1e';ctx.fillRect(0,0,480,420);
        for(const [i,k] of lanes.entries()){
            ctx.fillStyle=down.has(i)?'#1c4766':'#111932';ctx.fillRect(i*120+2,0,116,420);
            ctx.fillStyle=songLaneColors[k];ctx.font='bold 24px system-ui';ctx.textAlign='center';ctx.fillText(keys[i],60+i*120,400);
        }
        ctx.fillStyle='#e8fcff';ctx.fillRect(0,354,480,3);
        for(const n of chart){
            if(n.done)continue;
            if(n.time-t>1.7)break;
            const x=120*n.lane+9, y=n.held?355:355-(n.time-t)*235;
            ctx.fillStyle=n.color;
            if(n.endTime)ctx.fillRect(x+27,355-(n.endTime-t)*235,48,Math.max(0,y-355+(n.endTime-t)*235));
            ctx.fillRect(x,y-7,102,14);
        }
    }
    function stop(){
        active=false;cancelAnimationFrame(raf);
        if(source){source.stop();source.disconnect();source=null}
        down.clear();pointers.clear();btn.textContent=tr('Mulai','Start','開始');
        for(const f of [fields.from,fields.to,fields.speed])f.disabled=false;
    }
    function judge(n,ok){n.done=true;if(ok)hits++;else miss++;report()}
    function press(i){
        if(!active||down.has(i))return;
        down.add(i);
        const t=now(),n=chart.find(x=>!x.done&&!x.held&&x.lane===i&&Math.abs(x.time-t)<=.13*rate);
        if(!n){miss++;report();return}
        if(n.endTime)n.held=true;else judge(n,true);
    }
    function release(i){
        down.delete(i);
        const n=chart.find(x=>!x.done&&x.held&&x.lane===i);
        if(n)judge(n,now()>=n.endTime-.04*rate);
    }
    function frame(){
        if(!active)return;
        const t=now();
        for(const n of chart){
            if(n.time>t)break;
            if(n.done)continue;
            if(n.held){if(t>=n.endTime)judge(n,true)}
            else if(t>n.time+.13*rate)judge(n,false);
        }
        if(t>=end+.15*rate){
            if(fields.repeat.checked)play();else{stop();paint(t)}
            return;
        }
        paint(t);raf=requestAnimationFrame(frame);
    }
    function play(){
        if(source)source.disconnect();
        down.clear();pointers.clear();
        for(const n of chart)n.done=n.held=false;
        source=songAudio.createBufferSource();source.buffer=songBuffer;
        source.playbackRate.value=rate;source.connect(songAudio.destination);
        origin=songAudio.currentTime+1.5;
        source.start(origin,start);source.stop(origin+(end-start)/rate);
        frame();
    }
    form.onsubmit=async e=>{
        e.preventDefault();
        if(active){stop();return}
        start=fields.from.valueAsNumber;end=fields.to.valueAsNumber;rate=Number(fields.speed.value);
        chart=randomizeSongLanes(songChart).filter(n=>n.time>=start&&n.time<end&&(!n.endTime||n.endTime<=end)).map(n=>({...n,lane:lanes.indexOf(n.key)}));
        if(end<=start||!chart.length){out.textContent=tr('Pilih rentang yang berisi note lengkap.','Select a range containing complete notes.','ノートを含む区間を選択してください。');return}
        active=true;hits=miss=0;report();btn.textContent=tr('Berhenti','Stop','停止');
        for(const f of [fields.from,fields.to,fields.speed])f.disabled=true;
        try{await songAudio.resume();if(active&&d.open)play()}catch{stop();out.textContent=tr('Audio gagal.','Audio unavailable.','再生できません。')}
    };
    for(const event of ['keydown','keyup'])window.addEventListener(event,e=>{
        if(!d.open)return;
        if(e.key==='Escape'){e.stopImmediatePropagation();if(event==='keydown')d.close();return}
        const i=keys.indexOf(e.key.toUpperCase());
        if(!active||i<0)return;
        e.preventDefault();e.stopImmediatePropagation();
        if(event==='keyup')release(i);else if(!e.repeat)press(i);
    },{...opts,capture:true});
    canvas.onpointerdown=e=>{
        if(!active)return;
        canvas.setPointerCapture(e.pointerId);
        const i=Math.floor(e.offsetX*4/canvas.clientWidth);
        pointers.set(e.pointerId,i);press(i);
    };
    canvas.onlostpointercapture=e=>{
        const i=pointers.get(e.pointerId);pointers.delete(e.pointerId);
        if(i!==undefined&&![...pointers.values()].includes(i))release(i);
    };
    window.addEventListener('blur',stop,opts);
    d.querySelector('[type=button]').onclick=()=>d.close();
    d.onclose=()=>{stop();abort.abort();d.remove()};
    stop();paint(0);d.showModal();
}
function randomizeSongLanes(chart) {
    const usedAt = new Map(), result = [];
    const lanes = Object.keys(songLaneColors);
    const combinations = Array.from({length: 1 << lanes.length}, (_, mask) =>
        lanes.filter((_, bit) => mask & (1 << bit)));
    // Compare with the last run of this difficulty, including restarts.
    const lastRun = lastSongPatterns.get(chart.length) ?? [];
    const thisRun = [];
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
        const choices = rested.length ? rested : varied.length ? varied : available;
        const avoid = lastRun[thisRun.length];
        const changed = choices.filter(keys => keys.join('') !== avoid);
        const pool = changed.length ? changed : choices;
        const selected = pool[Math.floor(Math.random() * pool.length)];
        thisRun.push(selected.join(''));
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
    lastSongPatterns.set(chart.length, thisRun);
    return result;
}
function chooseSongMissLimit(value) {
    if (!SONG_MISS_LIMITS.includes(value) || !songBuffer || songPreparing) return;
    game.maxMiss = value;
    startGameplaySession();
}
// Authored against the Opus onsets and the existing phrase accents.
// Each row is 4.8 seconds (32 x 150 ms), starting at 9.605. The final row
// includes one extra slot. Columns are Elite and Insane, with no lane data.
// x = single, D = two-key accent, H = 300 ms hold, . = rest.
// Keep two empty slots after every H, including across phrase boundaries.
const ISOLATION_PHRASES = [
    ['x.x.D.x.x.H...Dxx.x.x.H..xD.x.x.', 'x.x.Dxx.DxH..xDxxxxxD.H..xDxxH..'], // 9.605
    ['x.Dxxxx.H...D.x.x.D.x.x.H..D.x.x', 'xxDxxxx.H..xD.x.x.Dxx.D.H..xxDxx'], // 14.405
    ['.x.x.H...D.xxx.x.x.D.x.H..xD.xxx', 'xDxH..xDxx.H..xDxx.D.x.H..xDxxxx'], // 19.205
    ['xx.D.x.H..xD.x.x.xxD.x.Dxx.x.D.x', 'xxxDxD.H..xDxxxDxxxH..xDxDxH..xD'], // 24.005
    ['.x.Dxx.H..xD.x.x.x.Dxx.H..xDxx.x', 'xxxDxx.H..xDxxxDxx.Dxx.H..xDxxxD'], // 28.805
    ['.xxD.x.H..xD.x.x.x.xxD.H..xD.x.x', 'xxxDxx.H..xDxD.DxxxDxx.H..xDxxxD'], // 33.605
    ['.xxD.x.H..xDxx.x.x.Dxx.H..xD.x.x', 'xxxH..xDxDxH..xDxxxDxx.H..xDxxxD'], // 38.405
    ['.x.D.DxH...xxxxD.x.D.xxH...x.x.x', '.xxDxD.H..xxxxxDxxxDxxxH...D.x.D'], // 43.205
    ['...x.D.H...x.x.x.x.x.D.H..x.x.x.', '.x.H..xDxx.H..xx.x.D.x.H..xxDxxx'], // 48.005
    ['x.x.D.x.H...D.xxx.x.D.H..xD.x.xx', 'x.D.H..xDxDxH..xx.x.D.H..xDxxxxx'], // 52.805
    ['.x.D.x.H..xD.x.x.x.xxD.H..xx.x.x', 'xxxDxx.H..xD.x.DxxxH..xDxx.H..xD'], // 57.605
    ['.x.D.x.H..xD.x.x.x.D.x.xxx.D.x.x', '.xxDxx.H..xD.xxD.D.H..xxxxxD.xxD'], // 62.405
    ['.x.D.x.H..xDxx.x.x.D.x.H..xDxx.x', 'xxxDxxxH..xDxxxDxxxH..xxxDxH..xD'], // 67.205
    ['.x.D.x.H..xDxxxx.x.D.x.H..xD.xxx', 'xD.DxxxH..xDxxxD.xxDxxxH..xD.xxD'], // 72.005
    ['.x.D.D.H..xxxxxD.x.D.x.H..xxxx.D', 'xDxH..xDxxxH..xDxD.DxxxH..xDxxxD'], // 76.805
    ['.x.D.x.H..xDxx.x.x.Dxx.H..xDxx.x', '.xxDxD.H..xxxxxDxxxD.DxH..xDxxxD'], // 81.605
    ['.x.D.xxx.H..xD.x.x.Dxx.H..xDxx.x', '.xxDxx.DxH..xDxxxDxxxD.H..xxxDxx'], // 86.405
    ['.x.D.xxH...Dxx.x.D.xxx.D.H..xD.x', 'xDxH..xDxxxH..xDxx.DxxxD.H..xDxx'], // 91.205
    ['x.Dxxxx.H...D.xxx.D.x.H..xx.D.xx', 'xxDxxxD.H..xxxDxxxD.DxH..xD.xxDx'], // 96.005
    ['x.D.x.x.x.x.Dxx.x.D.x.H..xx.Dxx.', 'xxDxx.DxH..xDxxxDxH..xDxxxH..xDx'], // 100.805
    ['xx.D.xxH..xxxD.x.x.D.xxxxH...x.D', 'xxxDxD.H..xDxxxDxx.D.xxDxH..xxxD'], // 105.605
    ['.x.D.x.H..xDxx.D.x.D.x.H..xDxx.x', 'xxxD.D.H..xxxxxDxxxDxx.H..xDxxxD'], // 110.405
    ['.x.D.x.H..xDxxxx.x.D.x.H..xDxx.x', 'xxxH..xDxDxH..xDxxxD.DxH..xDxxxD'], // 115.205
    ['.x.D.x.H..xDxx.x.x.D.xxH..xDxx.x', 'xx.Dxx.H..xDxxxDxxxDxx.H..xDxxxD'], // 120.005
    ['.D.x.D.H..xxxD.x.x.Dxx.H..xxxD.x', 'xxxH..xDxDxH..xDxx.DxD.H..xDxxxD'], // 124.805
    ['.x.D.x.H..xxxD.x.x.xxD.H...x.x.x', 'xxxxxD.H..xDxxxD.xxDxxxH...x.x.D'], // 129.605
    ['...D.x.H...x.x.x.x.x...D.x...x.x', '.x.H..xD.xxH...xxx.D.x.H..xx.x.D'], // 134.405
    ['.x.D.x.H...x.x.x.x.x.D.H...x.x.x', '.x.Dxx.H...x.x.xxxxD.H..xxxD.H..'], // 139.205
    ['x.x.D.H..xx.Dxxxx.x.D.H..xD.x.Dx', 'xxDxxxH..xDxxxD.xxDxxxH..xD.x.Dx'], // 144.005
    ['x.D.x.x.H..xDxx.x.Dxx.H..xx.D.xx', 'x.DxxxDxH..xDxDxxxH..xDxxxDxH..x'], // 148.805
    ['x.x.D.x.H...Dxxxx.xxD.H..xD.x.xx', 'DxxxDxxxH..xDxD.xxDxx.H..xD.xxD.'], // 153.605
    ['x.x.D.x.H...Dxx.x.DxH...x.x.Dxxx', 'xxDxxxDxH..xDxxxx.DxH...Dxx.Dxxx'], // 158.405
    ['.x.D.x.x.H..xD.x.x.D.x.x.H...Dxx', 'xH..xDxxxD.H..xDxx.Dxx.D.H..xDxx'], // 163.205
    ['.x.H..xx.D.xxx.x.x.D.x.H..xDxx.x', 'xD.H..xx.xxxxD.xxDxx.DxH..xxxDxx'], // 168.005
    ['x.D.x.H..xD.x.Dxx.x.D.xxx.x.D.xx', 'xxDxH..xDxxxH..xDxxxDxH...D.D.Dx'], // 172.805
    ['x.x.D.x.H..xD.xxx.xxD.H...x.D.xx', 'xxxxxxDxH..xDxDxxxH..xDxxxD.H..x'], // 177.605
    ['x.x.D.H..xx.Dxxxx.x.D.H..xx.D.xx', 'DxxxDxH..xDxxxDxxxD.xxH..xDxx.Dx'], // 182.405
    ['x.D.x.x.H..xDxx.x.Dxx.H...x.D.x.', 'x.DxxxDxH..xDxDxx.Dxx.H..xxxD.x.'], // 187.205
    ['x.x.D.H...x.x.x.x.x.x.x.D.H...x..', 'xxH...Dxx.DxH...xxx.x.x.D.H...x.x'], // 192.005
];
function makeSongChart(difficulty = 'INSANE') {
    const result = [];
    function add(time, symbol) {
        if (symbol === '.') return;
        const pattern = symbol === 'D' ? 'chord' : symbol === 'H' ? 'hold' : 'tap';
        const note = {time, scroll:songScrollAt(time), key:'A', color:songLaneColors.A, pattern};
        if (pattern === 'hold') note.endTime = time + 0.3;
        result.push(note);
        if (pattern === 'chord') result.push({...note, key:'J', color:songLaneColors.J});
    }
    // The free-time intro precedes the regular pulse.
    if(selectedSong==='boss')bossChart(difficulty,add);
    else {
    [2.165,2.83,3.495,4.15,4.8,5.48,6.155,7.26,8.38,9.0]
        .forEach((time,i) => add(time, i === 2 || i === 6 ? 'H' : 'x'));
    let ms = 9605;
    for (const phrase of ISOLATION_PHRASES) {
        for (const symbol of phrase[difficulty === 'ELITE' ? 0 : 1]) {
            add(ms / 1000, symbol);
            ms += 150;
        }
    }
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
async function prepareSong(track='isolation') {
    const status = document.getElementById('song-status');
    if (songPreparing || !status || !hasEliteModeAccess()) return;
    songPreparing = true;
    status.textContent = currentLang === 'ja' ? '音声を読み込み中…' : currentLang === 'id' ? 'Memuat audio…' : 'Loading audio…';
    try {
        songAudio ??= new (window.AudioContext || window.webkitAudioContext)();
        await songAudio.resume();
        if (!songBuffer || selectedSong!==track) {
            const response = await fetch(track==='boss'?"./Bossfight%20-%20Dr.%20Finkelfracken%27s%20Cure.mp3":'./Isolation%20-%20Game.opus');
            if (!response.ok) throw Error('Audio HTTP ' + response.status);
            const decoded = await songAudio.decodeAudioData(await response.arrayBuffer());
            if(!status.isConnected)return;
            songBuffer=decoded;selectedSong=track;
        }
        if (!status.isConnected || !hasEliteModeAccess()) return;
        status.textContent = '';
        showMenu(`<h1>♫ ${songTitle()}</h1><h2>${currentLang === 'ja' ? '難易度を選択' : currentLang === 'id' ? 'PILIH TINGKAT KESULITAN' : 'CHOOSE DIFFICULTY'}</h2>
            ${Object.entries(track==='boss'?{ELITE:makeSongChart('ELITE').length,INSANE:makeSongChart('INSANE').length}:ISOLATION_DIFFICULTIES).map(([level, count]) =>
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
    showMenu(`<h1>♫ ${songTitle()} · ${songDifficultyLabel(level)}</h1><p>${ja?'ミス上限を選択':id?'PILIH BATAS MISS':'CHOOSE MISS LIMIT'}</p>
        <p>${ja?'ミスが上限に達するとラウンド終了。レーン配置は毎回変わります。':id?'Ronde selesai saat batas miss tercapai. Jalur note diacak setiap main.':'The round ends at the miss limit. Note lanes shuffle each round.'}</p>
        <button class="btn btn-purple" onclick="practiceSection()"><img width="24" alt="" src="assets/statistics/practice-mode.svg"> ${ja?'区間練習':id?'Latihan segmen':'Practice segment'}</button>
        ${Deck.panels()}${SONG_MISS_LIMITS.map(n=>`<button class="btn btn-blue" onclick="chooseSongMissLimit(${n})">${ja?`${n}ミス`:`${n} MISS`}</button>`).join('')}`);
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
    let lastClock, lastMiss, badgeText, timerText, target, width, height;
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
            const scrollNow=songScrollAt(now-songLead-songDelay);
            const clock = Math.floor(now-songLead);
            if (clock!==lastClock || lastMiss!==game.miss1 || badge.dataset.section!==String(section.start)) {
                lastClock=clock;
                lastMiss=game.miss1;
                const words=currentLang==='id'?{slow:'LAMBAT',medium:'SEDANG',fast:'CEPAT',none:'JEDA PENUTUP'}:currentLang==='ja'?{slow:'低速',medium:'中速',fast:'高速',none:'アウトロ'}:{slow:'SLOW',medium:'MEDIUM',fast:'FAST',none:'OUTRO'};
                const stage=words[section.density==='none'?'none':section.speed];
                if (badge.dataset.section !== String(section.start)) {
                    badge.dataset.speed = section.speed;
                    badge.dataset.section = String(section.start);
                }
                const missLabel = currentLang === 'ja' ? 'ミス' : 'MISS';
                const status = now<songLead?`♫ ${selectedSong==='boss'?'BOSSFIGHT':'ISOLATION'} · ${Math.ceil(songLead-now)}`:`♫ ${selectedSong==='boss'?'BOSSFIGHT':'ISOLATION'} · ${stage} · ${formatClock(Math.floor(position))} / ${formatClock(Math.floor(songBuffer.duration))} · ${missLabel} ${game.miss1}/${game.deckCap1??game.maxMiss}`;
                if (status !== badgeText) badge.textContent = badgeText = status;
            }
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
                game.notesShown=(game.notesShown||0)+1;
                songActive.push({...entry, time: entry.time + songLead + songDelay, tailScroll, node});
            }
            songActive = songActive.filter(entry => {
                if (!entry.node.isConnected) return false;
                if (game.miss1 >= (game.deckCap1??game.maxMiss)) return true;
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
        recordPlayerHit('p1', perfect ? 'perfect' : 'good', perfect ? (rarity?.points ?? 1000) : 500,closest.rarity);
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
    recordPlayerHit('p1', complete ? 'perfect' : 'good', complete ? 10000 : 500,'hold');
    showFeedback(complete ? 'PERFECT' : 'GOOD', 'songHit');
    hold.node.remove();
    _scheduleHUDUpdate();
}
