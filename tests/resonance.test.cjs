const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const R=new Function(fs.readFileSync(path.join(__dirname,'..','resonance.js'),'utf8')+';return Resonance')();
test('Ranked pays the starting rank exactly once even on promotion',()=>{
    const ranks=['WARRIOR','ELITE','MASTER','GRANDMASTER','EPIC','LEGEND','MYTHIC','IMMORTAL'];
    ranks.forEach((rank,i)=>{
        const p=R.fresh(), round={id:'round',rank,mode:'rank',score:100,won:true,tier:Math.min(i+1,7),diff:'IMPOSSIBLE',lanes:4,perfect:1,combo:1};
        const expected=[0,20,35,55,75,95,120,150][i];
        assert.equal(R.settle(p,{...round,won:false}),0);
        assert.equal(R.settle(p,round),expected);
        assert.equal(R.settle(p,round),0);
        assert.equal(p.dust,expected);
    });
});

test('Hall of Fame pays each reached rank once and keeps achievement claims separate',()=>{
    const p=R.fresh();
    const rewards={ELITE:300,MASTER:450,GRANDMASTER:600,EPIC:750,LEGEND:900,MYTHIC:1500,IMMORTAL:3000};
    assert.deepEqual(R.rankRewards,rewards);
    assert.equal(R.claimRankReward(p,'WARRIOR','IMMORTAL'),0);
    assert.equal(R.claimRankReward(p,'IMMORTAL','MYTHIC'),0);
    assert.equal(R.claimRankReward(p,'constructor','IMMORTAL'),0);
    for(const [rank,dust] of Object.entries(rewards)){
        assert.equal(R.claimRankReward(p,rank,'IMMORTAL'),dust);
        assert.equal(R.claimRankReward(p,rank,'IMMORTAL'),0);
    }
    assert.equal(p.dust,7500);
    assert.equal(R.claim(p,'all'),0);
    assert.ok(R.valid(p));
    const oldProfile=R.fresh();
    oldProfile.stats.tier=6;
    assert.equal(R.claimRankReward(oldProfile,'MYTHIC','ELITE'),1500);
    assert.equal(R.claimRankReward(oldProfile,'IMMORTAL','ELITE'),0);
});
test('100 items, 200 unique goals, legacy payouts preserved and new goals claimed once',()=>{
    assert.equal(Object.keys(R.byId).length,100);
    assert.deepEqual([3,4,5].map(s=>R.items.filter(x=>x.stars===s).length),[57,28,15]);
    assert.equal(new Set(R.goals.map(g=>g.id)).size,200);
    assert.equal(new Set(R.goals.map(g=>g.category)).size,16);
    assert.equal(R.goals.slice(0,60).reduce((n,g)=>n+g.dust,0),5700);
    const p=R.fresh();
    for(const g of R.goals)p.stats[g.metric]=Math.max(p.stats[g.metric]||0,g.target);
    p.owned=Object.keys(R.byId);p.pulls=100;
    assert.equal(R.claim(p,'all'),R.goals.reduce((n,g)=>n+g.dust,0));
    assert.equal(p.claimed.length,200);
    assert.equal(R.claim(p,'all'),0);
    assert.ok(R.valid(p));
});
test('max exchange leaves exact change, invalid transactions have no effect',()=>{
    const p=R.fresh();p.dust=846;
    for(const n of [-1,0,1.5,NaN,6])assert.throws(()=>R.exchange(p,n));
    R.exchange(p,5);
    assert.deepEqual([p.dust,p.crystals],[96,5]);
    for(const n of [-1,0,2,10])assert.throws(()=>R.draw(p,n));
    assert.deepEqual([p.dust,p.crystals,p.pulls],[96,5,0]);
});
test('one million pulls stay within both hard limits, including batch boundaries',()=>{
    let seed=993,random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
    const p=R.fresh();p.crystals=1e6;
    const gap={4:0,5:0};
    for(let i=0;i<100000;i++){
        const entries=R.draw(p,10,random);
        for(const e of entries){
            const s=R.byId[e.id].stars;
            gap[4]++;gap[5]++;
            if(s!==3)gap[s]=0;
            assert.ok(gap[4]<10&&gap[5]<80);
        }
        assert.equal(p.four,gap[4]);assert.equal(p.five,gap[5]);
    }
    assert.equal(p.pulls,1e6);assert.equal(p.history.length,100);assert.equal(p.crystals,0);
    assert.ok(R.valid(p));
});
test('pity collision and duplicate protection',()=>{
    const p=R.fresh();p.crystals=10;p.five=78;p.four=8;
    const batch=R.draw(p,10,()=>.6);
    assert.deepEqual(batch.slice(0,2).map(e=>R.byId[e.id].stars),[4,5]);
    const b=R.fresh();b.crystals=10;
    const result=R.draw(b,10,()=>0);
    assert.deepEqual(result.slice(0,4).map(e=>e.dust),[0,300,300,0]);
    assert.notEqual(result[0].id,result[3].id);
});
test('rank cutoff, song bonus, survival and overclock rewards, no rewards on failure',()=>{
    const win={won:true,score:10,lanes:4,mode:'rank',diff:'EXPERT',rank:'MASTER',tier:3,combo:1,perfect:1,id:1};
    assert.equal(R.reward(win),35);
    assert.equal(R.reward({...win,rank:'GRANDMASTER'}),55);
    assert.equal(R.reward({...win,mode:'song',diff:'INSANE',limit:25,good:0,miss:0}),150);
    assert.equal(R.reward({...win,mode:'song',diff:'ELITE',limit:130,miss:5,accuracy:98}),60);
    assert.equal(R.reward({...win,mode:'overclock',duration:600}),320);
    assert.equal(R.reward({...win,mode:'survival',secured:35}),1260);
    const p=R.fresh(),r={...win,mode:'survival',secured:10};
    assert.equal(R.settle(p,{...r,won:false}),0);
    assert.equal(R.settle(p,r),288);assert.equal(R.settle(p,r),0);
    assert.equal(p.stats.wins,1);assert.equal(p.dust,288);
});

test('every five-star item is reachable on a guaranteed draw',()=>{
    const pool=R.items.filter(x=>x.stars===5);
    for(const [i,item] of pool.entries()){
        const p=R.fresh();
        p.five=79;p.crystals=1;
        assert.equal(R.draw(p,1,()=>(i+.5)/pool.length)[0].id,item.id);
    }
});
