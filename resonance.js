// Harmonic Resonance. Rules and simulation share the same configuration.
const Resonance = (() => {
    const price = 150, seconds = 90, limits = [25,40,70,130];
    const song = { ELITE:[85,75,65,50], INSANE:[120,105,90,70] };
    const ranked = Object.freeze({WARRIOR:0, ELITE:20, MASTER:35, GRANDMASTER:55, EPIC:75, LEGEND:95, MYTHIC:120, IMMORTAL:150});
    const checkpoints = [[3,55],[5,105],[10,240],[15,390],[20,560],[30,900]];
    const overclock = {300:145,600:320};
    const refund = {3:15,4:60,5:300};
    const rates = {3:89,4:10.2,5:0.8};
    // Stable IDs keep saved items, mastery and effects together across updates.
    const catalog = [
        ['3-0-0', 'Aqua Beat', 'p3', 0, 190],
        ['3-0-1', 'Cherry Pulse', 'g4', 1, 346],
        ['3-0-2', 'Lime Drop', 'm2', 2, 88],
        ['3-0-3', 'Violet Wave', 'h5', 3, 270],
        ['3-0-4', 'Snow Pixel', 'd3', 4, 208],
        ['3-0-5', 'Sunset Key', 'f5', 5, 22],
        ['3-0-6', 'Mint Signal', 'b4', 6, 160],
        ['3-0-7', 'Ruby Tap', 't4', 7, 354],
        ['3-1-0', 'Blue Spark', 's6', 0, 203],
        ['3-1-1', 'Tiny Star', 'n6', 1, 359],
        ['3-1-2', 'Bubble Pop', 'g5', 2, 101],
        ['3-1-3', 'Pixel Burst', 'e6', 3, 283],
        ['3-1-4', 'Neon Ring', 'c6', 4, 221],
        ['3-1-5', 'Frost Dust', 'd4', 5, 35],
        ['3-1-6', 'Pink Flash', 'f6', 6, 173],
        ['3-1-7', 'Green Echo', 'v8', 7, 7],
        ['3-2-0', 'Ocean Line', 'm1', 0, 216],
        ['3-2-1', 'Pink Circuit', 'b5', 1, 12],
        ['3-2-2', 'Ice Track', 'h6', 2, 114],
        ['3-2-3', 'Emerald Rail', 't3', 3, 296],
        ['3-2-4', 'Purple Grid', 'p4', 4, 234],
        ['3-2-5', 'Solar Path', 'n5', 5, 48],
        ['3-3-0', 'Rookie Beat', 'a2', 0, 229],
        ['3-3-1', 'Blue Orbit', 'd2', 1, 25],
        ['3-3-2', 'Neon Cat', 's5', 2, 127],
        ['3-3-3', 'Cyber Heart', 'v7', 3, 309],
        ['3-3-4', 'Pink Ribbon', 'e5', 4, 247],
        ['3-3-5', 'Silver Loop', 'g6', 5, 61],
        ['3-4-0', 'Pixel Count', 'c5', 0, 242],
        ['3-4-1', 'Bounce Beat', 'b3', 1, 38],
        ['3-4-2', 'Echo Number', 'f4', 2, 140],
        ['3-4-3', 'Rising Light', 'h4', 3, 322],
        ['4-0-0', 'Phantom Shard', 'p7', 8, 264],
        ['4-0-1', 'Sakura Crystal', 'd8', 9, 331],
        ['4-0-2', 'Thunder Key', 'n12', 10, 195],
        ['4-0-3', 'Lunar Fragment', 'm4', 11, 229],
        ['4-1-0', 'Sakura Bloom', 's12', 8, 277],
        ['4-1-1', 'Electric Storm', 'h10', 9, 344],
        ['4-1-2', 'Phantom Slash', 't8', 10, 208],
        ['4-1-3', 'Crystal Rain', 'g12', 11, 242],
        ['4-2-0', 'Tokyo Midnight', 'e11', 8, 290],
        ['4-2-1', 'Digital Ocean', 'b8', 9, 357],
        ['4-2-2', 'Violet Cathedral', 'c12', 10, 221],
        ['4-3-0', 'Cyber Dragon', 'v16', 8, 303],
        ['4-3-1', 'Moon Guardian', 'f10', 9, 10],
        ['4-3-2', 'Neon Butterfly', 'x1', 10, 234],
        ['4-4-0', 'Lightning Chain', 'd7', 8, 316],
        ['4-4-1', 'Phantom Echo', 'c10', 9, 23],
        ['4-5-0', 'Midnight Tokyo', 'k1', 8, 329],
        ['4-5-1', 'Crystal Cavern', 'a6', 9, 36],
        ['5-0-0', 'Celestial Pulse', 'p12', 16, 43],
        ['5-0-1', 'Void Symphony', 's25', 17, 276],
        ['5-1-0', 'Supernova', 'h20', 16, 56],
        ['5-1-1', 'Divine Sakura', 'k3', 17, 289],
        ['5-2-0', 'Astral Highway', 'm7', 16, 69],
        ['5-2-1', 'Chrono Rift', 'x2', 17, 302],
        ['5-3-0', 'Crown of Rhythm', 'a10', 16, 82],
        ['5-4-0', 'Infinite Resonance', 'c15', 16, 95],
        ['5-5-0', 'Galaxy Beyond', 'd15', 16, 108],
        ['5-5-1', 'Eternal Eclipse', 'e18', 17, 341],
        ['3-0-8', 'Opal Drop', 't5', 20, 319],
        ['3-0-9', 'Velvet Key', 'g3', 21, 96],
        ['3-0-10', 'Polar Ice', 'p2', 22, 233],
        ['3-0-11', 'Citrus Pop', 'n7', 23, 10],
        ['3-1-8', 'Ember Snap', 's4', 24, 147],
        ['3-1-9', 'Glacier Bloom', 'h3', 25, 284],
        ['3-1-10', 'Halo Flare', 'f3', 26, 61],
        ['3-1-11', 'Coral Spark', 'v6', 27, 198],
        ['3-2-6', 'Flux Rail', 'm2', 28, 335],
        ['3-2-7', 'Cloud Route', 'b3', 29, 112],
        ['3-2-8', 'Starlit Bridge', 'e4', 30, 249],
        ['3-2-9', 'Lime Transit', 'd3', 31, 26],
        ['3-3-6', 'Bronze Orbit', 'g4', 32, 163],
        ['3-3-7', 'Echo Crest', 'n4', 33, 300],
        ['3-3-8', 'Petal Ring', 'p3', 34, 77],
        ['3-3-9', 'Ion Laurel', 'm1', 35, 214],
        ['3-4-4', 'Beat Meter', 'b4', 36, 351],
        ['3-4-5', 'Pulse Link', 'c4', 37, 128],
        ['3-4-6', 'Nova Count', 'a2', 38, 265],
        ['3-4-7', 'Ocean Tempo', 't4', 39, 42],
        ['3-5-0', 'Moon Lagoon', 'e5', 40, 179],
        ['3-5-1', 'Aster Field', 'd2', 41, 316],
        ['3-5-2', 'Rose Horizon', 'f4', 42, 93],
        ['3-5-3', 'Quiet Comet', 's5', 43, 230],
        ['3-5-4', 'Cobalt Drift', 'h4', 44, 7],
        ['4-0-4', 'Sapphire Key', 't9', 45, 144],
        ['4-0-5', 'Blazing Orbit', 'n13', 46, 281],
        ['4-1-4', 'Arc Bloom', 's11', 47, 58],
        ['4-1-5', 'Frozen Cascade', 'v15', 48, 195],
        ['4-2-3', 'Zenith Rail', 'm5', 49, 332],
        ['4-2-4', 'Meridian Shift', 'h11', 50, 109],
        ['4-3-3', 'Ember Guard', 'x1', 51, 246],
        ['4-4-2', 'Tempo Surge', 'b9', 52, 23],
        ['4-4-3', 'Crystal Circuit', 'c11', 53, 160],
        ['4-5-2', 'Opaline Sky', 'd9', 54, 297],
        ['5-0-2', 'Prism Relay', 'v22', 55, 74],
        ['5-1-2', 'Quasar Overture', 'f15', 56, 211],
        ['5-4-1', 'Eventide Engine', 'c17', 57, 348],
        ['5-3-1', 'Aurora Bastion', 'm6', 58, 125],
        ['5-5-2', 'Nebula Mint', 'd16', 59, 262],
    ];
    const items = catalog.map(([id,name,skill,variant,hue])=>{
        const [stars,slot]=id.split('-').map(Number);
        return {id,stars,slot,name,variant,hue,skill};
    });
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
        if(r.mode==='rank' && Object.hasOwn(ranked,r.rank))return ranked[r.rank];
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
    return {price,seconds,limits,song,ranked,checkpoints,overclock,rates,refund,items,byId,
        goals,fresh,valid,exchange,draw,checkpoint,reward,progress,ready,claim,settle,rankRewards,rankRegalia,hasRankReward,rankRewardState,claimRankReward};
})();
