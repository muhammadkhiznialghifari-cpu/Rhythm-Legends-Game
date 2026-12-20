const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
function engine() {
    const c=vm.createContext({});
    vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'..','song-mode.js'),'utf8'),c);
    return expression=>vm.runInContext(expression,c);
}
test('All 14 user sections cover the song, with exact speed boundaries',()=>{
    const run=engine();
    assert.deepEqual(Array.from(run('ISOLATION_SEGMENTS.map(s=>s.start)')),[0,10,23,47,52,66,86,115,133,143,162,171,191,197]);
    assert.deepEqual(Array.from(run('ISOLATION_SEGMENTS.map(s=>s.speed)')),['slow','medium','fast','slow','medium','fast','fast','fast','slow','fast','medium','fast','slow','slow']);
    assert.equal(run('ISOLATION_SEGMENTS.at(-1).end'),199.24);
    assert.equal(run('ISOLATION_SEGMENTS.every((s,i,a)=>!i || s.start===a[i-1].end)'),true);
});
test('Chart fills long gaps and leaves the closing silence empty',()=>{
    const run=engine();run('globalThis.chart=makeSongChart()');
    assert.equal(run('chart.every((n,i,a)=>n.time>=0 && n.time+0.14<197 && (!i || n.time>=a[i-1].time))'),true);
    assert.equal(run('chart.every(n=>Math.abs(n.scroll-songScrollAt(n.time))<1e-9)'),true);
    assert.equal(run(`(()=>{const times=[...new Set(chart.map(n=>n.time))];
        return times.slice(1).every((t,i)=>t-times[i]<=1.121); })()`),true);
    assert.equal(run(`ISOLATION_SEGMENTS.slice(0,-1).every(s=>{
        const times=[...new Set(chart.filter(n=>songSegmentAt(n.time)===s).map(n=>n.time))];
        return times.length>0 && times.slice(1).every((t,i)=>t-times[i]>=0.149-1e-9);
    })`),true);
    assert.equal(run(`ISOLATION_SEGMENTS.filter(s=>s.speed==='fast').every(s=>
        chart.filter(n=>n.time>=s.start && n.time<s.end).length/(s.end-s.start)>1.8)`),true);
});
test('Scroll is continuous and increasing across every speed change',()=>{
    const run=engine();
    for(const time of Array.from(run('ISOLATION_SEGMENTS.slice(1).map(s=>s.start)'))) {
        const before=run(`songScrollAt(${time}-1e-7)`),at=run(`songScrollAt(${time})`),after=run(`songScrollAt(${time}+1e-7)`);
        assert.ok(before<at && at<after && after-before<1e-6);
    }
    assert.equal(run(`(()=>{const c=makeSongChart();for(let t=-2;t<200;t+=0.017){
        const visible=c.filter(n=>n.time>=t && n.scroll-songScrollAt(t)<=1);
        if(visible.some(n=>n.scroll<songScrollAt(t)))return false;
    }return true})()`),true);
});
test('Each playable section has notes while the outro stays empty',()=>{
    const run=engine();
    const counts=Array.from(run('ISOLATION_SEGMENTS.map(s=>makeSongChart().filter(n=>n.time>=s.start && n.time<s.end).length)'));
    counts.forEach((count,i)=>{
        if(i===13)assert.equal(count,0);
        else assert.ok(count>0,'notes in section '+i);
    });
    assert.equal(run(`(()=>{const c=randomizeSongLanes(makeSongChart()),last=new Map();for(const n of c){
        if(n.time-(last.get(n.key)??-1)<0.299)return false;last.set(n.key,n.endTime ?? n.time);
    }return true})()`),true);
});
test('Random lanes preserve timestamps, spacing metadata, and distinct chord lanes',()=>{
    const run=engine();
    assert.equal(run(`(()=>{const a=makeSongChart(),b=randomizeSongLanes(a);
        return a.length===b.length && b.every((n,i)=>n.time===a[i].time && n.scroll===a[i].scroll && songLaneColors[n.key]===n.color) &&
            b.every((n,i)=>!i || n.time!==b[i-1].time || n.key!==b[i-1].key);
    })()`),true);
});
test('Doubles share lanes without locking into alternating pairs across replays',()=>{
    const run=engine();
    assert.ok(run(`(()=>{
        const chart=makeSongChart();
        for(let round=0;round<32;round++){
            const groups=new Map(), last=new Map();
            for(const n of randomizeSongLanes(chart)){
                if(n.time-(last.get(n.key)??-1)<0.299)return false;
                last.set(n.key,n.endTime??n.time);
                if(!groups.has(n.time))groups.set(n.time,[]);
                groups.get(n.time).push(n.key);
            }
            const pairs=[...groups.values()].filter(keys=>keys.length===2).map(keys=>keys.sort().join(''));
            let shared=0;
            for(let i=1;i<pairs.length;i++){
                const a=pairs[i-1], b=pairs[i];
                if(a!==b && [...a].some(key=>b.includes(key)))shared++;
            }
            if(new Set(pairs).size!==6 || shared<80)return false;
        }
        return true;
    })()`));
});
for (const [level, count, pairs, holds, taps] of [['ELITE',850,150,75,475],['INSANE',1150,225,100,600]]) {
    test(level + ' leaves release space and caps rolling density across section boundaries', () => {
        const run = engine();
        const chart = run('makeSongChart("' + level + '")');
        const caps = level === 'ELITE' ? [7,12,27] : [9,16,36];
        for (let i=0; i<chart.length; i++) {
            const n = chart[i];
            if (n.pattern === 'hold') {
                assert.ok(Math.abs(n.endTime - n.time - 0.3) < 1e-8);
                assert.ok(chart[i+1].time - n.endTime >= 0.15 - 1e-8);
            }
            [1,2,5].forEach((seconds,k) => {
                const after = chart[i+caps[k]];
                assert.ok(!after || after.time - n.time >= seconds - 1e-8);
            });
        }
        const first = run('randomizeSongLanes(makeSongChart("' + level + '"))');
        const second = run('randomizeSongLanes(makeSongChart("' + level + '"))');
        assert.ok(first.filter((n,i)=>n.key !== second[i].key).length > count * 0.6);
        assert.ok(first.every((n,i)=>n.time === second[i].time && n.pattern === second[i].pattern));
    });
    test(level + ' matches the requested breakdown without overlapping lanes', () => {
        const run = engine();
        const expression = '(() => { const chart=makeSongChart(' + JSON.stringify(level) + ');' +
            'for(let i=0;i<64;i++){const last=new Map();for(const n of randomizeSongLanes(chart)){' +
            'if(n.time-(last.get(n.key)??-1)<0.299)throw Error("Lane overlap");last.set(n.key,n.endTime??n.time);}}' +
            'const hold=chart.filter(n=>n.pattern==="hold");' +
            'if(hold.some(n=>n.endTime>=songSegmentAt(n.time).end))throw Error("Hold crosses a section");' +
            'return [chart.length,chart.filter(n=>n.pattern==="chord").length/2,hold.length,chart.filter(n=>n.pattern==="tap").length];})()';
        assert.deepEqual(Array.from(run(expression)), [count, pairs, holds, taps]);
    });
}
test('Early hold release gives 500 points and full hold gives 10000',()=>{
    const run=engine();
    const result=run(`(()=>{
        const calls=[];
        globalThis.game={};
        globalThis.recordPlayerMiss=(_,amount)=>calls.push(['miss',amount]);
        globalThis.recordPlayerHit=(_,judgment,points)=>calls.push([judgment,points]);
        globalThis.showFeedback=()=>{};
        globalThis._scheduleHUDUpdate=()=>{};
        const note=()=>({isConnected:true,remove(){this.isConnected=false}});
        songActive=[{key:'A',holding:true,endTime:1,node:note()}];
        songTime=()=>songLead+0.5;
        finishSongHold('A');
        songActive=[{key:'A',holding:true,endTime:1,node:note()}];
        songTime=()=>songLead+1;
        finishSongHold('A');
        return calls;
    })()`);
    assert.deepEqual(Array.from(result, entry=>Array.from(entry)),[['good',500],['perfect',10000]]);
});
test('A queued keyboard input gets the special note score at its input time',()=>{
    const run=engine();
    assert.equal(run(`(()=>{
        globalThis.game={state:'INGAME'};
        globalThis.recordPlayerHit=(_,judgment,points)=>score=judgment==='perfect'?points:0;
        globalThis._scheduleHUDUpdate=globalThis.showFeedback=globalThis.setTimeout=()=>{};
        let score=0, removed=false;
        songSource={}; songAudio={state:'running'}; songTime=()=>10.10;
        songActive=[{key:'A',time:10,rarity:'diamond',node:{isConnected:true,
            parentElement:{classList:{add(){}}},remove(){removed=true}}}];
        hitSongNote('A',100);
        return removed && score===5000;
    })()`),true);
});
for(const [difficulty,count] of [['ELITE',850],['INSANE',1150]]) {
test(`Every ${difficulty} event can score Perfect through a full simulated song`,()=>{
    const run=engine();
    const result=run(`(()=>{
        let perfect=0,miss=0,ghost=0,ended=false,nextFrame;
        const elements=new Map(), classes={add(){},remove(){}};
        function element(){return {offsetTop:0,offsetHeight:18,style:{setProperty(){}},dataset:{},classList:classes,isConnected:true,
            appendChild(n){n.parentElement=this;n.isConnected=true},setAttribute(){},remove(){this.isConnected=false}}}
        globalThis.document={body:element(),getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id)},
            createElement:element,querySelector:()=>({offsetTop:600,offsetHeight:18})};
        globalThis.game={mode:'song',difficulty:'${difficulty}',state:'INGAME',sessionId:1,isPaused:false,maxMiss:65,miss1:0};
        globalThis.currentLang='id';
        globalThis.requestAnimationFrame=fn=>{nextFrame=fn;return 1};
        globalThis.cancelAnimationFrame=()=>{};
        globalThis.setTimeout=fn=>fn();
        globalThis.recordPlayerHit=(p,judgment)=>{if(judgment==='perfect')perfect++};
        globalThis.recordPlayerMiss=()=>{miss++;game.miss1++};
        globalThis.applyGhostHitPenalty=()=>ghost++;
        globalThis.showFeedback=globalThis._scheduleHUDUpdate=globalThis.updateIngameTimerBar=globalThis.checkGameOver=()=>{};
        globalThis.formatClock=String;
        globalThis.endGame=()=>{ended=true;game.state='ENDSCREEN'};
        songAudio={currentTime:0,baseLatency:0.01,outputLatency:0.07,
            createBufferSource:()=>({connect(){},disconnect(){},start(){},stop(){}}),
            createGain:()=>({gain:{},connect(){},disconnect(){}})};
        songBuffer={duration:199.24};startSongPlayback();
        const chart=songChart.slice();let index=0;
        for(let t=0;t<202 && !ended;t+=0.005){
            songAudio.currentTime=t;nextFrame();
            while(index<chart.length && chart[index].time+songLead+songDelay<=t)hitSongNote(chart[index++].key);
        }
        return {perfect,miss,ghost,ended,count:chart.length};
    })()`);
    assert.equal(result.count,count);
    assert.equal(result.perfect,result.count);
    assert.equal(result.miss,0);assert.equal(result.ghost,0);assert.equal(result.ended,true);
});
}
test('Pending audio resume cannot restart playback after a pause or exit',async()=>{
    const run=engine();
    const result=await run(`(async()=>{
        const resolves=[];let starts=0;
        globalThis.game={state:'INGAME',mode:'song',sessionId:1,isPaused:false};
        globalThis.cancelAnimationFrame=()=>{};
        globalThis.document={getElementById:()=>null,body:{classList:{remove(){}}}};
        songBuffer={};songFrame=1;
        songAudio={state:'running',currentTime:0,resume:()=>new Promise(r=>resolves.push(r)),
            createBufferSource:()=>({connect(){},start(){starts++},stop(){},disconnect(){}}),
            createGain:()=>({gain:{},connect(){},disconnect(){}})};
        pauseSongPlayback(false);
        const waiting=songResuming && songSource===undefined;
        game.isPaused=true;pauseSongPlayback(true);
        game.isPaused=false;pauseSongPlayback(false);
        resolves[0]();for(let i=0;i<5;i++)await Promise.resolve();
        const ignored=starts===0;
        resolves[1]();for(let i=0;i<5;i++)await Promise.resolve();
        const restored=starts===1 && !songResuming;
        game.isPaused=true;pauseSongPlayback(true);
        game.isPaused=false;pauseSongPlayback(false);
        stopSongPlayback();game.state='MENU';
        resolves[2]();for(let i=0;i<5;i++)await Promise.resolve();
        return {waiting,ignored,restored,exited:starts===1 && songSource===null};
    })()`);
    assert.equal(result.waiting,true);assert.equal(result.ignored,true);
    assert.equal(result.restored,true);assert.equal(result.exited,true);
});
