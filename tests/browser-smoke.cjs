// Run with a localhost game server on port 8000 and Microsoft Edge installed.
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function run(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rhythm-qa-'));
 const exe=path.join(process.env['ProgramFiles(x86)'],'Microsoft','Edge','Application','msedge.exe');
 const child=spawn(exe,['--headless=new','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+dir,'--no-first-run','--disable-background-networking','about:blank'],{windowsHide:true,stdio:'ignore'});
 let ws;
 try {
 const portFile=path.join(dir,'DevToolsActivePort');
 for(let n=0;n<100&&!fs.existsSync(portFile);n++) await delay(100);
 const port=fs.readFileSync(portFile,'utf8').split(/\r?\n/)[0];
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=fail});
 let seq=0;const pending=new Map(), errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id) {pending.get(m.id)?.(m);pending.delete(m.id)} if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)};
 const send=(method,params={})=>new Promise((ok,fail)=>{const id=++seq;pending.set(id,m=>m.error?fail(Error(m.error.message)):ok(m.result));ws.send(JSON.stringify({id,method,params}))});
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value};
 async function wait(expr,attempts=100){for(let i=0;i<attempts;i++){if(await ev(expr))return;await delay(120)}throw Error('Timeout '+expr+' '+errors.join(' '))}
 const click=sel=>ev('document.querySelector('+JSON.stringify(sel)+').click()');
 const act=action=>click('[onclick="'+action+'"]');
 const field=(id,value)=>ev('document.getElementById('+JSON.stringify(id)+').value='+JSON.stringify(value));
 await send('Runtime.enable'); await send('Network.enable');await send('Network.setBlockedURLs',{urls:['*firebase*']});
 await send('Page.navigate',{url:'http://127.0.0.1:8000/'}); await wait("typeof game === 'object' && !!document.querySelector('.mode-entry')");
 await click('#wp-startbtn');
 await wait("!!document.querySelector('[onclick*=closeLDMWelcomePopup]')");
 await act('closeLDMWelcomePopup()');
 for(const [width,height] of [[320,568],[390,844],[844,390],[1280,720],[1366,768],[1920,1080],[2560,1440]]) {
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});
   const menu=await ev("(()=>{const n=document.getElementById('menu-container');const r=n.getBoundingClientRect();return {width:r.width,left:r.left,right:r.right,scroll:n.scrollWidth,client:n.clientWidth,parent:n.parentElement.clientWidth}})()");
   assert.ok(menu.width<=760.1 && menu.left>=-1 && menu.right<=width+1,'menu cap '+width+' '+JSON.stringify(menu));
   assert.ok(Math.abs(menu.left-(menu.parent-menu.width)/2)<2,'menu centered '+width+' '+JSON.stringify(menu));
   assert.ok(menu.scroll<=menu.client+1,'menu no horizontal scroll '+width+' '+JSON.stringify(menu));
   console.log('Menu layout',width+'x'+height,Math.round(menu.width)+'px');
   if(width===1366 && process.env.RHYTHM_MENU_SHOT) {
     const capture=await send('Page.captureScreenshot',{format:'png'});
     fs.writeFileSync(process.env.RHYTHM_MENU_SHOT,Buffer.from(capture.data,'base64'));
   }
 }
 await send('Emulation.clearDeviceMetricsOverride');
 if(process.env.RHYTHM_MENU_ONLY==='1'){assert.deepEqual(errors,[]);return;}
 for (const [count, lane, index, lang, label] of [[2,'A',0,'id','SIMPAN & KONFIRMASI'],[3,'D',1,'en','SAVE & CONFIRM'],[4,'J',2,'ja','保存して確定']]) {
   await ev(`setLanguage('${lang}')`);
   await act("pickMode('multi')");
   const back = 'button.menu-back-hint';
   assert.equal(await ev("document.querySelector('button.menu-back-hint').ariaLabel"),{id:'KEMBALI',en:'BACK',ja:'戻る'}[lang]);
   await field('p1-name','A & B');
   await act('setPlayerNames()');
   await click(back);
   assert.equal(await ev("document.querySelector('#p1-name').value"),'A & B');
   await click(back);
   assert.ok(await ev("!!document.querySelector('.mode-entry') && !document.querySelector('.menu-back-hint')"));
   await act('Astral.settings()');
   await click('#rl-settings footer button:nth-child(2)');
   await act(`showKeybindSettings(${count})`);
   await act(`captureKeybind(${count},${index})`);
   await ev("window.dispatchEvent(new KeyboardEvent('keydown',{key:'F',bubbles:true}))");
   assert.equal(await ev(`readKeybinds()[${count}][${index}]`),lane);
   assert.equal(await ev(`document.querySelector('[onclick="confirmKeybinds()"]').textContent`),label);
   await act('confirmKeybinds()');
   assert.ok(await ev("!!document.querySelector('.mode-entry')"));
   assert.equal(await ev(`(()=>{game.mode='classic';game.lanes=${count};return getBoundLane('F')})()`),lane);
   assert.equal(await ev(`readKeybinds()[${count}][${index}]`),'F');
   await act('Astral.settings()');
   await click('#rl-settings footer button:nth-child(2)');
   await act(`showKeybindSettings(${count})`);
   await act(`resetKeybinds(${count})`);
   await act('goBack()');
   assert.equal(await ev(`readKeybinds()[${count}][${index}]`),'F');
   await act('Astral.settings()');
   await click('#rl-settings footer button:nth-child(2)');
   await act(`showKeybindSettings(${count})`);
   await act(`resetKeybinds(${count})`);
   await act('confirmKeybinds()');
   assert.equal(await ev(`readKeybinds()[${count}][${index}]`),lane);
 }
 await ev("setLanguage('id')");
 if(process.env.RHYTHM_KEYBINDS_ONLY==='1'){assert.deepEqual(errors,[]);return;}
 await ev('initMainMenu()');
 async function create(name){await click('#account-indicator');await click('#acc-tab-create');for(const [id,value] of [['acc-new-user',name],['acc-new-pass','qa123'],['acc-new-pass2','qa123']])await field(id,value);await click('#acc-create-btn');await wait('!!document.querySelector('+JSON.stringify('[data-username="'+name+'"]')+')');await click('[data-username="'+name+'"] .rl-account-profile');await field('acc-login-pass','qa123');await click('#acc-login-btn');await wait('_getCurrentUser()==='+JSON.stringify(name));await delay(650);await click('#tut-skip');}
 async function escapeOnce(){
   for(const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 }
 await ev("showTutorial()");
 await escapeOnce();
 assert.ok(await ev("!document.querySelector('#tutorial-overlay.active')"));
 await act("pickMode('classic')");
 await ev("document.querySelector('[onclick*=pickDuration]').addEventListener('keydown',e=>e.stopPropagation());document.querySelector('[onclick*=pickDuration]').focus()");
 await escapeOnce();
 assert.ok(await ev("!!document.querySelector('.mode-entry')"));
 if(process.env.RHYTHM_ASTRAL==='1'){
   await ev('applyLDM(false)');
   for(const outcome of ['draw','victory','defeat']){
     await ev("Astral.result('"+outcome+"','')");
     assert.equal(await ev("document.querySelector('#round-reveal[open]').dataset.outcome"),outcome);
     if(outcome==='draw'){
       const start=Date.now();
       await wait("!document.querySelector('#round-reveal[open]')");
       assert.ok(Date.now()-start>=2200&&Date.now()-start<3200);
     }else{
       await wait("document.querySelector('#round-reveal img').naturalWidth>0");
       await click('#round-reveal button');
       await wait("!document.querySelector('#round-reveal')");
     }
   }
   await ev('applyLDM(true)');
   await create('AstralQA');
   await ev("initMainMenu()");
   await ev('openAccountModal()');
   await click('#acc-list .rl-profile-preview');
   assert.equal(await ev("document.querySelectorAll('#astral section').length"),0);
   await click('#astral footer button:last-child');
   await click('#astral section button:nth-child(2)');
   await click('#astral footer button:last-child');
   await wait("document.querySelector('#astral details[open]')");
   assert.equal(await ev("_getAccounts().AstralQA.look[0]"),'vex');
   await click('#astral footer button:first-child');
   await wait("!document.querySelector('#astral')");
   await ev("openAccountModal()");
   assert.ok(await ev("document.querySelector('#acc-list .rl-account-face img').src.endsWith('avatar-vex.webp')"));
   await click('#acc-list .rl-profile-preview');
   assert.equal(await ev("document.querySelectorAll('#astral section').length"),0);
   assert.ok(await ev("document.querySelector('#astral header .rl-rank-icon').src.endsWith('street-performer.svg')"));
   await click('#astral footer button:first-child');
   await wait("!document.querySelector('#astral')");
   await ev("closeAccountModal()");
   await create('AstralVisitor');
   await ev("openAccountModal()");
   await click('[data-username="AstralQA"] .rl-profile-preview');
   assert.equal(await ev("document.querySelector('#astral header b').textContent"),'AstralQA');
   assert.equal(await ev("document.querySelectorAll('#astral section').length"),0);
   await click('#astral footer button');
   await wait("!document.querySelector('#astral')");
   await ev("closeAccountModal();Astral.settings()");
   assert.equal(await ev("!!document.querySelector('.lang-switch,.ldm-switch,#ldm-toggle-btn')"),false);
   const ldmBefore=await ev('_ldmActive');
   await click('#rl-settings input[name=ldm]');
   assert.equal(await ev('_ldmActive'),!ldmBefore);
   await click('#rl-settings input[name=ldm]');
   await click('#rl-settings input[name=sfx]');
   assert.equal(await ev('Astral.sfxMuted()'),true);
   await click('#rl-settings input[name=sfx]');
   await ev("document.querySelector('#rl-settings select').value='ja';document.querySelector('#rl-settings select').onchange()");
   assert.equal(await ev("document.querySelector('#rl-settings h2').textContent"),'設定');
   await click('#rl-settings footer button:last-child');
   await ev("initMainMenu();showHallOfFame()");
   assert.equal(await ev("document.querySelectorAll('.hof-card .rl-rank-icon').length"),8);
   await wait("document.querySelector('.hof-card .rl-eternal-icon').naturalWidth > 0");
   assert.equal(await ev("document.querySelectorAll('[data-rank-reward]').length"),7);
   assert.equal(await ev("document.querySelectorAll('[data-rank-reward] button').length"),0);
   await ev("game.rank='MASTER';saveAccountData();showHallOfFame()");
   assert.equal(await ev("document.querySelectorAll('[data-rank-reward] button').length"),2);
   const dustBeforeRankClaim=await ev("HR.read(HR.owner()).dust");
   await click('[data-rank-reward="ELITE"] button');
   await wait("HR.read(HR.owner()).claimed.includes('rank-promotion:ELITE')");
   assert.equal(await ev("HR.read(HR.owner()).dust"),dustBeforeRankClaim+300);
   await ev("showHallOfFame();game.rank='WARRIOR';saveAccountData()");
   assert.equal(await ev(`!!document.querySelector('[data-rank-reward="ELITE"] button')`),false);
   await ev("Astral.open(HR.owner(),true)");
   assert.equal(await ev("document.querySelectorAll('#astral section img[src*=demi-god]').length"),0);
   await click('#astral footer button:first-child');
   await wait("!document.querySelector('#astral')");
   await ev("game.rank='IMMORTAL';saveAccountData();showHallOfFame()");
   assert.equal(await ev("document.querySelectorAll('.hof-regalia img').length"),4);
   const dustBeforeRegalia=await ev("HR.read(HR.owner()).dust");
   await click('[data-rank-reward="MYTHIC"] button');
   await click('[data-rank-reward="IMMORTAL"] button');
   await wait("HR.read(HR.owner()).claimed.includes('rank-promotion:IMMORTAL')");
   assert.equal(await ev("HR.read(HR.owner()).dust"),dustBeforeRegalia+4500);
   await ev("Astral.open(HR.owner(),true)");
   assert.equal(await ev("document.querySelectorAll('#astral section img[src*=demi-god]').length"),2);
   await click('#astral section button:has(img[src*=avatar-the-eternal-legend])');
   await click('#astral section button:has(img[src*=avatar-frame-the-eternal-legend])');
   await click('#astral footer button:last-child');
   await wait("document.querySelector('#astral header .rl-face img[src*=avatar-frame-the-eternal-legend]')?.naturalWidth===512");
   assert.equal(await ev("_getAccounts()[HR.owner()].look.slice(0,2).join('/')"),'the-eternal-legend/the-eternal-legend');
   await click('#astral footer button:first-child');
   await wait("!document.querySelector('#astral')");
   await ev("game.rank='WARRIOR';saveAccountData()");
   await ev("initMainMenu()");
   await ev("game.mode='classic';game.score1=789;Astral.record();game.score1=12;Astral.record();Astral.open()");
   assert.ok(await ev("document.querySelector('#astral details').textContent.includes('789')"));
   await click('#astral footer button:first-child');
   await wait("!document.querySelector('#astral')");
   for(const lang of ['id','en','ja']){
     await ev("setLanguage('"+lang+"');HR.page('badges',true)");
     assert.equal(await ev("document.querySelectorAll('#hr-view .hr-row').length"),200);
     assert.ok(await ev("!document.querySelector('#hr-view').innerText.includes('undefined')"));
     assert.equal(await ev("document.querySelectorAll('#hr-view .hr-achievement-task').length"),200);
     assert.equal(await ev("document.querySelectorAll('#hr-view .hr-achievement-progress').length"),194);
     await ev("HR.choose('group',2)");
     assert.equal(await ev("document.querySelectorAll('#hr-view .hr-achievement').length"),18);
     assert.ok(await ev("document.querySelector('#hr-view .hr-achievement-grid').textContent.includes(getRankDisplayName(RANKS[3]))"));
     await ev("HR.choose('status',1)");
     assert.ok(await ev("document.querySelector('#hr-view .hr-achievement-grid [role=status]')"));
     await ev("HR.choose('group',-1);HR.choose('status',0)");
   }
   await ev("HR.write(HR.owner(),p=>{p.stats.wins=1})");
   await ev("HR.page('badges',true)");
   assert.equal(await ev("document.querySelector('#hr-view .hr-achievement').dataset.state"),'1');
   await click('#hr-view .hr-achievement[data-state="1"] footer button');
   await wait(`document.querySelector('#hr-view .hr-achievement[data-state="3"]')`);
   assert.ok(await ev("HR.read(HR.owner()).claimed.includes('wins-1')"));
   await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
   await wait("innerWidth===390");
   assert.ok(await ev("Array.from(document.querySelectorAll('.hr-achievement')).every(card=>card.getBoundingClientRect().right<=innerWidth && card.scrollWidth<=card.clientWidth+1)"));
   await send('Emulation.clearDeviceMetricsOverride');
   await ev("game.completedDiffs=['ELITE'];saveAccountData();initMainMenu();showSongSetup()");
   await act('saveOfflineGame(this)');
   await wait("document.querySelector('#offline-status').textContent.includes('オフライン')");
   await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
   assert.equal(await ev("fetch('./RHYTHM%20LEGENDS.HTML').then(r=>r.ok)"),true);
   assert.equal(await ev("fetch('./assets/ranks/the-eternal-legend-card.png').then(r=>r.ok)"),true);
   assert.equal(await ev("fetch('./assets/avatars/avatar-demi-god.png').then(r=>r.ok)"),true);
   assert.equal(await ev("fetch('./music/classic.ogg',{headers:{Range:'bytes=2-4'}}).then(r=>r.status)"),206);
   for(const file of ['Bossfight%20-%20Dr.%20Finkelfracken%27s%20Cure.mp3','Isolation%20-%20Game.opus']){
     assert.equal(await ev("fetch('./"+file+"',{headers:{Range:'bytes=0-31'}}).then(async r=>r.status===206 && (await r.arrayBuffer()).byteLength===32)"),true);
   }
   await ev('prepareSong()');
   await act("chooseSongDifficulty('ELITE')");
   await act("practiceSection()");
   await click('#loop-lab button[type=submit]');
   await wait("document.querySelector('#loop-lab input').disabled");
   await delay(500);
   await click('#loop-lab button[type=button]');
   await wait("!document.querySelector('#loop-lab')");
   await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
   await ev("initMainMenu();pickMode('rank')");
   await act("startRankedMatch()");
   assert.deepEqual(await ev("[game.lanes,game.duration,game.maxMiss,game.difficulty]"),[4,90,45,'DEBUT']);
   assert.deepEqual(errors,[]);
   console.log('Profile, 200 achievements x 3 languages, practice and ranked passed');
   return;
 }
 if(process.env.RHYTHM_DECK_ONLY==='1'){
   await create('DeckQA');
   await ev("HR.write(HR.owner(),p=>{p.owned=Resonance.items.map(x=>x.id).slice(1)})");
   await ev("HR.page('collection',true);HR.inspect('3-0-0')");
   assert.ok(await ev("!document.querySelector('#hr-view [onclick*=equip]')"));
   await ev("Deck.fav('3-0-0')");
   await ev("Deck.pin('3-0-0');HR.inspect('5-0-0')");
   assert.ok(await ev("document.querySelector('#hr-view .rd').innerText.includes('Aqua Beat')"));
   await ev("HR.write(HR.owner(),p=>{p.mastery={'5-0-0':17}})");
   for(const lang of ['id','en','ja']){
     await ev("currentLang='"+lang+"';HR.inspect('5-0-0')");
     assert.ok(await ev("document.querySelector('.rd-mastery').innerText.includes('Lv. 4 / 5') && document.querySelector('.rd-mastery').innerText.includes('+16%')"));
     assert.equal(await ev("document.querySelector('.rd-mastery progress').value"),2);
   }
   await ev("HR.write(HR.owner(),p=>{p.mastery['5-0-0']=45})");
   await ev("currentLang='id';HR.inspect('5-0-0')");
   assert.ok(await ev("document.querySelector('.rd-mastery').innerText.includes('Lv. 5 MAX')"));
   await ev("HR.page('collection');Deck.hub();Deck.close();Deck.practice();Deck.trial(30);Deck.close();initMainMenu()");
   await act("pickMode('classic')");
   for(const a of ['pickDuration(2)','setDuration(30)',"startNow('ELITE')",'setClassicMissLimit(25)'])await act(a);
   await click('.rd-slot');
   for(const lang of ['ja','en','id']){
     await send('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:1,mobile:true});
     assert.ok(await ev("currentLang='"+lang+"';Deck.edit();document.querySelector('.rd-dialog').scrollWidth<=document.querySelector('.rd-dialog').clientWidth+2"));
   }
   await send('Emulation.clearDeviceMetricsOverride');
   await ev("Deck.edit()");
   await ev("Deck.act('auto','0')");
   await ev("Deck.act('clear')");
   for(const id of ['5-0-0','5-2-0','5-3-0'])await ev("Deck.act('pick','"+id+"')");
   await ev("window.prompt=()=> 'QA';Deck.act('save','1')");
   await ev("Deck.act('clear')");await ev("Deck.act('use','1')");
   await escapeOnce();await act('_runPendingConfirm()');
   await wait("game.state==='INGAME' && game.deckCap1===33");
   assert.equal(await ev("recordPlayerHit('p1','perfect',1000);game.score1"),1280);
   await ev("endGame('finished')");
   await wait("HR.read(HR.owner()).matches?.length===1");
   await wait("HR.read(HR.owner()).mastery['5-0-0']===46");
   assert.equal(await ev("HR.read(HR.owner()).mastery['5-2-0']"),1);
   await ev("HR.write(HR.owner(),p=>{p.mastery['5-2-0']=20})");
   await ev("Deck.board();Deck.close();game.mode='multi';game.maxMiss=10;Deck.edit(0)");
   await ev("Deck.act('pick','5-2-0')");await ev("Deck.close();Deck.edit(1)");await ev("Deck.act('pick','5-2-1')");
   assert.deepEqual(await ev("Deck.close();Deck.start();[game.deckCap1,game.deckCap2,Deck.miss(1,1,false),Deck.miss(0,1,false)]"),[17,10,true,false]);
   await ev("game.mode='rank';Deck.edit();Deck.act('use','1')");
   assert.equal(await ev("HR.read(HR.owner()).decks.rank0.length"),1);
   await ev("Deck.close();Deck.hub();window.oldURL=URL.createObjectURL;URL.createObjectURL=b=>{window.blob=b;return '#'};HTMLAnchorElement.prototype.click=()=>{};Deck.backup();URL.createObjectURL=oldURL");
   assert.equal(await ev("blob.text().then(s=>!s.includes('qa123')&&Deck.checkProfile(JSON.parse(s).p))"),true);
   await ev("window.confirm=()=>true;window.createEl=document.createElement.bind(document);document.createElement=t=>{const el=createEl(t);if(t==='input')el.click=()=>{const dt=new DataTransfer();dt.items.add(new File([blob],'backup.json'));el.files=dt.files;el.onchange()};return el};localStorage.setItem('harmonic_'+getMiniGameOwner(),JSON.stringify(Resonance.fresh()));Deck.restore()");
   await delay(2000);
   await wait("typeof HR!=='undefined' && HR.read(HR.owner()).owned.length===99");
   assert.deepEqual(errors,[]);console.log('Deck integration and backup restore passed');return;
 }
 if(process.env.RHYTHM_RESONANCE_ONLY==='1'){
   await ev('showGachaChoices()');
   assert.ok(await ev("!document.querySelector('[onclick*=showGachaGame]')"));
   await ev('closeAccountModal()');
   await create('HarmonyQA');
   await ev("window.qaWallet=()=>JSON.parse(localStorage.getItem('harmonic_'+getMiniGameOwner()))");
   await wait("qaWallet()?.welcome10===true");
   assert.equal(await ev('qaWallet().crystals'),10);
   await ev("Promise.all([HR.welcome(),HR.welcome()])");
   assert.equal(await ev('qaWallet().crystals'),10);
   await ev("localStorage.setItem('harmonic_'+getMiniGameOwner(),JSON.stringify({...Resonance.fresh(),crystals:7,dust:43,five:23,owned:['5-0-0']}));Promise.all([HR.welcome(),HR.welcome()])");
   assert.deepEqual(await ev('[qaWallet().crystals,qaWallet().dust,qaWallet().five,qaWallet().owned]'),[17,48,23,['5-0-0']]);
   console.log('New and legacy account bonus, concurrent claim and retained balances passed');
   await ev(`window.qaKey='harmonic_'+getMiniGameOwner();window.qaRead=()=>JSON.parse(localStorage.getItem(qaKey));
     localStorage.setItem(qaKey,JSON.stringify({...Resonance.fresh(),welcome10:true,day:qaRead().day,dust:1696,four:8,five:78}));
     initMainMenu();showGachaChoices();showRhythmItemGacha()`);
   await ev("HR.page('shop');HR.amount('max')");
   assert.equal(await ev("document.querySelector('#hr-qty').value"),'11');
   await ev("HR.action('swap',11)");
   assert.deepEqual(await ev('[qaRead().dust,qaRead().crystals]'),[46,11]);
   await ev("HR.page('summon');window.qaIntroStart=performance.now();Promise.all([HR.action('pull',10),HR.action('pull',10)])");
   assert.deepEqual(await ev('[qaRead().pulls,qaRead().crystals]'),[10,1]);
   await click('.hr-stage'); // A stray tap must not cut the intro short.
   await wait("document.querySelector('dialog[open] .hr-card')",160);
   assert.ok(await ev("performance.now()-qaIntroStart>=13990"));
   console.log("10x intro (ms)",await ev('performance.now()-qaIntroStart'));
   await escapeOnce();
   assert.equal(await ev("document.querySelectorAll('#hr-view .hr-item').length"),10);
   await ev("window.qaLdm=_ldmActive;_ldmActive=false;qaIntroStart=performance.now();HR.action('pull',1)");
   await wait("document.querySelector('dialog[open] .hr-card')",160);
   assert.ok(await ev("performance.now()-qaIntroStart>=13990"));
   console.log("1x intro (ms)",await ev('performance.now()-qaIntroStart'));
   await ev("_ldmActive=qaLdm");
   await wait("!document.querySelector('dialog[open]')");
   assert.equal(await ev('qaRead().pulls'),11);
   await ev("HR.page('badges');HR.action('claim','all')");
   const dust=await ev('qaRead().dust');
   await ev("HR.action('claim','all')");
   assert.equal(await ev('qaRead().dust'),dust);
   assert.ok(await ev('qaRead().claimed.length>0'));
   await ev("HR.page('collection');HR.inspect(qaRead().owned[0]);HR.action('equip',qaRead().owned[0])");
   assert.equal(await ev('Object.values(qaRead().equipped)[0]===qaRead().owned[0]'),true);
   await ev("HR.inspect('5-0-0')");
   assert.ok(await ev("document.querySelector('.hr-info').textContent.includes('300 Resonance Dust')"));
   await escapeOnce();
   assert.equal(await ev("document.querySelectorAll('.hr-grid .hr-item').length"),100);
   for(const lang of ['id','en','ja']){
     await ev('setLanguage('+JSON.stringify(lang)+')');
     for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
       await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});
       for(const view of ['summon','shop','collection','badges','odds','history']){
         const result=await ev(`(()=>{HR.page('${view}');const m=document.getElementById('menu-container');return [m.scrollWidth-m.clientWidth,document.querySelector('.hr')?.innerText.includes('undefined')]})()`);
         assert.ok(result[0]<3&&!result[1],JSON.stringify({lang,width,view,result}));
       }
     }
   }
   await send('Emulation.clearDeviceMetricsOverride');
   await ev("setLanguage('en');game.completedDiffs=['ELITE'];saveAccountData();initMainMenu()");
   await act("pickMode('survival')");await act("startSurvival(2)");await act('_runPendingConfirm()');
   await wait("game.state==='INGAME'&&game.clockStart");
   await ev("recordPlayerHit('p1','perfect',1000);game.clockStart-=180000");
   await wait("game.isPaused&&document.querySelector('[onclick*=secure]')");
   await act('HR.secure()');
   await wait("game.state==='ENDSCREEN'&&document.querySelector('#hr-earned').textContent.includes('65')");
   assert.equal(await ev('qaRead().dust'),dust+55+10);
   assert.deepEqual(errors,[]);
   console.log('Harmonic Resonance shop, pulls, animation, skip, achievement, equip, checkpoint, layouts and languages passed');
   return;
 }
 if(process.env.RHYTHM_LAYOUT_ONLY!=='1') {
 const gatedModes=['showSongSetup()',"pickMode('rank')","pickMode('survival')"];
 async function expectLocked(action){
   await act(action);
   assert.ok(await ev("document.querySelector('#menu-container').innerText.includes('ELITE')"));
   await act('goBack()');
 }
 for(const action of gatedModes)await expectLocked(action);
 await create('SongQA');
 for(const action of gatedModes)await expectLocked(action);
 await act("pickMode('classic')");
 for(const action of ['pickDuration(2)','setDuration(30)',"startNow('ELITE')",'setClassicMissLimit(25)','_runPendingConfirm()'])await act(action);
 await wait("game.state==='INGAME' && document.querySelector('.note')");
 await ev('game.miss1=game.maxMiss;checkGameOver()');
 await wait("game.state==='ENDSCREEN'");
 assert.ok(await ev("_getAccounts().SongQA.playedClassicElite && !game.completedDiffs.includes('ELITE')"));
 await ev('initMainMenu()');
 for(const action of gatedModes){await act(action);assert.ok(await ev("!document.querySelector('#menu-container').innerText.includes('SYARAT BUKA MODE')"));await act('goBack()');}
 console.log('One Classic ELITE round unlocks all three modes even on a loss');
 await act('showSongSetup()');
 await act("prepareSong('boss')");
 await wait("selectedSong==='boss' && !songPreparing");
 assert.ok(await ev("Math.abs(songBuffer.duration-127.408)<.05"));
 for(const level of ['ELITE','INSANE']){
   await act("chooseSongDifficulty('"+level+"')");
   await act('chooseSongMissLimit(40)');
   await wait("game.state==='INGAME' && songSource && document.querySelector('.note')");
   assert.deepEqual(await ev("[songChart.length,songChart.every(n=>(n.endTime??n.time)<125.8)]"),[level==='ELITE'?450:637,true]);
   await ev('exitToMenu();showSongSetup()');
   if(level==='ELITE')await ev("prepareSong('boss')");
 }
 console.log('Bossfight passed');
 await act('prepareSong()');
 await wait("!!document.querySelector('[onclick*=chooseSongDifficulty]')");
 assert.ok(await ev("document.getElementById('menu-container').textContent.includes('850') && document.getElementById('menu-container').textContent.includes('1150')"));
 await act("chooseSongDifficulty('INSANE')");
 await wait("!!document.querySelector('[onclick*=chooseSongMissLimit]')");
 assert.deepEqual(await ev(`Array.from(document.querySelectorAll('[onclick*=chooseSongMissLimit]'), b=>b.textContent.trim())`),['25 MISS','40 MISS','70 MISS','130 MISS']);
 assert.equal(await ev("document.querySelector('#song-trim')===null && !document.getElementById('menu-container').textContent.includes('DEBUT')"),true);
 assert.ok(await ev('songChart.length === 1150 && songBuffer.duration > 190'));
 assert.ok(await ev("songChart.filter(n=>n.pattern==='tap').length>songChart.filter(n=>n.pattern==='chord').length/2"));
 assert.ok(await ev("songChart.some(n=>n.pattern==='chord') && songChart.filter(n=>n.pattern==='hold').length===100 && songChart.every(n=>n.color && n.pattern)"));
 await act('chooseSongMissLimit(25)'); await wait("game.state==='INGAME' && songSource && document.querySelector('.note')");
 assert.equal(await ev('new Set(songChart.map(n=>n.color)).size'),4);
 const firstLanes=await ev('songChart.map(n=>n.key).join(\"\")');
 const firstTimes=await ev('songChart.map(n=>n.time).join(\"\")');
 console.log('Isolation notes',await ev('songChart.length'));
 const hit = await ev(`new Promise(resolve=>{
   const first=songActive[0];
   function check(){
     if(songTime()<first.time){requestAnimationFrame(check);return}
     const center=n=>{const r=n.getBoundingClientRect();return r.y+r.height/2};
     const px=center(first.node)-center(document.querySelector('.target-line'));
     for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{key:first.key}));
     resolve([px,game.stats1.perfect,game.stats1.ghost]);
   } check();
 })`);
 console.log('Alignment px, perfect, ghost',hit);
 assert.ok(Math.abs(hit[0])<18 && hit[1]===1 && !hit[2]);
 assert.equal(await ev("document.body.classList.contains('song-playing') && document.getElementById('song-now-playing').textContent.includes('ISOLATION')"),true);
 await ev('songAudio.suspend()');
 await wait("game.isPaused && !songSource && !!document.getElementById('song-audio-status')");
 const interruptedOffset=await ev('songTime()');
 await delay(100);assert.equal(await ev('songTime()'),interruptedOffset);
 await act('togglePause()');
 await wait("!game.isPaused && songAudio.state==='running' && !!songSource");
 console.log('Audio interruption pauses safely and user resume restores playback');
 await ev(`(()=>{togglePause();window.qaSongResume=songAudio.resume;
   songAudio.resume=()=>Promise.reject(new Error('QA resume rejection'));
   togglePause();
 })()`);
 await wait("game.isPaused && !songSource && !!document.getElementById('song-audio-status')");
 await ev('songAudio.resume=window.qaSongResume; delete window.qaSongResume');
 await act('togglePause()');await wait("!game.isPaused && !!songSource");
 console.log('Rejected audio resume restores pause and allows retry');
 await ev('togglePause()'); const pausedSongTime = await ev('songTime()'); await delay(250);
 assert.equal(await ev('songTime()'), pausedSongTime);
 await ev(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);
 assert.equal(await ev("document.querySelector('.resume-countdown-number').textContent"),'3');
 assert.ok(await ev("getComputedStyle(document.getElementById('ui-layer')).display==='none' && getComputedStyle(document.getElementById('game-screen')).display!=='none' && getComputedStyle(document.querySelector('.target-line')).display!=='none'"));
 assert.ok(await ev(`(()=>{const a=document.querySelector('#resume-countdown').getBoundingClientRect(),b=document.querySelector('.target-line').getBoundingClientRect();return a.bottom<b.top || a.top>b.bottom})()`));
 await wait("document.querySelector('.resume-countdown-number')?.textContent==='2'");
 assert.equal(await ev('songTime()'),pausedSongTime);
 await click('#resume-countdown button');
 assert.ok(await ev("game.isPaused && !document.querySelector('#resume-countdown') && !songSource"));
 await act('togglePause()');
 await wait("document.querySelector('.resume-countdown-number')?.textContent==='1'");
 assert.equal(await ev('songTime()'),pausedSongTime);
 await wait('!game.isPaused && !!songSource && songTime()>='+pausedSongTime);
 await ev('resetIngame()'); await wait('songSource && songTime()<1');
 assert.equal(await ev('game.maxMiss'),25);
 assert.notEqual(await ev('songChart.map(n=>n.key).join(\"\")'),firstLanes);
 assert.equal(await ev('songChart.map(n=>n.time).join(\"\")'),firstTimes);
 await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 // Wait for mobile viewport compositing before dispatching touch coordinates.
 await wait("innerWidth===390 && innerHeight===844");
 await ev("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))");
 const beforeTouch=await ev('game.stats1.perfect');
 try {
   await ev(`(()=>{
     const chord=songChart.find(n=>n.pattern==='chord');
     for(const n of songActive)n.node.remove();songActive=[];
     songIndex=songChart.indexOf(chord);
     const target=chord.time+songLead+songDelay;
     // Keep input transport and runner scheduling out of the judgement window.
     window.qaRestoreSongTime=songTime;
     songTime=()=>target;
   })()`);
   await wait("songActive.filter(n=>n.pattern==='chord' && n.node.isConnected && Math.abs(n.time-songTime())<0.001).length===2");
   const chordPoints=await ev(`songActive.filter(n=>n.node.isConnected && Math.abs(n.time-songTime())<0.001).map((n,i)=>{
     const r=n.node.parentElement.getBoundingClientRect();
     return {id:i+1,x:r.x+r.width/2,y:r.y+r.height/2};
   })`);
   assert.equal(chordPoints.length,2);
   console.log('Touch lanes',await ev('('+JSON.stringify(chordPoints)+').map(p=>document.elementFromPoint(p.x,p.y)?.closest(".lane")?.id)'));
   await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:chordPoints});
   await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 } finally {
   await ev("if(window.qaRestoreSongTime){songTime=window.qaRestoreSongTime;delete window.qaRestoreSongTime}");
 }
 await wait('game.stats1.perfect==='+ (beforeTouch+2));
 assert.equal(await ev('game.stats1.perfect')-beforeTouch,2);
 await send('Emulation.setTouchEmulationEnabled',{enabled:false});
 await send('Emulation.clearDeviceMetricsOverride');
 await ev('songIndex=songChart.length; songOffset=songLead+songBuffer.duration;'); await wait("game.state==='ENDSCREEN'");
 await ev('playAgain()'); await wait("game.state==='INGAME' && songSource");
 assert.equal(await ev('game.maxMiss'),25);
 await ev('exitToMenu()'); assert.equal(await ev('songSource'), null);
 for(const limit of [25,40,70,130]) {
   const japanese=limit===130;
   if(japanese) await ev("setLanguage('ja')");
   await ev('showSongSetup()');
   if(japanese) assert.equal(await ev("document.querySelector('#menu-container h1').textContent"),'♫ 楽曲モード');
   await ev('prepareSong()');
   await act("chooseSongDifficulty('ELITE')");
   if(japanese) assert.deepEqual(await ev(`Array.from(document.querySelectorAll('[onclick*=chooseSongMissLimit]'), b=>b.textContent.trim())`),['25ミス','40ミス','70ミス','130ミス']);
   await act('chooseSongMissLimit('+limit+')');
   await wait("game.state==='INGAME' && songSource");
   assert.equal(await ev('game.maxMiss'),limit);
   assert.equal(await ev('calculateMaxMiss()'),limit);
   assert.equal(await ev('songChart.length'),850);
   if(japanese) {
     await wait("document.getElementById('song-now-playing')?.textContent.includes('ミス')");
     assert.match(await ev("document.getElementById('p1-miss-txt').textContent"),/ミス.*\/130/);
     await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
     await click('#x-btn');
     assert.equal(await ev("document.querySelector('#menu-container .btn-blue').textContent"),'再開');
     await act('togglePause()');
     assert.equal(await ev("document.querySelector('.resume-countdown-number').getAttribute('aria-label')"),'準備');
     assert.ok(await ev(`(()=>{const r=document.getElementById('resume-countdown').getBoundingClientRect();return r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight})()`));
     assert.ok(await ev(`(()=>{const a=document.getElementById('resume-countdown').getBoundingClientRect(),b=document.querySelector('.target-line').getBoundingClientRect();return a.bottom<b.top || a.top>b.bottom})()`));
     await wait('!game.isPaused && !!songSource');
     await send('Emulation.clearDeviceMetricsOverride');
   }
   await ev('game.miss1='+limit+'-1;checkGameOver()');
   assert.equal(await ev('game.state'),'INGAME');
   if(limit===25) await ev('songOffset=songChart[0].time+songLead+songDelay+0.15');
   else await ev('game.miss1='+limit+'-1;applyGhostHitPenalty(\"A\")');
   await wait("game.state==='ENDSCREEN'");
   assert.equal(await ev('songSource'),null);
   await ev('playAgain()');await wait("game.state==='INGAME' && songSource");
   assert.equal(await ev('game.maxMiss'),limit);
   assert.equal(await ev('songChart.length'),850);
   await ev('exitToMenu()');
 }
 assert.equal(await ev("!!document.getElementById('song-now-playing') || document.body.classList.contains('song-playing')"),false);
 console.log('Song decode, chart, playback, pause, resume, restart and exit passed');
 }
 for(const lang of ['id','en','ja']) {
   await ev('setLanguage('+JSON.stringify(lang)+');showRules()');
   assert.equal(await ev("document.querySelectorAll('.rules-grid > .rules-card').length"),5);
   assert.deepEqual(await ev("Array.from(document.querySelectorAll('.rules-grid h3'), n=>n.textContent)"),{id:['Cara main & skor','Mode & rank','Musik','Mini game','Catatan lainnya'],en:['How to play & score','Modes & ranks','Music','Mini games','Other notes'],ja:['操作とスコア','モードとランク','音楽','ミニゲーム','その他']}[lang]);
   assert.ok(await ev("['140','25','40','70','130'].every(n=>document.getElementById('song-rules').innerText.includes(n))"));
   assert.ok(await ev("document.getElementById('song-rules').innerText.includes('3') && !document.getElementById('song-rules').innerText.includes('two keys together')"));
   assert.ok(await ev("document.getElementById('menu-container').innerText.includes('ESC')"));
   const musicRule=await ev("document.getElementById('menu-container').innerText");
   assert.ok(musicRule.includes({id:'MUSIK MODE ARKADE',en:'ARCADE MODE MUSIC',ja:'アーケードモードのBGM'}[lang]));
   assert.ok(musicRule.includes({id:'muncul acak',en:'appear randomly',ja:'ランダム'}[lang]));
   assert.ok(musicRule.includes({id:'SIMULASI GACHA',en:'GACHA GAMES',ja:'ガチャゲーム'}[lang]));
   assert.ok(musicRule.includes({id:'MODE KLIK CEPAT',en:'SPAM MODE',ja:'スパムモード'}[lang]));
   await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
   assert.ok(await ev("document.querySelector('.rules-grid').scrollWidth<=document.querySelector('.rules-grid').clientWidth+1"));
   await send('Emulation.clearDeviceMetricsOverride');
 }
 for(const [width,height] of [[320,568],[390,844],[768,1024],[844,390],[1366,768]]) {
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});
   for(const mode of ['classic','rank','survival','overclock','song','multi']) {
     await ev("game.mode="+JSON.stringify(mode)+";game.lanes=4;setupLanes();document.getElementById('game-screen').style.display='flex';document.getElementById('hud').style.display='flex'");
     const fit=await ev("Array.from(document.querySelectorAll('.lane')).every(n=>{const r=n.getBoundingClientRect();return r.width>=44 && r.left>=-1 && r.right<=innerWidth+1}) && Array.from(document.querySelector('#hud').children).filter(n=>getComputedStyle(n).display!=='none').every(n=>{const r=n.getBoundingClientRect();return r.left>=-1 && r.right<=innerWidth+1})");
     if(!fit)console.log(await ev("Array.from(document.querySelectorAll('.lane,#hud > *')).map(n=>({id:n.id,cls:n.className,x:n.getBoundingClientRect().x,width:n.getBoundingClientRect().width,display:getComputedStyle(n).display}))"));
     assert.ok(fit,mode+' lanes/HUD fit '+width+'x'+height);
   }
 }
 await send('Emulation.clearDeviceMetricsOverride');await ev("setLanguage('id');initMainMenu()");
 assert.ok(await ev("document.getElementById('menu-container').innerText.includes('SIMULASI GACHA') && document.getElementById('menu-container').innerText.includes('MODE KLIK CEPAT')"));
 console.log('Song rules in three languages and lanes/HUD across five screen sizes passed');
 if(process.env.RHYTHM_SONG_ONLY==='1') { assert.deepEqual(errors,[]); return; }
 await act('showTutorial()'); await click('#tut-skip');await act('showLeaderboard()');await click('#lb-tab-survival'); await ev('goBack()');
 for(const lang of ['en','ja','id']){await ev('setLanguage('+JSON.stringify(lang)+')');await wait("!!document.querySelector('.mode-entry')");}
 for(const theme of ['cyberpunk','fantasy','nebula']){await ev('applyTheme('+JSON.stringify(theme)+')');await ev('toggleLDM()');await wait("!_ldmActive && document.querySelector('.nebula-cloud')");await wait("!document.querySelector('#ldm-disable-loading-overlay')");await ev('toggleLDM()');assert.equal(await ev("_ldmActive && !document.querySelector('.nebula-cloud')"),true);}
 console.log('Tutorial, both boards, languages and LDM transitions across three themes passed');
 for(const name of ['hit','songHit','miss','click','finish']){
   const peak=await ev("(async()=>{const live=soundContext;const ctx=new OfflineAudioContext(1,22050,44100);try{soundContext=ctx;playSFX("+JSON.stringify(name)+");const rendered=await ctx.startRendering();return rendered.getChannelData(0).reduce((p,v)=>Math.max(p,Math.abs(v)),0)}finally{soundContext=live}})()");
   assert.ok(peak>0.001&&peak<0.2,name+' audio peak '+peak);
 }
 console.log('Five sound effects rendered to non-silent audio buffers');
 await send('Page.reload',{ignoreCache:true});await wait("typeof game==='object' && !!document.querySelector('.mode-entry')");
 assert.equal(await ev("_ldmActive && localStorage.getItem('rl_ldm')==='1'"),true);
 await click('#wp-startbtn');await ev('document.querySelector("[onclick=\\"closeLDMWelcomePopup()\\"]")?.click()');
 await create('AlphaQA');await create('BetaQA');assert.equal(await ev("JSON.parse(localStorage.getItem('harmonic_'+getMiniGameOwner())).crystals"),10);await click('#account-indicator');await click('[data-username="BetaQA"] .rl-account-profile');await click('#acc-edit-btn');await field('acc-edit-new-user','BetaRenamed');await field('acc-edit-user-pass','qa123');await click('#acc-edit-user-btn');await wait("_getCurrentUser()==='BetaRenamed'");await click('#acc-delete-btn');await field('acc-delete-pass','qa123');await click('#acc-delete-confirm-btn');assert.equal(await ev("_getCurrentUser()===null && !!_getAccounts().AlphaQA && !_getAccounts().BetaRenamed"),true);
 await click('#account-indicator');await click('[data-username="AlphaQA"] .rl-account-profile');await field('acc-login-pass','qa123');await click('#acc-login-btn');await click('#account-indicator');await click('[data-username="AlphaQA"] .rl-account-profile');await click('#acc-logout-btn');assert.equal(await ev('_getCurrentUser()'),null);
 console.log('Account creation, switch, rename, delete and logout passed in temporary Edge profile');
 await act('showSpamMode()');await ev("document.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))");
 const guestScore=await ev("localStorage.getItem('spam_guest_score')");
 await ev("setLanguage('id'); document.dispatchEvent(new KeyboardEvent('keydown',{code:'Enter'}))");
 assert.equal(await ev("localStorage.getItem('spam_guest_score')"),guestScore);
 assert.equal(await ev('spamActive'),false);
 await click('#account-indicator');await click('[data-username="AlphaQA"] .rl-account-profile');await field('acc-login-pass','qa123');await click('#acc-login-btn');
 // Seed prerequisites only in the isolated QA profile. Exercise each mode through its menu.
 await ev("game.completedDiffs=['DEBUT','ELITE','EXPERT'];saveAccountData();initMainMenu()");
 await act('showGachaChoices()'); await act('showRhythmItemGacha()'); await act('goBack()'); await act('showGachaGame()');
 assert.ok(await ev("!!document.querySelector('#gachaLogs')"));
 await ev('goBack()'); await act('showRhythmCollection()');
 assert.equal(await ev("document.querySelectorAll('[data-revealed]').length"),3);
 await ev("spinRhythmItem(document.querySelector('[data-revealed]'))");
 assert.equal(await ev("document.querySelector('[data-revealed]').textContent"),'Selesai');
 await ev('goBack()'); assert.ok(await ev("!!document.querySelector('[onclick=\"showGachaGame()\"]')"));
 await ev('goBack()');
 for(const [mode,actions] of Object.entries({classic:['pickDuration(2)','setDuration(30)',"startNow('DEBUT')",'setClassicMissLimit(25)'],multi:['setPlayerNames()', "pickDuration(2, 'DEBUT')",'setDuration(30)','setMaxMiss(20)'],rank:['startRankedMatch()'],survival:['startSurvival(2)'],overclock:['startOverclock(300)']})){
 if(mode==='classic'){await ev('toggleLDM()');await wait("!_ldmActive && !document.querySelector('#ldm-disable-loading-overlay')");}
 if(mode==='multi'){await ev('toggleLDM()');await wait('_ldmActive');}
 await act("pickMode('"+mode+"')");for(const a of actions)await act(a);await act('_runPendingConfirm()');await wait("game.state==='INGAME' && document.querySelector('.note')");await escapeOnce();assert.equal(await ev('game.isPaused'),true);await act('togglePause()');
 assert.ok(await ev("arcadeMusic?.src.endsWith('/music/"+mode+".ogg') && arcadeMusic.paused"));
 await wait('!game.isPaused');
 await wait('arcadeMusic && !arcadeMusic.paused && arcadeMusic.readyState>=2');
 if(mode==='classic'){
   assert.ok(await ev(`(()=>{
     const note=document.querySelector('.lane .note');
     if(!note)return false;
     const key=note.parentElement.id.slice(2), before=game.score1;
     note.dataset.hold='1'; note.laneTop=innerHeight-120;
     window.dispatchEvent(new KeyboardEvent('keydown',{key}));
     const started=note.dataset.holding==='1';
     window.dispatchEvent(new KeyboardEvent('keyup',{key}));
     return started && game.score1===before+500;
   })()`));
   await ev('resetIngame()');await wait("!!document.querySelector('.note')");
   const until=Date.now()+40000;
   while(Date.now()<until && await ev("game.state==='INGAME'")){
     const key=await ev("Array.from(document.querySelectorAll('.lane .note')).find(n=>Math.abs(n.laneTop-(innerHeight-120))<45)?.parentElement.id.slice(2)");
     if(key){
       await send('Input.dispatchKeyEvent',{type:'keyDown',key:key.toLowerCase(),code:'Key'+key});
       await send('Input.dispatchKeyEvent',{type:'keyUp',key:key.toLowerCase(),code:'Key'+key});
     }
     await delay(35);
   }
   assert.ok(await ev("game.score1>0 && game.timeLeft===0 && game.state==='ENDSCREEN'"));
 }else if(mode==='survival'||mode==='multi'){
   if(mode==='multi') {
     await wait("!!document.querySelector('#p1-lanes .note')");
     assert.ok(await ev(`(()=>{
     const note=document.querySelector('#p1-lanes .note');
     if(!note)return false;
     const lane=note.parentElement.id.slice(2), key=keybindLabel(lane), before=game.score1;
     if(getBoundLane(key)!==lane)return false;
     note.dataset.hold=''; note.laneTop=innerHeight-120;
     window.dispatchEvent(new KeyboardEvent('keydown',{key}));
     window.dispatchEvent(new KeyboardEvent('keyup',{key}));
     return game.score1>before && !note.isConnected;
     })()`));
   }
   await ev("for(let i=0;i<150 && game.state==='INGAME';i++) applyGhostHitPenalty('A')");
 }
 else await ev("game.clockStart -= game.duration * 1000");
 await wait("game.state==='ENDSCREEN'");assert.ok(await ev("document.querySelector('#menu-container').innerText.includes('Max combo')"));
 assert.ok(await ev("game.notesShown>0 && document.getElementById('round-notes').textContent.includes(game.notesShown)") );
 assert.equal(await ev('arcadeMusic'),null);
 if(mode==='classic'){
   await act('playAgain()');await wait("game.state==='INGAME'");await ev('exitToMenu()');
   assert.ok(await ev(`(()=>{
     const theme=document.getElementById('theme-menu-bg'),ambient=document.getElementById('menu-ambient-extras');
     const firstTheme=theme.firstElementChild,firstAmbient=ambient.firstElementChild;
     initMainMenu();
     return firstTheme && firstAmbient && firstTheme===theme.firstElementChild &&
       firstAmbient===ambient.firstElementChild && getComputedStyle(document.querySelector('.scanlines')).display==='none';
   })()`));
 }else await ev('initMainMenu()');
 console.log(mode+' gameplay, pause and result passed');
 }
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await ev("initMainMenu()");assert.ok(await ev("document.querySelector('#menu-container').getBoundingClientRect().width<=innerWidth"));assert.deepEqual(errors,[]);console.log('390px menu and runtime error check passed');
 } finally {
   if(ws?.readyState===WebSocket.OPEN) ws.send(JSON.stringify({id:99999,method:'Browser.close'}));
   if(ws) ws.close();
   for(let i=0;i<30&&child.exitCode===null;i++)await delay(100);
   if(child.exitCode===null) child.kill();
   if(path.dirname(dir)===os.tmpdir() && path.basename(dir).startsWith('rhythm-qa-'))
     fs.rmSync(dir,{recursive:true,force:true,maxRetries:6,retryDelay:200});
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
