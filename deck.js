// Stable catalogue order, independent of cosmetic slots.
const Deck=(()=>{
 const R=Resonance,T=(id,en,ja)=>currentLang==='ja'?ja:currentLang==='id'?id:en;
 const labels={
 p:['Perfect','Perfect','パーフェクト'],g:['Good','Good','グッド'],h:['Hold sempurna','Perfect hold','ホールド成功'],
 s:['Note spesial Perfect','Perfect special','特殊ノート成功'],a:['Semua hit','All hits','全ヒット'],
 c:['Kombo ≥100','Combo ≥100','コンボ100以上'],b:['Kombo ≥30','Combo ≥30','コンボ30以上'],
 e:['25% terakhir / Survival mulai 3 menit','Last quarter / Survival after 3 min','終盤25%・サバイバル3分後'],
 d:['Dust kemenangan','Win Dust','勝利Dust'],m:['Batas miss','Miss limit','ミス上限'],
 x:['Perisai miss biasa','Normal miss shield','通常ミス保護'],k:['Pelindung kombo','Combo guard','コンボ保護'],
 f:['30 detik awal','First 30 seconds','最初の30秒'],t:['Tap Perfect','Perfect taps','タップ成功'],
 n:['Golden Perfect','Golden Perfect','ゴールド成功'],v:['Diamond Perfect','Diamond Perfect','ダイヤ成功']};
 const specs=[
 'p3 g4 m2 h5 d3 f5 b4 t4 s6 n6 g5 e6 c6 d4 f6 v8 m1 b5 h6 t3 p4 n5 a2 d2 s5 v7 e5 g6 c5 b3 f4 h4',
 'p7 d8 n12 m4 s12 h10 t8 g12 e11 b8 c12 v16 f10 x1 d7 c10 k1 a6',
 'p12 s25 h20 k3 m7 x2 a10 c15 d15 e18'].join(' ').split(' ');
 const powers=new Map(R.items.map((x,i)=>[x.id,{id:x.id,key:specs[i][0],value:+specs[i].slice(1)}]));
 const group=k=>'mdxk'.includes(k)?(k==='d'?'dust':'guard'):'cb'.includes(k)?'chain':'pth'.includes(k)?'precision':'ef'.includes(k)?'time':'power';
 const family=id=>T(...({
    power:['Serangan','Power','攻撃'],precision:['Presisi','Precision','精度'],guard:['Pertahanan','Defense','防御'],
    chain:['Kombo','Chain','コンボ'],dust:['Hadiah','Fortune','報酬'],time:['Waktu','Timing','時間']
 })[group(powers.get(id).key)]);
 const limit=(key,rank)=>({d:rank?10:25,m:rank?3:10,k:rank?1:3,x:rank?1:2}[key]??(rank?8:30));
 const winsPerLevel=5,maxLevel=5;
 const masteryWins=(p,id)=>p.mastery?.[id]||0;
 const level=(p,id)=>Math.min(maxLevel,1+Math.floor(masteryWins(p,id)/winsPerLevel));
 function itemPower(id,rank=false,lv=1){
    const {key,value}=powers.get(id);
    const boost=rank?0:key==='d'?Math.floor((lv-1)/2):key==='m'?Number(lv===maxLevel):'kx'.includes(key)?0:lv-1;
    return {id,key,value:Math.min(value+boost,limit(key,rank))};
 }
 const effectText=({key,value})=>T(...labels[key])+' +'+value+('mkx'.includes(key)?'':'%');
 const desc=(id,rank=false,lv=1)=>effectText(itemPower(id,rank,lv));
 function build(ids,rank=false,mastery={}){
    const list=ids.map(id=>({...itemPower(id,rank,level({mastery},id)),earned:0})),groups=list.map(q=>group(q.key));
    let synergy='';
    if(list.length===3&&!rank){
      const extra=(key,value)=>list.push({key,value,earned:0});
      if(groups.every(g=>g==='power')){synergy='Supernova';extra('a',3)}
      else if(groups.every(g=>g==='guard')){synergy='Celestial Shield';extra('m',2)}
      else if(groups.every(g=>g==='dust')){synergy='Golden Orbit';extra('d',5)}
      else if(['power','chain','precision'].every(g=>groups.includes(g))){synergy='Perfect Trinity';extra('p',5)}
      else if(new Set(groups).size===3){synergy='Harmonic Balance';extra('a',2);extra('m',1)}
    }
    const out={ids,list,rank,synergy,base:0,bonus:0,rawMiss:0};
    for(const key of 'dmkx')out[key]=Math.min(limit(key,rank),list.reduce((sum,q)=>sum+(q.key===key?q.value:0),0));
    return out;
 }
 function hit(z,points,perfect,kind,combo,time,duration,endless){
    z.base+=points;
    let pct=0,bonus=0;
    for(const q of z.list){
      const k=q.key;
      if(k==='a'||k==='p'&&perfect||k==='g'&&!perfect||k==='h'&&perfect&&kind==='hold'||k==='t'&&perfect&&kind!=='hold'||
         k==='s'&&perfect&&kind&&kind!=='hold'&&kind!=='normal'||k==='n'&&perfect&&kind==='golden'||k==='v'&&perfect&&kind==='diamond'||
         k==='b'&&combo>=30||k==='c'&&combo>=100||k==='e'&&(endless?time>=180:time>=duration*.75)||k==='f'&&time<30){
          pct=Math.min(z.rank?8:30,pct+q.value);
          const next=Math.floor(points*pct/100);q.earned+=next-bonus;bonus=next;
      }
    }
    z.bonus+=bonus;return points+bonus;
 }
 function profile(){try{return HR.owner()?HR.read(HR.owner()):R.fresh()}catch{return R.fresh()}}
 const count=()=>game.mode==='rank'?1:3;
 const allowed=id=>powers.has(id)&&!(powers.get(id).key==='d'&&(['classic','multi'].includes(game.mode)||game.mode==='rank'&&!R.ranked[game.rank]));
 const valid=(arr,p)=>[...new Set(arr||[])].filter(id=>p.owned.includes(id)&&allowed(id)).slice(0,count());
 const key=i=>game.mode+i;
 let teams=[],user=null,dialog,side=0,compare='',timer;
 const button=(s,fn,cl='')=>'<button type="button" class="'+cl+'" onclick="Deck.'+fn+'">'+s+'</button>';
 const cmd=(action,id='')=>"act('"+action+"','"+id+"')";
 const name=()=>T('Susunan Resonansi','Resonance Deck','共鳴デッキ');
 const archive=()=>T('Arsip Resonansi','Resonance Archive','共鳴図鑑');
 const matchMastery=p=>game.mode==='multi'?{}:p.mastery;
 const cap=(i=0)=>game.maxMiss>=999999?game.maxMiss:game.maxMiss+(teams[i]?.m||0);
 function start(){
   user=HR.owner();const p=profile();
   teams=[0,1].map(i=>build(valid(p.decks?.[key(i)],p),count()===1,matchMastery(p)));
   game.assisted=teams[0].ids.length>0;
   game.deckCap1=cap();game.deckCap2=cap(1);
   hud();
 }
 function hud(){
   let el=document.getElementById('deck-hud');
   if(!el){el=document.createElement('div');el.id='deck-hud';document.body.append(el)}
   el.textContent=teams.slice(0,game.mode==='multi'?2:1).map((z,i)=>z.ids.length?(game.mode==='multi'?'P'+(i+1)+' ':'')+z.ids.map(id=>{
     const power=z.list.find(q=>q.id===id);
     return 'kx'.includes(power.key)?T(...labels[power.key])+' '+z[power.key]:effectText(power)
   }).join(' · '):'').filter(Boolean).join(' / ');
 }
 function score(i,j,points,kind){
   return teams[i]?hit(teams[i],points,j==='perfect',kind,(game[i?'combo2':'combo']||0)+1,game.elapsedTime||0,game.duration,game.mode==='survival'):points;
 }
 function miss(i,penalty,ghost){
    const z=teams[i];if(!z)return false;
    z.rawMiss+=penalty;
    if(!ghost&&penalty===1&&z.x){z.x--;hud();return true}
    if(z.k){z.k--;hud();return 'combo'}
    return false;
 }
 function summary(z){
   return [z.synergy,...['m','d','x','k'].filter(k=>z[k]).map(k=>T(...labels[k])+' +'+z[k]+(k==='d'?'%':''))].filter(Boolean).join(' · ');
 }
 function panels(){
   const p=profile();
   return '<section id="deck-panels" class="rd">'+[0,1].slice(0,game.mode==='multi'?2:1).map(i=>{
     const ids=valid(p.decks?.[key(i)],p),z=build(ids,count()===1,matchMastery(p));
     return '<div><b>'+(game.mode==='multi'?'P'+(i+1)+' · ':'')+name()+' '+ids.length+'/'+count()+'</b><div class="rd-row">'+
       Array.from({length:count()},(_,j)=>button(ids[j]?HR.art(R.byId[ids[j]])+R.byId[ids[j]].name+'<small>'+effectText(z.list[j])+'</small>':'+', 'edit('+i+')','rd-slot')).join('')+'</div><small>'+summary(z)+'</small></div>'
   }).join('')+'</section>';
 }
 function refresh(){const el=document.querySelector('#deck-panels');if(el)el.outerHTML=panels()}
 function close(){clearInterval(timer);dialog?.remove();dialog=null;refresh()}
 function open(title,html){
   if(!dialog){
     dialog=document.createElement('dialog');dialog.className='rd rd-dialog';document.body.append(dialog);
     dialog.oncancel=e=>{e.preventDefault();close()};dialog.showModal();
   }
   dialog.innerHTML='<header><b>'+title+'</b>'+button('×','close()')+'</header>'+html;
 }
 window.addEventListener('keydown',e=>{if(dialog&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}},true);
 function edit(i=0){
   if(!HR.owner()){showToast(T('Masuk untuk memakai item','Sign in to use items','アイテムの使用にはログインが必要です'));return}
   side=i;user=HR.owner();render();
 }
 const goals=()=>[T('Skor','Score','スコア'),T('Bertahan','Defense','防御'),'Dust',T('Akurasi','Precision','精度'),T('Seimbang','Balanced','バランス')];
 function render(){
   const p=profile(),mastery=matchMastery(p),ids=valid(p.decks?.[key(side)],p),z=build(ids,count()===1,mastery);
   const items=R.items.filter(x=>p.owned.includes(x.id)&&allowed(x.id)).sort((a,b)=>Number(p.favs?.includes(b.id)||0)-Number(p.favs?.includes(a.id)||0)||b.stars-a.stars);
   open(name()+' · '+getModeLabel(game.mode)+' · P'+(side+1),
     '<div class="rd-row">'+ids.map(id=>button('− '+R.byId[id].name,cmd('pick',id),'on')).join('')+button(T('Kosongkan','Clear','解除'),cmd('clear'))+'</div><p>'+summary(z)+'</p>'+
     '<details><summary>'+T('Susun otomatis','Smart Equip','自動編成')+'</summary>'+goals().map((g,i)=>button(g,cmd('auto',i))).join('')+'</details>'+
     '<details><summary>'+T('Susunan tersimpan','Saved Decks','保存デッキ')+'</summary>'+Array.from({length:5},(_,n)=>'<div>'+(n+1)+' · '+escapeGameText(p.presets?.[n]?.name||'—')+button(T('Simpan','Save','保存'),cmd('save',n))+(p.presets?.[n]?button(T('Pakai','Use','使用'),cmd('use',n))+button('×',cmd('delete',n)):'')+'</div>').join('')+'</details>'+
     '<p>'+T('Pilih untuk pasang atau lepas. Hanya item yang cocok ditampilkan.','Tap to add or remove. Compatible items only.','タップで装備・解除。使用可能なもののみ表示。')+'</p><div class="rd-grid">'+items.map(x=>button(HR.art(x)+'★'+x.stars+' '+x.name+'<small>'+family(x.id)+' · '+desc(x.id,z.rank,level({mastery},x.id))+'</small>',cmd('pick',x.id),ids.includes(x.id)?'on':'')).join('')+'</div>'+button(T('Selesai','Done','完了'),'close()','on'));
 }
 async function act(action,id){
   const u=HR.owner();if(!u||u!==user)return close();
   const n=+id,slot=key(side);
   let title;
   if(action==='save'){title=prompt(T('Nama susunan','Deck name','デッキ名'),profile().presets?.[n]?.name||name()+' '+(n+1));if(!title)return}
   try{
    await HR.write(u,p=>{
      p.decks??={};p.presets??={};
      let a=valid(p.decks[slot],p);
      if(action==='pick'){
         if(a.includes(id))a=a.filter(x=>x!==id);
         else if(a.length<count())a.push(id);
         else if(count()===1)a=[id];
         else showToast(T('Lepas satu item dulu','Remove an item first','先に解除してください'));
      }
      if(action==='clear')a=[];
      if(action==='use')a=p.presets[n]?.ids||[];
      if(action==='save')p.presets[n]={name:title.slice(0,28),ids:a};
      if(action==='delete')delete p.presets[n];
      if(action==='auto'){
         const order=['aphtscbgnvef','xkm','d','pthnsv','axdmkpc'][n];
         const list=p.owned.filter(x=>allowed(x)&&order.includes(powers.get(x).key));
         const weight=x=>R.byId[x].stars*4-order.indexOf(powers.get(x).key);
         list.sort((a,b)=>weight(b)-weight(a));
         if(!list.length){showToast(T('Tidak ada item yang cocok','No matching items','該当なし'));return}
         a=n===4?[...new Set([...new Set(list.map(x=>group(powers.get(x).key)))].map(g=>list.find(x=>group(powers.get(x).key)===g)).concat(list))]:list;
      }
      p.decks[slot]=valid(a,p);
    });
    if(dialog&&user===u){const scroll=dialog.scrollTop;render();dialog.scrollTop=scroll}refresh();
   }catch{showToast(T('Gagal menyimpan','Save failed','保存失敗'))}
 }

 const dateKey=(week=false)=>{
    const d=new Date();if(week)d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
    return d.toISOString().slice(0,10);
 };
 function missions(p,win=false,perfect=0,ids=[]){
   let grant=0;
   for(const weekly of [false,true]){
     const field=weekly?'week':'day',date=dateKey(weekly);
     if(!p[field]||p[field].date<date)p[field]={date,wins:0,hits:0,ids:[],paid:[]};
     const q=p[field];if(q.date!==date)continue;
     if(win){q.wins++;q.hits+=perfect;q.ids=[...new Set([...q.ids,...ids])]}
     const ok=weekly?[q.wins>=10,q.hits>=3000]:[true,q.wins>=1,q.hits>=300,q.ids.length>=3];
     if(!weekly)ok.push(ok.every(Boolean));
     ok.forEach((yes,i)=>{if(yes&&!q.paid.includes(i)){q.paid.push(i);grant+=(weekly?[50,50]:[5,10,15,10,10])[i]}});
   }
   p.dust+=grant;return grant;
 }
 function settle(p,r){
    const z=teams[0]||build([]),assisted=z.ids.length>0;
    if(p.rounds.includes(r.id))return {dust:0,extra:0,task:0};
    const base=R.settle(p,{...r,miss:Math.max(z.rawMiss,r.miss),assisted});
    if(!p.rounds.includes(r.id))return {dust:0,extra:0,task:0};
    const extra=Math.floor(base*z.d/100);p.dust+=extra;
    const task=missions(p,true,r.perfect,z.ids);
    p.mastery??={};for(const id of z.ids)p.mastery[id]=(p.mastery[id]||0)+1;
    return {dust:base+extra+task,extra,task};
 }
 function report(reason){
    const multi=game.mode==='multi',rows=teams.slice(0,multi?2:1);
    if(user&&HR.owner()===user){
      const entry={time:Date.now(),mode:game.mode,track:game.mode==='song'?selectedSong:null,diff:game.difficulty||'',score:game.score1,acc:getPlayerAccuracy('p1').toFixed(1),ids:rows[0].ids,seconds:Math.floor(game.elapsedTime),p2:multi?[game.score2,rows[1].ids]:null,win:reason==='finished'};
      HR.write(user,p=>{
        p.matches=[entry,...(p.matches||[])].slice(0,20);
        if(entry.ids.length&&!multi&&entry.score>0){
           p.records??={};
           const recordKey=entry.track==='boss'?'boss':entry.mode;
           const old=p.records[recordKey];
           if(!old||(entry.mode==='survival'?entry.seconds>old.seconds:entry.score>old.score))p.records[recordKey]=entry;
        }
      }).catch(()=>showToast(T('Riwayat gagal disimpan','History save failed','履歴保存失敗')));
    }
    return '<div class="rd">'+rows.map((z,i)=>'<details><summary>P'+(i+1)+' · '+T('Skor dasar','Base score','基本点')+' '+z.base+' + '+z.bonus+'</summary>'+z.list.map(q=>'<p>'+(q.id?R.byId[q.id].name:z.synergy)+' · '+(q.earned?'+'+q.earned:q.id?effectText(q):T(...labels[q.key])+' +'+q.value)+'</p>').join('')+'</details>'+button(name()+' P'+(i+1),'edit('+i+')')).join('')+'</div>';
 }
 function matchLabel(r){
   if(r.mode!=='song')return getModeLabel(r.mode);
   return r.track==='boss'?bossTitle:'Isolation';
 }
 function board(){
    const rows=[];
    for(const u of Object.keys(_getAccounts()))try{
      for(const r of Object.values(HR.read(u).records||{}))rows.push({...r,u});
    }catch{}
    open(T('Rekor dengan item · lokal','Item records · local','装備記録・ローカル'),['rank','survival','classic','song','boss','overclock'].map(m=>'<h3>'+(m==='boss'?bossTitle:matchLabel({mode:m}))+'</h3>'+rows.filter(r=>(r.track==='boss'?'boss':r.mode)===m).sort((a,b)=>m==='survival'?b.seconds-a.seconds:b.score-a.score).slice(0,20).map((r,i)=>'<p>'+(i+1)+' · '+escapeGameText(r.u)+' · '+(m==='survival'?formatClock(r.seconds):r.score)+'</p>').join('')).join(''));
 }
 function tools(){
   return '<div class="rd">'+button(archive(),'hub()')+button(T('Latihan','Practice','練習'),'practice()')+'</div>';
 }
 function hub(){
    user=HR.owner();if(!user)return;
    const p=profile();
    open(archive(),button(T('Ekspor progres','Export progress','進行状況を保存'),'backup()')+button(T('Pulihkan','Restore','復元'),'restore()')+button(T('Rekor item','Item records','装備記録'),'board()')+
    '<h3>'+T('Misi · hadiah otomatis (UTC)','Missions · automatic rewards (UTC)','ミッション・自動受取 (UTC)')+'</h3>'+
    [T('Harian','Daily','デイリー'),T('Mingguan','Weekly','週間')].map((title,i)=>{
       const q=p[i?'week':'day']||{};
       const names=i?[T('10 kemenangan','10 wins','10勝')+' +50','3000 Perfect +50']:[T('Masuk','Login','ログイン')+' +5',T('Menang','Win','勝利')+' +10','300 Perfect +15',T('3 item berbeda','3 unique items','3種類の装備')+' +10',T('Semua','All','全達成')+' +10'];
       return '<h4>'+title+' · Dust</h4><p>'+T('Menang','Wins','勝利')+' '+(q.wins||0)+' · Perfect '+(q.hits||0)+'</p>'+names.map((s,j)=>'<div>'+(q.paid?.includes(j)?'✓ ':'○ ')+s+'</div>').join('');
    }).join('')+'<h3>'+T('20 pertandingan terakhir','Last 20 matches','直近20試合')+'</h3>'+
    (p.matches||[]).map(r=>'<p>'+escapeGameText(new Date(r.time).toLocaleString()+' · '+matchLabel(r)+' '+r.diff+' · '+r.score+' · '+r.acc+'% · '+r.ids.map(id=>R.byId[id].name).join(', ')+(r.p2?' / P2 '+r.p2[0]+' '+r.p2[1].map(id=>R.byId[id].name).join(', '):''))+'</p>').join(''));
 }
 const fields=['rank','stars','immortalPoin','highScore','allTimeBest','bestSurvivalTime','bestRankedScore','completedDiffs'];
 function backup(){
    const u=HR.owner();if(!u||u!==user)return;
    saveAccountData();const a=_getAccounts()[u],link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify({v:1,u,p:profile(),stats:Object.fromEntries(fields.map(k=>[k,a[k]??game[k]]))})],{type:'application/json'}));
    link.download='Rhythm-Legends-progress.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);
 }
 function restore(){
   const input=document.createElement('input'),u=user;input.type='file';input.accept='.json';
   input.onchange=async()=>{
     try{
       const file=input.files[0];if(!file||file.size>1500000)throw Error();
       const raw=await file.text(),{v,u:who,p,stats}=JSON.parse(raw);
       if(v!==1||!u||who!==u||u!==HR.owner()||!R.valid(p)||!p.welcome10||!stats.completedDiffs.every(x=>['NOOB','PRO','HACKER','GOD','DEBUT','ELITE','EXPERT','INSANE','IMPOSSIBLE'].includes(x))||!RANKS.includes(stats.rank)||!Array.isArray(stats.completedDiffs)||
          !fields.slice(1,-1).every(k=>Number.isSafeInteger(stats[k])&&stats[k]>=0)||
          /[<>]|__proto__|constructor|prototype/.test(JSON.stringify({p,stats}))||!checkProfile(p))throw Error();
       if(!confirm(T('Ganti progres akun ini dengan cadangan?','Replace this account’s progress with backup?','バックアップで上書きしますか？')))return;
       const replace=()=>{
         if(HR.owner()!==u)throw Error();
         const accounts=_getAccounts(),old=localStorage.getItem('rl_accounts');
         for(const k of fields)accounts[u][k]=stats[k];
         try{_saveAccounts(accounts);localStorage.setItem('harmonic_'+getMiniGameOwner(u),JSON.stringify(p))}
         catch(err){localStorage.setItem('rl_accounts',old);throw err}
         location.reload();
       };
       if(navigator.locks)await navigator.locks.request('harmonic_'+getMiniGameOwner(u),replace);else replace();
     }catch{showToast(T('Cadangan tidak valid atau akun berbeda','Invalid backup or wrong account','無効なデータまたはアカウント不一致'))}
   };input.click();
 }
 function checkProfile(p){
   if(!Array.isArray(p.matches||[])||!Array.isArray(p.claimed)||!p.claimed.every(x=>typeof x==='string')||
      !Object.values(p.mastery||{}).every(n=>Number.isSafeInteger(n)&&n>=0))return false;
   const ids=a=>Array.isArray(a)&&a.every(x=>typeof x==='string'&&powers.has(x));
   if(!R.valid(p)||!ids(p.owned)||new Set(p.owned).size!==p.owned.length||!ids(p.favs||[])||!ids(p.seen||[])||
       !Object.values(p.decks||{}).every(ids)||!Object.values(p.presets||{}).every(x=>typeof x.name==='string'&&ids(x.ids)))return false;
   for(const q of [p.day,p.week])if(q&&(!ids(q.ids)||!Array.isArray(q.paid)||!Number.isInteger(q.wins)||!Number.isInteger(q.hits)))return false;
   return (p.matches||[]).concat(Object.values(p.records||{})).every(r=>ids(r.ids)&&(!r.p2||ids(r.p2[1]))&&Number.isSafeInteger(r.score));
 }
 function info(id,p){
    const compareId=powers.has(compare)&&compare!==id?compare:null;
    const owned=p.owned.includes(id),lv=owned?level(p,id):1,next=Math.min(maxLevel,lv+1);
    const wins=masteryWins(p,id)%winsPerLevel;
    const solo=T('Solo di luar Ranked','Solo outside Ranked','ランク戦以外のソロ');
    const ranked=T('Ranked / Duel','Ranked / Duel','ランク戦／対戦');
    const status=owned?'Lv. '+lv+(lv===maxLevel?' MAX':' / '+maxLevel):T('Belum dimiliki','Not owned','未所持');
    const progress=owned&&lv<maxLevel?
      '<progress value="'+wins+'" max="'+winsPerLevel+'" aria-label="'+T('Progres level','Level progress','レベル進捗')+'"></progress><p>'+
      T(wins+'/5 kemenangan menuju Lv. '+next,wins+'/5 wins to Lv. '+next,'Lv. '+next+'まで '+wins+'/5勝')+'</p>':
      '<p>'+(owned?T('Level maksimum tercapai','Max level reached','最大レベルに到達'):T('Mulai dari Lv. 1 saat didapat','Starts at Lv. 1 when obtained','入手時はLv. 1'))+'</p>';
    const nextPower=owned&&lv<maxLevel?'<p>'+T('Di Lv. '+next,'At Lv. '+next,'Lv. '+next)+' · '+
      (itemPower(id,false,lv).value===itemPower(id,false,next).value?
        T('Efek tetap sama','Effect stays the same','効果は同じ'):desc(id,false,next))+'</p>':'';
    const dustNote=powers.get(id).key==='d'?'<small>'+T('Hanya ronde yang memberi Dust. Mode Duel tidak memberi Dust.','Only rounds that award Dust. Duel does not award Dust.','Dust報酬のあるラウンドのみ。対戦にDust報酬はありません。')+'</small>':'';
    const row=x=>'<p>'+R.byId[x].name+' · '+family(x)+' · '+desc(x,false,level(p,x))+' · '+getModeLabel('rank')+' '+desc(x,true)+' · Lv.'+level(p,x)+'</p>';
    return '<div class="rd"><div class="rd-mastery"><strong>'+family(id)+' · '+status+'</strong>'+progress+
      '<p>'+solo+' · '+desc(id,false,lv)+'</p>'+nextPower+
      '<p>'+ranked+' · '+T('Efek dasar, dengan batas khusus di Ranked.','Base effects, with Ranked caps in Ranked.','基本効果。ランク戦では専用上限を適用。')+'</p>'+
      '<p>'+getModeLabel('rank')+' · '+desc(id,true)+'</p>'+dustNote+'</div>'+(compareId?row(compareId):'')+
      button((p.favs?.includes(id)?'♥ ':'♡ ')+T('Favorit','Favorite','お気に入り'),"fav('"+id+"')")+
      button(T('Bandingkan','Compare','比較'),"pin('"+id+"')")+'</div>';
 }
 async function fav(id){
    await HR.write(HR.owner(),p=>{p.favs=p.favs?.includes(id)?p.favs.filter(x=>x!==id):[...(p.favs||[]),id]});
    HR.inspect(id);
 }
 function pin(id){compare=id;HR.page('collection');showToast(T('Pilih item kedua','Choose another item','別のアイテムを選択'))}
 function filters(p){
    return '<div class="rd">'+tools()+'<progress value="'+p.owned.length+'" max="60"></progress><p>'+[3,4,5].map(s=>'★'+s+' '+p.owned.filter(id=>R.byId[id].stars===s).length+'/'+R.items.filter(x=>x.stars===s).length).join(' · ')+'</p>'+
      [T('Semua','All','すべて'),T('Dimiliki','Owned','所持'),T('Belum didapat','Missing','未入手'),T('Favorit','Favorites','お気に入り')].map((s,i)=>button(s,'filter('+i+')')).join('')+'</div>';
 }
 function filter(i){document.querySelectorAll('.hr-grid [data-item]').forEach(el=>el.hidden=![true,!el.classList.contains('locked'),el.classList.contains('locked'),el.dataset.fav==='1'][i])}
 function mark(p,id){
    const owned=p.owned.includes(id);
    return (p.favs?.includes(id)?'♥ ':'')+(owned?(!p.seen?.includes(id)?'NEW · ':'')+'Lv.'+level(p,id):'◈ ')+(Object.values(p.decks||{}).some(a=>a.includes(id))?' · '+name():'');
 }

 function practice(){
    const p=profile();
    open(T('Latihan bebas','Practice','練習'),'<select id="rd-trial">'+R.items.map(x=>'<option value="'+x.id+'">'+x.name+' · '+desc(x.id,false,level(p,x.id))+'</option>').join('')+'</select><p>'+T('Ketuk saat cincin bertemu. Tanpa hadiah.','Tap when the rings meet. No rewards.','リングが重なったらタップ。報酬なし。')+'</p>'+button('30 s','trial(30)')+button('60 s','trial(60)'));
 }
 let beat;
 function trial(seconds){
    const z=build([document.getElementById('rd-trial').value],false,profile().mastery),begin=performance.now();

    open(T('Latihan','Practice','練習'),'<p>'+effectText(z.list[0])+'</p><button id="rd-pad" onclick="Deck.tap()">TAP</button><p id="rd-points"></p>');
    let last=0,combo=0,misses=0;
    const kind=({h:'hold',v:'diamond',n:'golden',s:'golden'})[z.list[0].key]||'normal';
    beat=()=>{
      const t=(performance.now()-begin)/1000,b=Math.round(t);
      if(b>last&&Math.abs(b-t)<.22&&t<=seconds){last=b;const perfect=Math.abs(b-t)<.11;hit(z,perfect?({hold:10000,diamond:5000,golden:3000}[kind]||1000):500,perfect,kind,++combo,t,seconds,false)}
    };
    timer=setInterval(()=>{
      const t=(performance.now()-begin)/1000;
      if(Math.floor(t-.23)>last){last++;misses++;if(z.x){z.x--;misses--}else if(z.k)z.k--;else combo=0}
      document.querySelector('#rd-points').textContent=Math.max(0,Math.ceil(seconds-t))+'s · '+combo+'× · '+z.base+' → '+(z.base+z.bonus)+' · Miss '+misses+' · '+summary(z);
      if(t>=seconds){clearInterval(timer);document.querySelector('#rd-pad').disabled=true}
    },80);
 }
 function rules(){
   return '<details class="hr-rule"><summary>'+name()+'</summary><div>'+[
   T('Pilih 0–3 item sebelum main. Ranked 1. Duel berbagi koleksi dengan slot terpisah. Ketuk slot, pilih item, lalu Selesai. Kosmetik terpisah.','Select 0–3 items before play. Ranked allows one. Duel shares a collection with independent slots. Tap a slot, choose items and select Done. Cosmetics are separate.','開始前に0～3個、ランク戦は1個。対戦は同じ所持品から個別に選択。枠→アイテム→完了。外見とは別です。'),
   T('Batas biasa / Ranked per hit +30/8%, Dust +25/10%, miss +10/3, pelindung kombo 3/1, perisai miss biasa 2/1. Miss tetap masuk akurasi. Hadiah lagu mengikuti batas asli.','Normal / Ranked caps per hit +30/8%, Dust +25/10%, miss limit +10/3, combo guards 3/1, normal miss shields 2/1. Accuracy still counts misses. Song rewards use the original limit.','通常／ランク上限は得点+30/8%、Dust+25/10%、ミス上限+10/3、コンボ保護3/1、通常ミス保護2/1。精度と楽曲報酬は補正前。'),
   T('Sinergi 3 item. Serangan +3%, pertahanan +2 miss, Dust +5%, serangan + kombo + presisi memberi Perfect +5%, tiga kategori berbeda lainnya +2% skor dan +1 miss.','Three-item synergy. Power +3%, defense +2 misses, Dust +5%, power + chain + precision grants +5% Perfect, other mixed trios of distinct families +2% score and +1 miss.','3個の相乗効果。攻撃+3%、防御ミス+2、Dust+5%、攻撃・コンボ・精度でPerfect+5%、他の3種類は得点+2%とミス+1。'),
   T('Item naik level setiap 5 kemenangan solo saat dipasang, hingga Lv. 5. Cek progres dan efek berikutnya di detail item. Bonus level hanya berlaku di mode solo di luar Ranked. Latihan tidak menambah progres.','Equipped items level up every 5 solo wins, up to Lv. 5. Check progress and the next effect in item details. Level bonuses apply only in solo modes outside Ranked. Practice adds no progress.','装備したアイテムはソロで5勝ごとにレベルアップし、最大Lv. 5です。詳細で進捗と次の効果を確認できます。レベル補正はランク戦以外のソロで有効です。練習は集計されません。'),
   T('Bonus skor naik 1 poin persentase per level. Bonus Dust naik 1 poin persentase di Lv. 3 dan Lv. 5. Item batas miss mendapat +1 di Lv. 5. Perisai dan pelindung kombo tetap. Semua bonus tunduk pada batas mode.','Score bonuses gain 1 percentage point per level. Dust bonuses gain 1 percentage point at Lv. 3 and Lv. 5. Miss-limit items get +1 at Lv. 5. Shields and combo guards keep their base effect. Mode caps still apply.','得点ボーナスはレベルごとに1ポイント、DustボーナスはLv. 3とLv. 5で各1ポイント増えます。ミス上限アイテムはLv. 5で+1。シールドとコンボ保護の効果は固定です。各モードの上限が適用されます。'),
   T('Arsip Koleksi memuat misi, riwayat, dan cadangan akun lokal. Rekor berbantuan dipisah.','Collection Archive holds missions, match history and local backups. Assisted records are separate.','図鑑でミッション、対戦履歴、ローカルのバックアップを利用できます。装備ありの記録は別集計です。')
   ].map(s=>'<p>'+s+'</p>').join('')+'</div></details>';
 }
 return {powers,build,hit,score,miss,start,report,settle,missions,panels,edit,act,close,archive,filters,filter,mark,info,fav,pin,hub,board,backup,restore,practice,trial,tap(){beat?.()},level,rules,checkProfile};
})();
