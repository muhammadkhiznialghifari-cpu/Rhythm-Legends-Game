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
 async function wait(expr){for(let i=0;i<100;i++){if(await ev(expr))return;await delay(120)}throw Error('Timeout '+expr+' '+errors.join(' '))}
 const click=sel=>ev('document.querySelector('+JSON.stringify(sel)+').click()');
 const act=action=>click('[onclick="'+action+'"]');
 const field=(id,value)=>ev('document.getElementById('+JSON.stringify(id)+').value='+JSON.stringify(value));
 await send('Runtime.enable'); await send('Network.enable');await send('Network.setBlockedURLs',{urls:['*firebase*']});
 await send('Page.navigate',{url:'http://127.0.0.1:8000/'}); await wait("typeof game === 'object' && !!document.querySelector('.mode-entry')");
 await click('#wp-startbtn');await ev('document.querySelector("[onclick=\\"closeLDMWelcomePopup()\\"]")?.click()');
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
   await act('showKeybindSettings()');
   await act(`showKeybindSettings(${count})`);
   await act(`captureKeybind(${count},${index})`);
   await ev("window.dispatchEvent(new KeyboardEvent('keydown',{key:'F',bubbles:true}))");
   assert.equal(await ev(`readKeybinds()[${count}][${index}]`),lane);
   assert.equal(await ev(`document.querySelector('[onclick="confirmKeybinds()"]').textContent`),label);
   await act('confirmKeybinds()');
   assert.ok(await ev("!!document.querySelector('.mode-entry')"));
   assert.equal(await ev(`(()=>{game.mode='classic';game.lanes=${count};return getBoundLane('F')})()`),lane);
   assert.equal(await ev(`readKeybinds()[${count}][${index}]`),'F');
   await act('showKeybindSettings()');
   await act(`showKeybindSettings(${count})`);
   await act(`resetKeybinds(${count})`);
   await act('goBack()');
   assert.equal(await ev(`readKeybinds()[${count}][${index}]`),'F');
   await act('showKeybindSettings()');
   await act(`showKeybindSettings(${count})`);
   await act(`resetKeybinds(${count})`);
   await act('confirmKeybinds()');
   assert.equal(await ev(`readKeybinds()[${count}][${index}]`),lane);
 }
 await ev("setLanguage('id')");
 if(process.env.RHYTHM_KEYBINDS_ONLY==='1'){assert.deepEqual(errors,[]);return;}
 await ev('initMainMenu()');
 async function create(name){await click('#account-indicator');await click('#acc-tab-create');for(const [id,value] of [['acc-new-user',name],['acc-new-pass','qa123'],['acc-new-pass2','qa123']])await field(id,value);await click('#acc-create-btn');await wait('!!document.querySelector('+JSON.stringify('[data-username="'+name+'"]')+')');await click('[data-username="'+name+'"]');await field('acc-login-pass','qa123');await click('#acc-login-btn');await wait('_getCurrentUser()==='+JSON.stringify(name));await delay(650);await click('#tut-skip');}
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
 await act('showSongSetup()'); await act('prepareSong()');
 await wait("!!document.querySelector('[onclick*=chooseSongMissLimit]')");
 assert.deepEqual(await ev(`Array.from(document.querySelectorAll('[onclick*=chooseSongMissLimit]'), b=>b.textContent.trim())`),['25 MISS','40 MISS','65 MISS','∞ TANPA BATAS']);
 assert.equal(await ev("document.querySelector('#song-trim')===null && !document.getElementById('menu-container').textContent.includes('DEBUT')"),true);
 assert.ok(await ev('songChart.length === 700 && songBuffer.duration > 190'));
 assert.ok(await ev("songChart.filter(n=>n.pattern==='tap').length>songChart.filter(n=>n.pattern==='chord').length/2"));
 assert.ok(await ev("songChart.some(n=>n.pattern==='chord') && songChart.filter(n=>n.pattern==='hold').length===14 && songChart.every(n=>n.color && n.pattern)"));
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
   await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:chordPoints});
   await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 } finally {
   await ev("if(window.qaRestoreSongTime){songTime=window.qaRestoreSongTime;delete window.qaRestoreSongTime}");
 }
 assert.equal(await ev('game.stats1.perfect')-beforeTouch,2);
 await send('Emulation.setTouchEmulationEnabled',{enabled:false});
 await send('Emulation.clearDeviceMetricsOverride');
 await ev('songIndex=songChart.length; songOffset=songLead+songBuffer.duration;'); await wait("game.state==='ENDSCREEN'");
 await ev('playAgain()'); await wait("game.state==='INGAME' && songSource");
 assert.equal(await ev('game.maxMiss'),25);
 await ev('exitToMenu()'); assert.equal(await ev('songSource'), null);
 for(const limit of [25,40,65]) {
   const japanese=limit===65;
   if(japanese) await ev("setLanguage('ja')");
   await ev('showSongSetup()');
   if(japanese) assert.equal(await ev("document.querySelector('#menu-container h1').textContent"),'♫ 楽曲モード');
   await ev('prepareSong()');
   if(japanese) assert.deepEqual(await ev(`Array.from(document.querySelectorAll('[onclick*=chooseSongMissLimit]'), b=>b.textContent.trim())`),['25ミス','40ミス','65ミス','∞ 無制限']);
   await act('chooseSongMissLimit('+limit+')');
   await wait("game.state==='INGAME' && songSource");
   assert.equal(await ev('game.maxMiss'),limit);
   assert.equal(await ev('calculateMaxMiss()'),limit);
   if(japanese) {
     await wait("document.getElementById('song-now-playing')?.textContent.includes('ミス')");
     assert.match(await ev("document.getElementById('p1-miss-txt').textContent"),/ミス.*\/65/);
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
   await ev('exitToMenu()');
 }
 await ev("setLanguage('id')");
 await act('showSongSetup()'); await act('prepareSong()');
 assert.ok(await ev("!!document.querySelector('[onclick*=chooseSongMissLimit]')"));
 await act('chooseSongMissLimit(999999)'); await wait("game.state==='INGAME' && songSource");
 assert.equal(await ev('calculateMaxMiss()'),999999);
 await ev('game.miss1=1000000;checkGameOver();updateHUD()');
 assert.equal(await ev('game.state'),'INGAME');
 assert.ok(await ev("document.getElementById('p1-miss-txt').textContent.includes('TANPA BATAS')"));
 await ev('endGame("finished")'); await wait("game.state==='ENDSCREEN'");
 assert.ok(await ev("document.getElementById('menu-container').innerText.includes('Tanpa Batas')"));
 await ev('playAgain()'); await wait("game.state==='INGAME' && songSource");
 assert.equal(await ev('game.maxMiss'),999999);
 await ev('exitToMenu()');
 assert.equal(await ev("!!document.getElementById('song-now-playing') || document.body.classList.contains('song-playing')"),false);
 console.log('Song decode, chart, playback, pause, resume, restart and exit passed');
 }
 for(const lang of ['id','en','ja']) {
   await ev('setLanguage('+JSON.stringify(lang)+');showRules()');
   assert.equal(await ev("document.querySelectorAll('.rules-grid > .rules-card').length"),5);
   assert.deepEqual(await ev("Array.from(document.querySelectorAll('.rules-grid h3'), n=>n.textContent)"),{id:['Cara main & skor','Mode & rank','Musik','Mini game','Catatan lainnya'],en:['How to play & score','Modes & ranks','Music','Mini games','Other notes'],ja:['操作とスコア','モードとランク','音楽','ミニゲーム','その他']}[lang]);
   assert.ok(await ev("['140','25','40','65'].every(n=>document.getElementById('song-rules').innerText.includes(n))"));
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
 for(const theme of ['cyberpunk','fantasy','nebula']){await ev('applyTheme('+JSON.stringify(theme)+')');await click('#ldm-toggle-btn');await wait("!_ldmActive && document.querySelector('.nebula-cloud')");await wait("!document.querySelector('#ldm-disable-loading-overlay')");await click('#ldm-toggle-btn');assert.equal(await ev("_ldmActive && !document.querySelector('.nebula-cloud')"),true);}
 console.log('Tutorial, both boards, languages and LDM transitions across three themes passed');
 for(const name of ['hit','songHit','miss','click','finish']){
   const peak=await ev("(async()=>{const live=soundContext;const ctx=new OfflineAudioContext(1,22050,44100);try{soundContext=ctx;playSFX("+JSON.stringify(name)+");const rendered=await ctx.startRendering();return rendered.getChannelData(0).reduce((p,v)=>Math.max(p,Math.abs(v)),0)}finally{soundContext=live}})()");
   assert.ok(peak>0.001&&peak<0.2,name+' audio peak '+peak);
 }
 console.log('Five sound effects rendered to non-silent audio buffers');
 await send('Page.reload',{ignoreCache:true});await wait("typeof game==='object' && !!document.querySelector('.mode-entry')");
 assert.equal(await ev("_ldmActive && document.getElementById('ldm-status-text').innerText==='NYALA'"),true);
 await click('#wp-startbtn');await ev('document.querySelector("[onclick=\\"closeLDMWelcomePopup()\\"]")?.click()');
 await create('AlphaQA');await create('BetaQA');await click('#account-indicator');await click('[data-username="BetaQA"]');await click('#acc-edit-btn');await field('acc-edit-new-user','BetaRenamed');await field('acc-edit-user-pass','qa123');await click('#acc-edit-user-btn');await wait("_getCurrentUser()==='BetaRenamed'");await click('#acc-delete-btn');await field('acc-delete-pass','qa123');await click('#acc-delete-confirm-btn');assert.equal(await ev("_getCurrentUser()===null && !!_getAccounts().AlphaQA && !_getAccounts().BetaRenamed"),true);
 await click('#account-indicator');await click('[data-username="AlphaQA"]');await field('acc-login-pass','qa123');await click('#acc-login-btn');await click('#account-indicator');await click('[data-username="AlphaQA"]');await click('#acc-logout-btn');assert.equal(await ev('_getCurrentUser()'),null);
 console.log('Account creation, switch, rename, delete and logout passed in temporary Edge profile');
 await act('showSpamMode()');await ev("document.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))");
 const guestScore=await ev("localStorage.getItem('spam_guest_score')");
 await ev("setLanguage('id'); document.dispatchEvent(new KeyboardEvent('keydown',{code:'Enter'}))");
 assert.equal(await ev("localStorage.getItem('spam_guest_score')"),guestScore);
 assert.equal(await ev('spamActive'),false);
 await click('#account-indicator');await click('[data-username="AlphaQA"]');await field('acc-login-pass','qa123');await click('#acc-login-btn');
 // Seed prerequisites only in the isolated QA profile. Exercise each mode through its menu.
 await ev("game.completedDiffs=['DEBUT','ELITE','EXPERT'];saveAccountData();initMainMenu()");
 await act('showGachaChoices()'); await act('showGachaGame()');
 assert.ok(await ev("!!document.querySelector('#gachaLogs')"));
 await ev('goBack()'); await act('showRhythmCollection()');
 assert.equal(await ev("document.querySelectorAll('[data-revealed]').length"),3);
 await ev("spinRhythmItem(document.querySelector('[data-revealed]'))");
 assert.equal(await ev("document.querySelector('[data-revealed]').textContent"),'Selesai');
 await ev('goBack()'); assert.ok(await ev("!!document.querySelector('[onclick=\"showGachaGame()\"]')"));
 await ev('goBack()');
 for(const [mode,actions] of Object.entries({classic:['pickDuration(2)','setDuration(30)',"startNow('DEBUT')",'setClassicMissLimit(25)'],multi:['setPlayerNames()', "pickDuration(2, 'DEBUT')",'setDuration(30)','setMaxMiss(20)'],rank:["pickRankedKeys('DEBUT')",'startRankedMatch(2)'],survival:['startSurvival(2)'],overclock:['startOverclock(300)']})){
 if(mode==='classic'){await click('#ldm-toggle-btn');await wait("!_ldmActive && !document.querySelector('#ldm-disable-loading-overlay')");}
 if(mode==='multi'){await click('#ldm-toggle-btn');await wait('_ldmActive');}
 await act("pickMode('"+mode+"')");for(const a of actions)await act(a);await act('_runPendingConfirm()');await wait("game.state==='INGAME' && document.querySelector('.note')");await ev('togglePause()');assert.equal(await ev('game.isPaused'),true);await act('togglePause()');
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
