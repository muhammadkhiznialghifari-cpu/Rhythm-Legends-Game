const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {Deck:D,Resonance:R}=new Function('window',fs.readFileSync('resonance.js','utf8')+'\n'+fs.readFileSync('deck.js','utf8')+'\nreturn {Deck,Resonance}')({addEventListener(){}});
const ids=R.items.map(x=>x.id);
test('34220 combinations and 60 ranked builds obey caps',()=>{
 let combinations=0;
 function check(a,rank){
   let z=D.build(a,rank);
   assert.ok(z.d<=(rank?10:25)&&z.m<=(rank?3:10)&&z.x<=(rank?1:2)&&z.k<=(rank?1:3));
   for(const kind of ['hold','golden','diamond','normal']){
    const points=D.hit(z,10000,true,kind,130,99,100,false);
    assert.ok(points>=10000&&points<=(rank?10800:13000));
   }
   assert.equal(z.bonus,z.list.reduce((a,q)=>a+q.earned,0));
 }
 for(let i=0;i<60;i++){
    check([ids[i]],true);
    for(let j=i+1;j<60;j++)for(let k=j+1;k<60;k++){check([ids[i],ids[j],ids[k]],false);combinations++}
 }
 assert.equal(combinations,34220);
});
test('daily and weekly rewards are idempotent and capped',()=>{
 const p=R.fresh();assert.equal(D.missions(p),5);assert.equal(D.missions(p),0);
 for(let i=0;i<15;i++)D.missions(p,true,300,ids.slice(0,3));
 assert.equal(p.dust,150);
 assert.equal(D.checkProfile(p),true);p.decks={song0:['fake']};assert.equal(D.checkProfile(p),false);
});
test('hold perfect, combo, rank cap and separate scores',()=>{
 const z=D.build(['5-1-0']);assert.equal(D.hit(z,10000,true,'hold',1,2,20,false),12000);
 assert.equal(D.hit(z,500,false,'hold',1,2,20,false),500);
 assert.equal(D.hit(D.build(['5-1-0'],true),10000,true,'hold',1,2,20,false),10800);
});