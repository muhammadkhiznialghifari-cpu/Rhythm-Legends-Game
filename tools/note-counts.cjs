// Run from the repository root with node tools/note-counts.cjs
const fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('RHYTHM LEGENDS.HTML','utf8');
const fn=name=>{
    const start=html.indexOf('        function '+name+'(');
    if(start<0)throw Error(name);
    const rest=html.slice(start);
    return rest.slice(0,rest.search(/^        }\r?$/m)+9);
};
const presets=html.match(/const TEMPO_PRESETS = \{[\s\S]*?\n        };/)[0];
const ranks=html.match(/const RANKS = \[.*?\];/)[0];
const source=presets+'\n'+ranks+'\n'+['getStaticTempoProfile','getTempoProfile','getRankedTempoProfile',
    'getRankedDiffOptions','getLaneCooldown','planArcadeSpawn','spawnNotes','arcadeHoldDuration'].map(fn).join('\n');
const model=new Function('game','window','document','Math','setTimeout','createNote','performance',
    'const _t=()=>({}),applyTempoProfile=()=>{},arcadeHitTarget=()=>window.innerHeight-120;\n'+source+
    '\nreturn {spawnNotes,getRankedDiffOptions,arcadeHoldDuration,RANKS}');
const trials=60,random=Object.create(Math);
let seed=3649;
random.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const game={},screen={},lanes={};
let now,interval,total,hit,holds;
function createNote(key,speed,player,plannedHold){
    const hold=plannedHold;
    const pxPerMs=speed/20,arrival=now+(screen.innerHeight-70)/pxPerMs;
    const tail=arrival+(hold?engine.arcadeHoldDuration():0);
    (lanes['l-'+key]??=[]).push({arrival,tail,pxPerMs,dataset:{hold:hold?'1':'',holdUntil:tail}});
    if(player==='p1'){
        total++;
        if(arrival<game.duration*1000)hit++;
        if(hold)holds++;
    }
}
const document={getElementById:id=>({getElementsByClassName(){
    const list=lanes[id]??[];
    while(list.length&&list[0].tail<=now)list.shift();
    for(const n of list){
        n.laneTop=screen.innerHeight-120-(n.arrival-now)*n.pxPerMs;
        n.dataset.holding=now>=n.arrival?'1':'';
    }
    return list;
}})};
const engine=model(game,screen,document,random,(_,ms)=>interval=ms,createNote,{now:()=>now});
function simulate(){
    for(const k in lanes)lanes[k].length=0;
    total=hit=holds=now=0;
    while(now<game.duration*1000){
        game.elapsedTime=game.rankedElapsedTime=Math.floor(now/1000);
        engine.spawnNotes();
        if(!(interval>0))throw Error('invalid scheduling interval');
        now+=interval;
    }
    return [total,hit,holds];
}
const data=[];
const mean=a=>Math.round(a.reduce((s,x)=>s+x,0)/a.length);
function measure(mode,duration,difficulty,keys,rank=''){
    Object.assign(game,{mode,duration,difficulty,rank,lanes:keys,state:'INGAME',timeLeft:1});
    const runs=Array.from({length:trials},simulate);
    const ns=runs.map(r=>r[0]);
    data.push([mode,rank||'–',difficulty,duration,keys,mean(ns),Math.min(...ns),Math.max(...ns),mean(runs.map(r=>r[1])),mean(runs.map(r=>r[2]))]);
}
const c=vm.createContext({});
vm.runInContext(fs.readFileSync('song-mode.js','utf8'),c);
let out='# Jumlah note Rhythm Legends\n\n## Isolation · 4 tombol\n\n| Tingkat | Total | Tunggal | Pasangan | Hold |\n|---|---:|---:|---:|---:|\n';
for(const d of ['ELITE','INSANE']){
    const a=vm.runInContext(`makeSongChart('${d}')`,c);
    out+=`| ${d} | ${a.length} | ${a.filter(n=>n.pattern==='tap').length} | ${a.filter(n=>n.pattern==='chord').length/2} | ${a.filter(n=>n.pattern==='hold').length} |\n`;
}
out+=`\n## Bossfight · 4 tombol\n\n| Tingkat | Total | Tunggal | Pasangan | Hold |\n|---|---:|---:|---:|---:|\n| ELITE | 450 | 342 | 41 | 26 |\n| INSANE | 637 | 395 | 108 | 26 |\n\nJumlah per lagu tetap untuk lagu penuh. Setiap pasangan berisi dua note. Hold dihitung satu. Keempat pilihan batas miss memakai chart yang sama.\n\n## Mode acak\n\nRata-rata ${trials} simulasi per kombinasi memakai fungsi penjadwalan game, jam ideal, peluang hold 35% pada ketukan tunggal yang tersedia, garis target 120 piksel dari bawah, semua input tepat, tanpa jeda. Tinggi layar dalam piksel CSS. Durasi dalam detik. Min dan maks hanya rentang teramati. Kolom Muncul menghitung semua note yang dibuat, Tiba menghitung kepala note yang mencapai garis sebelum waktu habis, Hold bagian dari Muncul. Jumlah asli dapat berubah karena layar, timing frame, input, dan akhir ronde. Multiplayer dihitung per pemain, gabungan dua pemain dua kali jumlah muncul. Survival tanpa batas, durasi di tabel adalah contoh titik pengukuran. Fase Overclock otomatis.\n\nTutorial, Mode Klik Cepat, gacha dan menu lain tidak menghasilkan note ritme.\n`;
for(const height of [720,768,844,1080]){
    screen.innerHeight=height;data.length=0;
    for(const d of ['DEBUT','ELITE','EXPERT','INSANE','IMPOSSIBLE']){
        for(const sec of [30,60,120,300,600]){
            for(const k of [2,3,4])measure('classic',sec,d,k);
            measure('multi',sec,d,2);
        }
    }
    for(const rank of engine.RANKS)for(const d of engine.getRankedDiffOptions(rank))for(const k of [2,3,4])measure('rank',90,d,k,rank);
    for(const sec of [60,180,300,480,600,900,1200,1800,2100])for(const k of [2,3,4])measure('survival',sec,'AUTO',k);
    for(const sec of [300,600])measure('overclock',sec,'AUTO',4);
    out+=`\n## Tinggi ${height} px\n\n| Mode | Rank internal | Tingkat | Detik | Tombol | Muncul | Min | Maks | Tiba | Hold |\n|---|---|---|---:|---:|---:|---:|---:|---:|---:|\n`;
    out+=data.map(r=>'| '+r.join(' | ')+' |').join('\n')+'\n';
    if(height===768)console.log(data.filter(x=>x[0]==='multi'||x[0]==='overclock'||x[4]===4&&(x[0]!=='rank'||['WARRIOR','MYTHIC','IMMORTAL'].includes(x[1]))).map(x=>x.slice(0,6).join(' ')).join('\n'));
}
fs.writeFileSync('JUMLAH_NOTE.md',out);
