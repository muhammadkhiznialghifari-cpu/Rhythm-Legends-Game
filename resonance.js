// Harmonic Resonance. Rules and simulation share the same configuration.
const Resonance = (() => {
    const price = 150, seconds = 90, limits = [25,40,70,130];
    const song = { ELITE:[85,75,65,50], INSANE:[120,105,90,70] };
    const ranked = { GRANDMASTER:24, EPIC:28, LEGEND:32, MYTHIC:36, IMMORTAL:40 };
    const levels = { DEBUT:0, ELITE:2, EXPERT:4, INSANE:7, IMPOSSIBLE:10 };
    const checkpoints = [[3,55],[5,105],[10,240],[15,390],[20,560],[30,900]];
    const overclock = {300:145,600:320};
    const refund = {3:15,4:60,5:300};
    const rates = {3:89,4:10.2,5:0.8};
    const items = [];
    // Keep IDs stable when adding items: rarity / slot / variant.
    const catalog = {
        3:[
            'Aqua Beat|Cherry Pulse|Lime Drop|Violet Wave|Snow Pixel|Sunset Key|Mint Signal|Ruby Tap',
            'Blue Spark|Tiny Star|Bubble Pop|Pixel Burst|Neon Ring|Frost Dust|Pink Flash|Green Echo',
            'Ocean Line|Pink Circuit|Ice Track|Emerald Rail|Purple Grid|Solar Path',
            'Rookie Beat|Blue Orbit|Neon Cat|Cyber Heart|Pink Ribbon|Silver Loop',
            'Pixel Count|Bounce Beat|Echo Number|Rising Light'
        ],
        4:[
            'Phantom Shard|Sakura Crystal|Thunder Key|Lunar Fragment',
            'Sakura Bloom|Electric Storm|Phantom Slash|Crystal Rain',
            'Tokyo Midnight|Digital Ocean|Violet Cathedral',
            'Cyber Dragon|Moon Guardian|Neon Butterfly',
            'Lightning Chain|Phantom Echo','Midnight Tokyo|Crystal Cavern'
        ],
        5:[
            'Celestial Pulse|Void Symphony','Supernova|Divine Sakura',
            'Astral Highway|Chrono Rift','Crown of Rhythm','Infinite Resonance',
            'Galaxy Beyond|Eternal Eclipse'
        ]
    };
    const hues = {3:[190,346,88,270,208,22,160,354],4:[264,331,195,229],5:[43,276]};
    for (const stars of [3,4,5]) catalog[stars].forEach((list,slot) =>
        list.split('|').forEach((name,i) => items.push({
            id:stars+'-'+slot+'-'+i, stars, slot, name, variant:i+(stars-3)*8,
            hue:(hues[stars][i]+slot*13)%360
        })));
    const byId = Object.fromEntries(items.map(x=>[x.id,x]));
    const pools = [3,4,5].reduce((out,s)=>({...out,[s]:items.filter(x=>x.stars===s)}),{});
    function fresh() {
        return {version:1,dust:0,crystals:0,four:0,five:0,duplicates:0,pulls:0,
            owned:[], equipped:{}, history:[], claimed:[], stats:{}, rounds:[]};
    }
    function valid(p) {
        return p?.version===1 && ['dust','crystals','four','five','duplicates','pulls'].every(k=>
            Number.isSafeInteger(p[k]) && p[k]>=0) && p.four<10 && p.five<80 &&
            ['owned','history','rounds','claimed'].every(k=>Array.isArray(p[k])) &&
            p.owned.every(id=>typeof id==='string'&&Object.hasOwn(byId,id)) && p.history.every(x=>typeof x?.id==="string"&&Object.hasOwn(byId,x.id)&&Number.isSafeInteger(x.index)&&Number.isSafeInteger(x.dust)) &&
            p.equipped && Object.entries(p.equipped).every(([k,v])=>p.owned.includes(v)&&String(byId[v].slot)===k) &&
            p.stats && Object.values(p.stats).every(n=>Number.isSafeInteger(n)&&n>=0);
    }
    function exchange(p,n) {
        if(!Number.isSafeInteger(n)||n<1||n>Math.floor(p.dust/price)) throw Error('funds');
        p.dust-=price*n;
        p.crystals+=n;
        p.stats.converted=(p.stats.converted||0)+n;
    }
    function draw(p,n,random=Math.random) {
        if(![1,10].includes(n)||p.crystals<n) throw Error('funds');
        p.crystals-=n;
        const results=[];
        for(let i=0;i<n;i++) {
            const roll=random()*100;
            // Bring the four-star guarantee forward if both deadlines would coincide.
            const stars=p.five===79 ? 5 : p.four===9 || (p.five===78 && p.four===8) ? 4 :
                roll<rates[5] ? 5 : roll<rates[5]+rates[4] ? 4 : 3;
            p.five=stars===5 ? 0 : p.five+1;
            p.four=stars===4 ? 0 : p.four+1;
            let pool=pools[stars];
            if(stars===5 && p.duplicates>=2) {
                const missing=pool.filter(x=>!p.owned.includes(x.id));
                if(missing.length) pool=missing;
            }
            const item=pool[Math.floor(random()*pool.length)];
            const duplicate=p.owned.includes(item.id);
            const dust=duplicate ? refund[stars] : 0;
            if(!duplicate) p.owned.push(item.id);
            if(stars===5) p.duplicates=duplicate ? p.duplicates+1 : 0;
            p.dust+=dust;
            p.stats['star'+stars]=(p.stats['star'+stars]||0)+1;
            const entry={id:item.id,dust,index:++p.pulls};
            results.push(entry);
            p.history.unshift(entry);
        }
        p.history.length=Math.min(100,p.history.length);
        return results;
    }
    function checkpoint(minutes,lanes) {
        const base=minutes>30 && minutes%5===0 ? 900+30*(minutes-30) :
            checkpoints.find(([m])=>m===minutes)?.[1]||0;
        return Math.floor(base*(8+lanes)/10);
    }
    function reward(r) {
        if(!r.won || !r.score) return 0;
        if(r.mode==='song') {
            const base=song[r.diff]?.[limits.indexOf(r.limit)];
            if(!base) return 0;
            const bonus=!r.miss ? (!r.good ? 30 : 20) : r.accuracy>=98 ? 10 : r.accuracy>=95 ? 5 : 0;
            return base+bonus;
        }
        if(r.mode==='rank' && ranked[r.rank]) return ranked[r.rank]+levels[r.diff]+3*(r.lanes-2);
        if(r.mode==='survival') return checkpoint(r.secured,r.lanes);
        if(r.mode==='overclock') return overclock[r.duration]||0;
        return 0;
    }
    // Persistent achievements use stable metric/goal IDs, never translated labels.
    const goals=[];
    function add(category,metric,targets,tiers) {
        targets.forEach((target,i)=>goals.push({id:metric+'-'+target,category,metric,target,
            tier:tiers[i],dust:[25,50,100,200,400,300][tiers[i]]}));
    }
    add(0,'wins',[1,5,10,25,50,100],[0,0,1,1,2,3]);
    add(0,'classic',[1,10],[0,1]);
    add(1,'ELITE',[1,5,15],[0,1,2]);
    add(1,'INSANE',[1,5,15],[1,2,3]);
    add(1,'tight',[1,5],[0,2]);
    add(1,'clean',[1],[4]);
    add(1,'flawless',[1],[5]);
    add(2,'rank',[1,5,10,25,50],[0,0,0,2,3]);
    add(2,'tier',[3,4,5,6,7],[1,1,2,3,4]);
    add(3,'survival',[1,5],[0,1]);
    add(3,'minutes',[3,5,10,20,30],[0,1,2,3,4]);
    add(4,'short',[1,5,15],[0,1,2]);
    add(4,'long',[1,5,15],[1,2,3]);
    add(5,'combo',[25,50,100,250,500],[0,0,1,2,5]);
    add(5,'perfect',[100,1000,10000],[0,1,2]);
    add(6,'converted',[1,10],[0,1]);
    add(6,'pulls',[1,10,50],[0,0,1]);
    add(6,'star5',[1],[2]);
    add(7,'owned',[1,5,10,30,60],[0,0,0,1,3]);
    // Keep legacy IDs, payouts and claim order intact when moving cards.
    for(const goal of goals){
        if(goal.metric==='classic')goal.category=8;
        if(goal.metric==='combo')goal.category=9;
    }
    const milestones=[
        ['wins',0,[3,15,35,75,150,250,500,1000]],
        ['ELITE',1,[3,10,25,50,100]],
        ['INSANE',1,[3,10,25,50,100]],
        ['clean',1,[3,5,10,25]],
        ['rank',2,[3,15,35,75,100,150,250,500]],
        ['survival',3,[3,10,15,20,30,50,75,100]],
        ['short',4,[3,10,25,50]],
        ['long',4,[3,10,25,50]],
        ['perfect',5,[500,2500,5000,15000,20000,25000,35000,50000,75000,100000]],
        ['converted',6,[5,25,50,100]],
        ['pulls',6,[5,25,75,100]],
        ['owned',7,[3,8,15,20,25,35,40,45,50,55]],
        ['classic',8,[3,5,15,25,35,50,75,100,150,200]],
        ['combo',9,[10,75,150,200,300,400,600,700]],
        ['holds',10,[1,10,25,50,100,250,500,1000,2000,5000]],
        ['equipped',11,[1,3,5,10,25,50,75,100]],
        ['four',12,[1,3,5,10,15,25,50,75,100,150]],
        ['solo',13,[1,5,10,25,50,75,100,150]],
        ['precise',14,[1,3,5,10,25,50,75,100]],
        ['flawless',15,[2,3,5,10]],
    ];
    for(const [metric,category,targets] of milestones){
        targets.forEach((target,i)=>{
            const tier=category===15?5:Math.floor(4*i/targets.length);
            goals.push({id:metric+'-'+target,category,metric,target,tier,dust:[10,15,20,25,50,75][tier]});
        });
    }
    function progress(p,g) {
        return g.metric==='owned' ? p.owned.length : g.metric==='pulls' ? p.pulls : p.stats[g.metric]||0;
    }
    function ready(p,g) {return progress(p,g)>=g.target&&!p.claimed.includes(g.id)}
    function claim(p,id) {
        let dust=0;
        for(const g of goals) if((id==='all'||id===g.id)&&ready(p,g)) {
            p.claimed.push(g.id);dust+=g.dust;
        }
        p.dust+=dust;
        return dust;
    }
    const rankRewardOrder=['WARRIOR','ELITE','MASTER','GRANDMASTER','EPIC','LEGEND','MYTHIC','IMMORTAL'];
    const rankRewards=Object.freeze({ELITE:300,MASTER:450,GRANDMASTER:600,EPIC:750,LEGEND:900,MYTHIC:1500,IMMORTAL:3000});
    const rankRegalia=Object.freeze({MYTHIC:'demi-god',IMMORTAL:'the-eternal-legend'});
    function hasRankReward(p,rank){
        return p.claimed.includes('rank-promotion:'+rank);
    }
    function rankRewardState(p,rank,savedRank){
        if(!Object.hasOwn(rankRewards,rank))return 'none';
        if(hasRankReward(p,rank))return 'claimed';
        const reached=Math.max(rankRewardOrder.indexOf(savedRank),p.stats.tier||0);
        return reached>=rankRewardOrder.indexOf(rank)?'ready':'locked';
    }
    function claimRankReward(p,rank,savedRank){
        if(rankRewardState(p,rank,savedRank)!=='ready')return 0;
        const dust=rankRewards[rank];
        p.claimed.push('rank-promotion:'+rank);
        p.dust+=dust;
        return dust;
    }
    function settle(p,r) {
        if(!r.won || !r.score || r.mode==='multi' || p.rounds.includes(r.id)) return 0;
        if(r.mode==='survival'&&!checkpoint(r.secured,r.lanes)) return 0;
        p.rounds.unshift(r.id);
        p.rounds.length=Math.min(32,p.rounds.length);
        const s=p.stats, inc=(k,n=1)=>s[k]=(s[k]||0)+n;
        inc('wins'); inc(r.mode); inc('perfect',r.perfect);
        if(r.holds)inc('holds',r.holds);
        if(r.lanes===4)inc('four');
        inc(r.assisted?'equipped':'solo');
        if(r.accuracy>=98)inc('precise');
        if(!r.assisted)s.combo=Math.max(s.combo||0,r.combo);
        s.tier=Math.max(s.tier||0,r.tier);
        if(r.mode==='song'){
            inc(r.diff);
            if(r.diff==='INSANE'&&r.limit===25&&!r.assisted) inc('tight');
            if(!r.miss){inc('clean');if(!r.good) inc('flawless')}
        }
        if(r.mode==='overclock') inc(r.duration===300?'short':'long');
        if(r.mode==='survival') s.minutes=Math.max(s.minutes||0,r.secured);
        const dust=reward(r);
        p.dust+=dust;
        return dust;
    }
    return {price,seconds,limits,song,ranked,levels,checkpoints,overclock,rates,refund,items,byId,
        goals,fresh,valid,exchange,draw,checkpoint,reward,progress,ready,claim,settle,rankRewards,rankRegalia,hasRankReward,rankRewardState,claimRankReward};
})();
