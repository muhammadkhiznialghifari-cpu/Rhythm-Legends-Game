const HR = (()=>{
    const R=Resonance;
    const tr=(id,en,ja)=>currentLang==='ja'?ja:currentLang==='id'?id:en;
    const label=()=>tr('Pencapaian','Achievements','実績');
    const storeName=()=>tr('Toko Penukaran','Exchange Shop','交換ショップ');
    const back=()=>tr('Kembali','Back','戻る');
    const collection=()=>tr('Koleksi Ritme','Rhythm Collection','リズムコレクション');
    const slots=()=>tr('Skin note|Efek hit|Jalur|Bingkai profil|Kombo|Arena','Note skin|Hit effect|Lanes|Profile frame|Combo|Arena','ノート|ヒット演出|レーン|プロフィール枠|コンボ|背景').split('|');
    const stars=s=>'★'.repeat(s);
    const owner=()=>{const u=_getCurrentUser();return u&&Object.hasOwn(_getAccounts(),u)?u:null};
    const key=u=>'harmonic_'+getMiniGameOwner(u);
    let busy=false,activeUser=null,round=null,filter=0,slot=-1,group=-1,status=0,lastPage='',reveal=null;
    const errorMsg=()=>tr('Progres gagal disimpan. Periksa ruang penyimpanan dan akun.','Save failed. Check browser storage and account.','保存できません。空き容量とアカウントを確認してください。');
    function read(u){
        const data=localStorage.getItem(key(u));
        const p=data===null?R.fresh():JSON.parse(data);
        if(!R.valid(p)) throw Error('profile');
        return p;
    }
    function write(u,fn){
        const run=()=>{
            if(!u||owner()!==u)throw Error('account');
            const p=read(u),result=fn(p);
            if(!R.valid(p)||owner()!==u)throw Error('profile');
            localStorage.setItem(key(u),JSON.stringify(p));
            return {p,result};
        };
        return navigator.locks ? navigator.locks.request(key(u),run) : Promise.resolve().then(run);
    }
    function gate(){
        if(owner())return true;
        openAccountModal();return false;
    }
    function begin(){
        const u=owner();
        round={u,id:crypto.randomUUID?.()||Date.now()+'-'+Math.random(),rank:game.rank,next:3,secured:0,pending:0};
        styleProfile();
    }
    function check(){
        if(!round?.u||game.mode!=='survival'||game.isPaused||game.elapsedTime<round.next*60||game.miss1>=game.maxMiss)return;
        // A forced checkpoint should never break an active hold.
        if(document.querySelector('.note[data-holding="1"]'))return;
        round.pending=round.next;
        round.next=round.next===3?5:round.next===20?30:round.next+5;
        togglePause();
    }
    function checkpointUI(){
        if(!round?.pending||game.mode!=='survival')return '';
        const m=round.pending;
        return `<div class="hr"><h2>${tr('Titik aman','Checkpoint','チェックポイント')} · ${m}:00</h2>
            <h3>+${R.checkpoint(m,game.lanes)} Resonance Dust</h3>
            <p>${tr('Lanjut ke','Continue to','次の目標')} ${round.next}:00 · ${R.checkpoint(round.next,game.lanes)} Dust</p>
            <p>${tr('Kalah setelah lanjut menghapus hadiah ronde ini.','Lose after continuing and you forfeit this round’s reward.','続行後に失敗すると、このラウンドの報酬は失われます。')}</p>
            <button class="primary" onclick="HR.secure()">${tr('Amankan hadiah','Secure rewards','報酬を確保')}</button></div>`;
    }
    function secure(){
        if(game.mode!=='survival'||!round?.pending||!game.isPaused||game.resumeTimer!=null||game.state!=='INGAME')return;
        round.secured=round.pending;round.pending=0;endGame('finished');
    }
    async function finish(reason){
        const r=round;round=null;
        if(!r?.u||game.mode==='multi'||r.u!==owner())return;
        const box=document.querySelector('#hr-earned');
        if(!box)return;
        const s=game.stats1;
        const data={...r,mode:game.mode,score:game.score1,won:reason==='finished'&&game.miss1<game.maxMiss,
            diff:game.difficulty,miss:game.miss1,limit:game.maxMiss,duration:game.duration,lanes:game.lanes,
            accuracy:getPlayerAccuracy('p1'),combo:s.maxCombo,good:s.good,perfect:s.perfect,tier:RANKS.indexOf(game.rank)};
        if(!data.won||!data.score){box.textContent='+0 Resonance Dust';return}
        try{
            const {result}=await write(r.u,p=>{
                const before=R.goals.filter(g=>R.ready(p,g)).length;
                const dust=R.settle(p,data);
                return {dust,earned:R.goals.filter(g=>R.ready(p,g)).length-before};
            });
            box.textContent='+'+result.dust+' Resonance Dust'+(result.earned?' · '+label()+' +'+result.earned:'');
        }catch{box.textContent=errorMsg()}
    }
    function styleProfile(){
        const body=document.body;
        for(let i=0;i<6;i++){
            body.removeAttribute('data-hr'+i);
            body.style.removeProperty('--hr'+i);
            body.style.removeProperty('--hr-art'+i);
        }
        try{
            const u=owner();if(!u)return;
            for(const id of Object.values(read(u).equipped)){
                const x=R.byId[id],i=x.slot;
                body.setAttribute('data-hr'+i,id);
                body.style.setProperty('--hr'+i,`hsl(${x.hue} 94% 68%)`);
                body.style.setProperty('--hr-art'+i,`url("data:image/svg+xml,${encodeURIComponent(icon(x))}")`);
            }
        }catch{}
    }
    // Six families of engraved glyphs. Paths are also used on the equipped skins.
    function icon(x){
        const v=x.variant, n=4+v%5, h=x.hue, color=`hsl(${h},90%,70%)`;
        const rays=(shape,num=n)=>Array.from({length:num},(_,i)=>`<g transform="rotate(${360*i/num})">${shape}</g>`).join('');
        const jewel=`<path d="M0 -${24+v%8} L${14+v%6} -4 0 27 -${14+v%6} -4Z" fill="${color}" fill-opacity=".32"/><path d="M0 -22 L-6 -3 0 20 7 -3Z" fill="#fff"/><path d="M-16 -4H16"/>`;
        const mark=[
            rays('<path d="M-4 -34L0 -39 4 -34"/>')+jewel,
            rays(`<path d="M-2 -12L0 -${30+v%10} 3 -12 0 -6Z" fill="${color}"/>`)+`<circle r="5" fill="white"/>`,
            rays(`<path d="M-28 29L-13 -29M-18 29L-7 -29M0 29V-29" transform="rotate(${v%4*6})"/>`,2)+`<path d="M-32 14H32" stroke-width="5"/>`,
            rays(`<path d="M-15 -30Q0 -${38+v%6} 15 -30L0 -25Z"/>`)+`<circle r="22"/><circle cy="-6" r="6" fill="${color}"/><path d="M-12 12Q0 -6 12 12"/>`,
            rays(`<path d="M0 -28V-36"/>`,n*2)+`<path stroke-width="5" d="M-22 12L-7 -17M-19 -8H-3M4 -14L24 14M4 14L24 -14"/>`,
            `<circle r="${15+v%6}" fill="${color}" fill-opacity=".5"/><ellipse rx="40" ry="11" transform="rotate(${-24+v*3})"/>`+rays('<path d="M0 -28V-37M-4 -33H4"/>')
        ][x.slot];
        // Each five-star record has its own centre engraving.
        const seals={
            '5-0-0':jewel+rays('<path d="M0 -36v9M-4 -32h8" stroke="#fff4bd"/>',6),
            '5-0-1':`<circle r="12" fill="#09051d" stroke="#fff"/>`+rays('<path d="M-11 6C-28 -28 14 -38 32 -7Q16 -23 -1 -14" fill="#ac74ff" fill-opacity=".45"/>',3),
            '5-1-0':rays('<path d="M0 -37L4 -9 12 -16 6 -3 0 0 -6 -3 -4 -9Z" fill="#ffc887" fill-opacity=".8"/>',8)+'<circle r="8" fill="white"/>',
            '5-1-1':rays('<path d="M0 -28C-16 -45 -20 -8 0 -4C20 -8 16 -45 0 -28Z" stroke="#ffc5ec" fill="#ff6dab" fill-opacity=".65"/><path d="M0 -5V-17" stroke="white"/>',5)+'<circle r="5" fill="#fff7ce"/>',
            '5-2-0':'<path d="M-28 22L-5 -10H6L28 22M-12 30L-2 -10M12 30L2 -10M-17 6H17M-24 16H24"/><path d="M-24 -15L-14 -29 1 -21 13 -27 26 -16" stroke="white"/>'+rays('<circle cx="0" cy="-33" r="1.5" fill="white"/>',10),
            '5-2-1':'<path d="M-15 -34L9 -12 -2 -5 21 2 3 33 7 9 -16 1 -6 -11Z" fill="#cb7cff"/><path d="M25 -22A29 29 0 0 1 19 24M-24 22A29 29 0 0 1 -22 -21" stroke="white"/>',
            '5-3-0':'<path d="M-25 12L-33 -19 -13 -6 0 -30 13 -6 33 -19 25 12Z" fill="#ffcf55" fill-opacity=".65" stroke="#ffe58f"/><path d="M-24 19H24M-20 25H20M0 -12L6 0 0 8 -6 0Z" fill="white" stroke="white"/>',
            '5-4-0':'<path d="M0 0C-44 -56 -44 56 0 0S44 56 0 0Z" stroke-width="5" stroke="#ffdc77"/><path d="M-37 0H-17L-12 -9 -5 8 4 -14 11 0H37" stroke="white"/>',
            '5-5-0':rays('<ellipse rx="32" ry="12"/><circle cx="32" r="4" fill="#ffe8a9"/>',3)+'<circle r="6" fill="white"/>',
            '5-5-1':'<circle r="27" fill="#ffcf77"/><circle r="25" cx="-4" cy="-4" fill="#181226"/><path d="M-38 16L37 3M5 22V34M0 28H10" stroke="white"/>'
        };
        const engrave=seals[x.id]||mark;
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" fill="none" stroke="${color}" stroke-width="1.7" stroke-linejoin="round"><circle r="45" opacity=".4" stroke-dasharray="${v+2} 5"/>${x.stars>=4?'<circle r="41" stroke-dasharray="48 16"/>':''}${engrave}${x.stars===5?rays('<path d="M-3 -42L0 -49 3 -42Z" fill="#ffdc80" stroke="#ffdc80"/>',4):''}</svg>`;
    }
    const color=x=>['#72d6ff','#ce9aff','#ffda7e'][x.stars-3];
    const art=x=>`<span class="hr-art" data-slot="${x.slot}" style="--tone:${color(x)};--speed:${2+x.variant%5*.3}s">${icon(x)}</span>`;
    function wallet(p){return `<div class="hr-wallet"><span>Resonance Dust <b>${p.dust}</b></span><span>Harmonic Crystal <b>${p.crystals}</b></span></div>`}
    const btn=(page,text,cl='')=>`<button class="${cl}" onclick="HR.page('${page}')">${text}</button>`;
    const tabs=()=>btn('summon','Harmonic Summon')+btn('shop',storeName())+btn('collection',collection())+btn('badges',label());
    function launch(){
        if(!gate())return;
        activeUser=owner();
        filter=0;slot=-1;group=-1;status=0;
        page('summon',true);
    }
    function page(which,push=false){
        stop();
        if(push){filter=0;slot=-1;group=-1;status=0}
        if(!gate())return;
        activeUser=owner();
        let p;
        try{p=read(activeUser)}catch{showToast(errorMsg());return}
        lastPage=which;
        const views={summon,shop,collection:gallery,badges,history,odds};
        showMenu(`<section class="hr" data-hr-page="${which}">${wallet(p)}
            <nav>${tabs()}</nav><div id="hr-view">${views[which](p)}</div>
            <footer><button onclick="goBack()">${back()}</button></footer></section>`,push);
        document.querySelector('.hr nav').children[['summon','shop','collection','badges'].indexOf(which)]?.classList.add('selected');
    }
    function summon(p){
        const x=R.items.find(x=>x.stars===5&&!p.owned.includes(x.id))||R.items.at(-1);
        return `<div class="hr-hero"><small>01 / HARMONIC SUMMON</small><div class="hr-disc">${art(x)}</div>
        <h2>${x.name}</h2><b class="hr-gold">★★★★★</b></div>
        ${[[5,p.five,80],[4,p.four,10]].map(([s,n,max])=>`<div class="hr-meter"><b>★${s}</b><progress value="${n}" max="${max}"></progress>${n} / ${max}</div>`).join('')}
        <div class="hr-pulls">${[1,10].map(n=>`<button ${p.crystals<n?'disabled':''} class="${n===10?'primary':''}" onclick="HR.action('pull',${n})">${tr('Gacha','Pull','ガチャ')} ×${n}<small>${n} Harmonic Crystal</small></button>`).join('')}</div>
        ${!p.crystals?`<p>${tr('Tukar Dust di toko untuk mulai.','Exchange Dust at the shop to start.','ショップでDustを交換しましょう。')}</p>`:''}
        ${btn('odds',tr('Peluang','Rates','提供割合'))}${btn('history',tr('Riwayat','History','履歴'))}`;
    }
    function shop(p){
        const max=Math.floor(p.dust/R.price);
        return `<h2>${storeName()}</h2><p>${R.price} Resonance Dust → 1 Harmonic Crystal</p>
        <button onclick="HR.amount(-1)">−</button><input aria-label="Harmonic Crystal" type="number" id="hr-qty" min="0" max="${max}" value="${max?1:0}" oninput="HR.amount(0)"><button onclick="HR.amount(1)">+</button>
        <button onclick="HR.amount('max')">${tr('Maksimal','Max','最大')}</button>
        <div class="hr-panel" id="hr-estimate">${estimate(p,max?1:0)}</div>
        <button class="primary" ${max?'':'disabled'} onclick="HR.confirmSwap()">${tr('Tukar','Exchange','交換')}</button>`;
    }
    function estimate(p,n){
        return `Resonance Dust &nbsp; ${p.dust} → <b>${p.dust-n*R.price}</b><br>Harmonic Crystal &nbsp; ${p.crystals} → <b>${p.crystals+n}</b>`;
    }
    function amount(step){
        const p=read(activeUser),input=document.querySelector('#hr-qty'),max=Math.floor(p.dust/R.price);
        const n=step==='max'?max:Math.min(max,Math.max(0,Math.trunc(Number(input.value)||0)+step));
        if(step||input.value)input.value=n;
        document.querySelector('#hr-estimate').innerHTML=estimate(p,n);
        return n;
    }
    function confirmSwap(){
        const n=amount(0);
        if(n&&confirm(tr('Konfirmasi penukaran','Confirm exchange','交換を確定')+'\n'+n*R.price+' Resonance Dust → '+n+' Harmonic Crystal'))action('swap',n);
    }
    function history(p){
        return `<h2>${tr('100 pull terakhir','Last 100 pulls','直近100回')}</h2>${p.history.map(e=>`<div class="hr-line"><span>#${e.index} · ${R.byId[e.id].name}</span><b style="color:${color(R.byId[e.id])}">${stars(R.byId[e.id].stars)}</b>${e.dust?'+'+e.dust+' Dust':''}</div>`).join('')||'—'}`;
    }
    function odds(){
        return rules(true)+[5,4,3].map(s=>`<details><summary>${stars(s)} · ${R.rates[s]}%</summary>${R.items.filter(x=>x.stars===s).map(x=>x.name).join(' · ')}</details>`).join('');
    }
    function gallery(p){
        const all=tr('Semua','All','すべて');
        const select=(name,options,value)=>`<select aria-label="${name}" onchange="HR.choose('${name}',this.value)">${options.map(([k,v])=>`<option value="${k}" ${value===k?'selected':''}>${v}</option>`).join('')}</select>`;
        return `<h2>${collection()} · ${p.owned.length}/60</h2>
            ${select('stars',[[0,all],...[3,4,5].map(n=>[n,stars(n)])],filter)}
            ${select('slot',[[-1,all],...slots().map((s,i)=>[i,s])],slot)}
            <div class="hr-grid">${R.items.filter(x=>(!filter||filter===x.stars)&&(slot<0||slot===x.slot)).map(x=>`
            <button class="hr-item ${p.owned.includes(x.id)?'':'locked'}" onclick="HR.inspect('${x.id}')">
            ${art(x)}<b style="color:${color(x)}">${stars(x.stars)}</b>${x.name}<small>${p.equipped[x.slot]===x.id?tr('Dipakai','Equipped','装備中'):p.owned.includes(x.id)?'✓':tr('Terkunci','Locked','未入手')}</small></button>`).join('')||'—'}</div>
            ${classicCollectionCards()}`;
    }
    function inspect(id){
        const p=read(activeUser),x=R.byId[id],used=p.equipped[x.slot]===id;
        const desc=tr(['Menghias permukaan note.','Muncul saat jalur ditekan.','Mengubah motif jalur.','Menghias bingkai profil di menu.','Mengubah tampilan penghitung kombo.','Mengubah latar arena.'],
        ['Decorates note faces.','Appears on lane presses.','Changes lane markings.','Decorates the menu profile frame.','Styles the combo counter.','Changes the arena background.'],
        ['ノートの表面を飾ります。','レーン入力時に表示します。','レーンの模様を変更します。','メニューのプロフィール枠を飾ります。','コンボ表示を変更します。','ステージの背景を変更します。']);
        document.querySelector('#hr-view').innerHTML=`<div class="hr-hero"><small>${slots()[x.slot]}</small><div class="hr-disc">${art(x)}</div>
            <h2>${x.name}</h2><b style="color:${color(x)}">${stars(x.stars)}</b><p>${desc[x.slot]}</p></div>
            ${p.owned.includes(id)?`<button class="primary" onclick="HR.action('equip','${id}')">${used?tr('Lepaskan','Unequip','装備解除'):tr('Gunakan','Equip','装備')}</button>`:tr('Belum dimiliki','Not owned','未入手')}
            ${btn('collection',collection())}`;
        document.getElementById('menu-container').scrollTop=0;
    }
    function choose(type,value){
        if(type==='stars')filter=+value;
        if(type==='slot')slot=+value;
        if(type==='group')group=+value;
        if(type==='status')status=+value;
        page(lastPage);
    }
    function badges(p){
        const categories=tr('Perjalanan|Lagu|Peringkat|Bertahan|Overclock|Keahlian|Gacha|Kolektor','Journey|Song|Ranked|Survival|Overclock|Skill|Gacha|Collector','旅路|楽曲|ランク|サバイバル|オーバークロック|スキル|ガチャ|コレクター').split('|');
        const metrics=tr('Kemenangan|Menang Klasik|Isolation Elite|Isolation Insane|Insane · batas 25|Lagu tanpa miss|Lagu semua Perfect|Menang Ranked|Rank|Menang Survival|Menit diamankan|Overclock 5 menit|Overclock 10 menit|Kombo tertinggi|Jumlah Perfect|Crystal ditukar|Jumlah gacha|Item ★5|Koleksi',
            'Wins|Classic wins|Isolation Elite|Isolation Insane|Insane · limit 25|No-miss songs|All-Perfect songs|Ranked wins|Rank|Survival wins|Minutes secured|Overclock 5 min|Overclock 10 min|Best combo|Perfect hits|Crystals exchanged|Pulls|★5 drops|Items owned',
            '勝利数|クラシック勝利|Isolation エリート|Isolation インセイン|インセイン・上限25|ノーミス楽曲|全パーフェクト楽曲|ランク勝利|ランク|サバイバル勝利|確保した分数|オーバークロック5分|オーバークロック10分|最高コンボ|パーフェクト数|交換したCrystal|ガチャ回数|★5獲得数|所持数').split('|');
        const keys='wins classic ELITE INSANE tight clean flawless rank tier survival minutes short long combo perfect converted pulls star5 owned'.split(' ');
        const tiers=tr('Perunggu|Perak|Emas|Platinum|Legendaris|Rahasia','Bronze|Silver|Gold|Platinum|Legendary|Secret','ブロンズ|シルバー|ゴールド|プラチナ|伝説|秘密').split('|');
        const states=tr('Semua|Bisa diklaim|Berlangsung|Diklaim','All|Ready|In progress|Claimed','すべて|受取可能|進行中|受取済み').split('|');
        const options=(list,sel,offset=0)=>list.map((v,i)=>`<option value="${i-offset}" ${sel===i-offset?'selected':''}>${v}</option>`).join('');
        const ready=R.goals.filter(g=>R.ready(p,g));
        return `<h2>${label()} · ${p.claimed.length}/60</h2>
        <select onchange="HR.choose('group',this.value)">${options([states[0],...categories],group,1)}</select>
        <select onchange="HR.choose('status',this.value)">${options(states,status)}</select>
        <button class="primary" ${ready.length?'':'disabled'} onclick="HR.action('claim','all')">${tr('Klaim semua','Claim all','一括受取')} (${ready.length})</button>
        <p>${tr('Statistik dihitung dari kemenangan sejak pembaruan.','Gameplay stats count wins since this update.','更新後の勝利から集計します。')}</p>
        ${R.goals.map(g=>{
            const done=p.claimed.includes(g.id),can=R.ready(p,g),state=done?3:can?1:2;
            if(group!==-1&&group!==g.category||status&&status!==state)return '';
            const hidden=g.tier===5&&state===2,n=Math.min(g.target,R.progress(p,g));
            const title=hidden?'???':metrics[keys.indexOf(g.metric)]+' · '+(g.metric==='tier'?getRankDisplayName(RANKS[g.target]):g.target);
            return `<div class="hr-row"><small>${categories[g.category]} / ${tiers[g.tier]}</small>
                <div class="hr-line"><strong>${title}</strong><b>+${g.dust} Dust</b>
                ${can?`<button onclick="HR.action('claim','${g.id}')">${tr('Klaim','Claim','受取')}</button>`:states[state]}</div>
                ${hidden?'':`<progress value="${n}" max="${g.target}"></progress> ${n}/${g.target}`}</div>`;
        }).join('')}`;
    }
    async function action(type,arg){
        if(busy||reveal||!gate()||owner()!==activeUser||!document.querySelector('[data-hr-page]'))return;
        busy=true;
        const root=document.querySelector('[data-hr-page]');
        const user=activeUser;
        try{
            const {result}=await write(user,p=>{
                if(type==='swap')return R.exchange(p,arg);
                if(type==='pull')return R.draw(p,arg);
                if(type==='claim')return R.claim(p,arg);
                if(type==='equip'&&p.owned.includes(arg)){
                    const k=R.byId[arg].slot;
                    if(p.equipped[k]===arg)delete p.equipped[k];else p.equipped[k]=arg;
                }
            });
            if(!root.isConnected||owner()!==user)return;
            if(type==='pull'){animate(result);return}
            if(type==='equip')styleProfile();
            page(lastPage);
            if(type==='claim'&&result)showToast('+'+result+' Resonance Dust');
            if(type==='swap')showToast('+'+arg+' Harmonic Crystal');
        }catch(e){showToast(e.message==='funds'?tr('Saldo kurang','Insufficient balance','残高不足'):errorMsg())}
        finally{busy=false}
    }
    const openingMs=6000;
    const cardMs={3:1800,4:2400,5:3200};
    function openingArt(lite){
        // A six-second phrase. The dial, crystal and music share the same clock.
        const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
        const dial=repeat(lite?24:96,i=>`<path transform="rotate(${i*(lite?15:3.75)})" d="M0 -188v${i%4===0?12:4}" opacity="${i%4===0?.9:.38}"/>`);
        const dust=lite?'':repeat(32,i=>`<circle cx="${(i*109)%522-261}" cy="${(i*i*37)%432-216}" r="${.65+i%3*.48}" opacity="${.25+i%4*.16}"/>`);
        return `<div class="hr-overture" aria-hidden="true">
            <div class="hr-halo"></div>
            <div class="hr-wave">${repeat(lite?12:44,i=>`<i style="--i:${i};height:${4+30*Math.sin((i+1)*.49)**2+16*Math.cos(i*.25)**2}%"></i>` )}</div>
            <svg viewBox="-240 -240 480 480" fill="none" stroke="currentColor" class="hr-orrery">
                <g class="hr-dust" stroke="none" fill="#efffff">${dust}</g>
                <g class="hr-dial">${dial}
                    <circle r="166" opacity=".35"/><circle r="173" stroke-dasharray="90 40 2 49"/>
                    ${repeat(4,i=>`<path transform="rotate(${i*90})" fill="currentColor" stroke="none" d="M0 -209L4 -197 14 -193 4 -190 0 -177 -4 -190 -14 -193 -4 -197Z"/>`)}
                </g>
                <g class="hr-orbits">
                    ${repeat(3,i=>`<g transform="rotate(${i*60})"><ellipse rx="151" ry="91" opacity=".46"/><circle cx="151" r="4" fill="#fff"/><circle cx="151" r="9" opacity=".5"/></g>`)}
                </g>
                <circle class="hr-ring" r="95" opacity="0"/>
                <g class="hr-prism" stroke="#fff" stroke-opacity=".55" stroke-width=".8" stroke-linejoin="round">
                    <path fill="#131933" d="M0 -85L52 -14 34 38 0 85 -34 38 -52 -14Z"/>
                    <path fill="currentColor" opacity=".9" d="M0 -85L-52 -14 -15 -27Z"/>
                    <path fill="#fff" d="M0 -85L-15 -27 0 54 14 -26Z"/>
                    <path fill="currentColor" opacity=".5" d="M0 -85L14 -26 52 -14Z"/>
                    <path fill="currentColor" opacity=".85" d="M52 -14L14 -26 0 54Z"/>
                    <path fill="currentColor" opacity=".45" d="M-52 -14L-15 -27 0 54Z"/>
                    <path fill="currentColor" opacity=".77" d="M-52 -14L0 54 0 85 -34 38Z"/>
                    <path fill="currentColor" opacity=".32" d="M52 -14L0 54 0 85 34 38Z"/>
                    <path fill="#fff" d="M-15 -27L-52 -14 -26 -14Z M14 -26L52 -14 28 -14Z"/>
                </g>
            </svg>
        </div><div class="hr-caption">HARMONIC SUMMON<div class="hr-track"><i></i></div></div>`;
    }
    let audio;
    function tone(level,opening){
        try{
            audio??=new AudioContext();
            if(audio.state==='suspended')audio.resume().catch(()=>{});
            const ctx=audio;
            for(const [i,n] of (opening?[0,7,12,9,16,19,24]:[0,level===5?12:7,level===5?16:12]).entries()){
                const osc=ctx.createOscillator(),gain=ctx.createGain();
                osc.type=i%2?'sine':'triangle';
                const t=ctx.currentTime+(opening?[0,.74,1.5,2.45,3.35,4.18,5.04][i]:i*.09);
                const sustain=opening?.93:.58;
                osc.frequency.value=165*2**((n+level*2)/12);
                gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(opening?.019:.026,t+.045);
                gain.gain.exponentialRampToValueAtTime(.0001,t+sustain);
                osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+sustain+.02);
                reveal.voices.push(osc);
            }
        }catch{}
    }
    function stop(){
        if(!reveal)return;
        clearTimeout(reveal.timer);
        for(const voice of reveal.voices)try{voice.stop()}catch{}
        reveal.layer.remove();
        reveal=null;
    }
    function animate(entries){
        document.querySelector('[data-hr-page] .hr-wallet').outerHTML=wallet(read(activeUser));
        const top=Math.max(...entries.map(e=>R.byId[e.id].stars));
        const layer=document.createElement('dialog');
        layer.className='hr hr-show';
        const reduced=_ldmActive||matchMedia('(prefers-reduced-motion: reduce)').matches;
        if(reduced)layer.classList.add('lite');
        layer.style.setProperty('--tone',color({stars:top}));
        layer.style.setProperty('--phrase',openingMs+'ms');
        layer.innerHTML=`<button class="hr-skip">${tr('Lewati','Skip','スキップ')} »</button><div class="hr-stage">${openingArt(reduced)}</div>`;
        reveal={entries,layer,i:-1,voices:[]};
        document.body.append(layer);layer.showModal();
        layer.querySelector('button').onclick=skip;
        layer.querySelector('.hr-stage').onclick=advanceCard;
        layer.oncancel=e=>{e.preventDefault();skip()};
        tone(top,true);
        reveal.timer=setTimeout(next,openingMs);
    }
    function advanceCard(){
        if(reveal && reveal.i>=0)next();
    }
    function next(){
        if(!reveal)return;
        if(owner()!==activeUser){stop();initMainMenu();return}
        const r=reveal;
        clearTimeout(r.timer);
        const e=r.entries[++r.i];
        if(!e){skip();return}
        const x=R.byId[e.id];
        r.layer.style.setProperty('--tone',color(x));
        r.layer.querySelector('.hr-stage').innerHTML=`<div class="hr-card tier${x.stars}">
            <small>${r.i+1} / ${r.entries.length} · ${slots()[x.slot]}</small>
            <div class="hr-disc">${art(x)}</div><h2>${x.name}</h2><b>${stars(x.stars)}</b>
            <p>${e.dust?'+'+e.dust+' Resonance Dust':tr('Baru','New','新規')}</p></div>`;
        tone(x.stars,false);
        r.timer=setTimeout(next,cardMs[x.stars]);
    }
    function skip(){
        if(!reveal)return;
        const entries=reveal.entries;
        stop();
        if(owner()!==activeUser){initMainMenu();return}
        page('summon');
        const root=document.getElementById('hr-view');
        root.innerHTML=`<h2>${tr('Hasil gacha','Summon results','ガチャ結果')}</h2><div class="hr-grid">${entries.map(e=>{
            const x=R.byId[e.id];
            return `<div class="hr-item">${art(x)}${x.name}<b style="color:${color(x)}">${stars(x.stars)}</b><small>${e.dust?'+'+e.dust+' Dust':tr('Baru','New','新規')}</small></div>`;
        }).join('')}</div>${btn('summon',tr('Selesai','Done','完了'))}
            <button class="primary" ${read(activeUser).crystals<entries.length?'disabled':''} onclick="HR.action('pull',${entries.length})">${tr('Gacha','Pull','ガチャ')} ×${entries.length}</button>`;
    }
    window.addEventListener('keydown',e=>{
        if(!reveal)return;
        if(['Escape','Enter',' ','Spacebar'].includes(e.key)){
            e.preventDefault();e.stopImmediatePropagation();
            if(!e.repeat)(e.key==='Escape'?skip:advanceCard)();
        }
    },true);
    window.addEventListener('storage',e=>{
        if(e.key==='rl_current_user'||e.key===null){
            stop();
            if(game.state==='INGAME')round=null;
            // Reload the correct local profile before another action can save stale stats.
            location.reload();
        }else if(activeUser&&e.key===key(activeUser)&&document.querySelector('[data-hr-page]')&&!reveal&&!busy)page(lastPage);
    });
    function rules(onlyOdds=false){
        const row=(title,content)=>`<details class="hr-rule" ${onlyOdds?'open':''}><summary>${title}</summary><div>${content}</div></details>`;
        const lines=(...a)=>a.map(s=>`<p>${s}</p>`).join('');
        const odds=row(tr('Gacha item & jaminan','Item pulls & guarantees','アイテムガチャと保証'),lines(
            tr('Peluang dasar per putaran. Semua item dalam satu tingkat punya peluang sama sebelum perlindungan duplikat.','Base odds per pull. Items within each tier are equally likely before duplicate protection.','通常の提供割合。同じレア度では重複保護の適用前に均等な確率です。'),
            [5,4,3].map(s=>`${stars(s)} · ${R.rates[s]}% · ${tr('Duplikat','Duplicate','重複')} +${R.refund[s]} Dust`).join('<br>'),
            tr('Jaminan terpisah. ★4 paling lambat pull ke-10 dan ★5 ke-80. Hanya tingkat yang didapat yang direset. Jika bertepatan, ★4 maju ke pull ke-79.','Separate counters guarantee ★4 by pull 10 and ★5 by 80. Only the awarded tier resets. If deadlines coincide, ★4 comes on pull 79.','★4は10回以内、★5は80回以内に確定。獲得したレア度のカウントのみリセット。同時に期限が来る場合は79回目に★4が確定します。'),
            tr('Setelah dua duplikat ★5 beruntun di antara hasil ★5, hasil ★5 berikutnya pasti baru jika masih ada. Pembukaan 6 detik. Ketuk kartu untuk maju atau pilih Lewati untuk melihat semua hasil.','After two consecutive duplicate ★5 drops, the next ★5 is new if possible. The intro lasts 6 seconds. Tap a card to advance or Skip to see all results.','★5が2回連続で重複した場合、次の★5は未所持のものを優先。演出は6秒間です。カードをタップすると次へ進み、スキップですべての結果を表示します。')));
        if(onlyOdds)return odds;
        return `<div class="hr-manual">`+
        row(tr('Akun & penyimpanan','Account & saves','アカウントと保存'),lines(
            tr('Masuk untuk membuka semua fitur gacha, toko, koleksi dan pencapaian. Overclock bisa dimainkan sebagai tamu. Masuk sebelum mulai untuk mendapat hadiah.','Sign in for all gacha features, shop, collection and achievements. Guests can play Overclock. Sign in before starting to earn rewards.','ガチャ、ショップ、コレクション、実績にはログインが必要です。オーバークロックはゲストもプレイ可能。報酬を得るには開始前にログインしてください。'),
            tr('Progres hanya tersimpan di browser ini. Menghapus data browser bisa menghilangkan akun dan item.','Progress is local to this browser. Clearing browser data can erase accounts and items.','データはこのブラウザにのみ保存されます。ブラウザのデータを削除するとアカウントやアイテムも失われます。')))+
        row('Resonance Dust · '+tr('Hadiah menang','Win rewards','勝利報酬'),lines(
            tr('Selesaikan ronde dengan skor positif. Kalah, keluar, ulang, Klasik, multipemain dan mini game memberi 0 Dust.','Finish with a positive score. Losses, exits, restarts, Classic, multiplayer and mini games award 0 Dust.','スコアを獲得してクリアすると報酬を獲得。敗北、退出、再開し直し、クラシック、対戦、ミニゲームは0 Dustです。'),
            `<table><tr><th>${tr('Batas miss','Miss limit','ミス上限')}</th><th>${songDifficultyLabel('ELITE')}</th><th>${songDifficultyLabel('INSANE')}</th></tr>${R.limits.map((n,i)=>`<tr><td>${n}</td><td>${R.song.ELITE[i]}</td><td>${R.song.INSANE[i]}</td></tr>`).join('')}</table>`,
            tr('Isolation · bonus tertinggi saja. Akurasi 95% +5, 98% +10, tanpa miss +20, semua Perfect +30.','Isolation · best bonus only. Accuracy 95% +5, 98% +10, no misses +20, all Perfect +30.','Isolation · 最高ボーナスのみ。精度95%で+5、98%で+10、ノーミスで+20、全パーフェクトで+30。'),
            `${tr('Overclock','Overclock','オーバークロック')} · 05:00 +${R.overclock[300]} / 10:00 +${R.overclock[600]}`))+
        row(tr('Ranked · '+R.seconds+' detik','Ranked · '+R.seconds+' seconds','ランク戦・'+R.seconds+'秒'),lines(
            tr('Dust mulai Maestro berdasarkan rank saat mulai.','Dust starts at Maestro, using the starting rank.','開始時のランクがマエストロ以上でDustを獲得。'),
            Object.entries(R.ranked).map(([r,d])=>getRankDisplayName(r)+' +'+d).join(' · '),
            tr('Tambahan untuk rank yang memenuhi syarat. Expert +4, Insane +7, Impossible +10. Tiga tombol +3, empat +6.','Eligible ranks add Expert +4, Insane +7, Impossible +10. Three keys +3, four +6.','対象ランクはエキスパート+4、インセイン+7、インポッシブル+10。3キー+3、4キー+6。'),
            tr('Batas miss untuk 2 / 3 / 4 tombol','Miss caps for 2 / 3 / 4 keys','2・3・4キーのミス上限')+'<br>Debut · Elite · Expert 60 / 68 / 75<br>Insane 53 / 60 / 68<br>Impossible 42 / 50 / 57'))+
        row(tr('Survival · titik aman','Survival checkpoints','サバイバルのチェックポイント'),lines(
            tr('Amankan untuk menang atau lanjut setelah hitungan 3 detik. Kalah menghapus seluruh hadiah ronde. Nilai berikut adalah total, tidak dijumlahkan.','Secure to win or continue after a 3-second countdown. Losing forfeits all rewards for that round. Values are totals, not cumulative.','確保してクリア、または3秒後に続行します。敗北するとそのラウンドの報酬をすべて失います。下記の数値は各時点の合計です。'),
            R.checkpoints.map(([m,v])=>m+':00 → '+v).join(' · '),
            tr('Setelah 30 menit, +150 tiap 5 menit.','After 30 minutes, +150 every 5 minutes.','30分以降は5分ごとに+150。')+' 2K ×1 · 3K ×1.1 · 4K ×1.2'))+
        row(storeName(),lines(`${R.price} Resonance Dust → 1 Harmonic Crystal`,
            tr('Maksimal menukar kelipatan penuh dan menyimpan sisanya. Gacha 1× memakai 1 Crystal, 10× memakai 10 secara berurutan.','Max converts whole units and keeps the remainder. One pull costs 1 Crystal, ten cost 10 and resolve in order.','最大交換では端数を残します。1回は1 Crystal、10連は10 Crystalで順番に抽選します。')))+odds+
        row(collection()+' · '+label(),lines(
            tr('Pilih item untuk pratinjau, gunakan atau lepas. Satu kosmetik per kategori, tanpa bonus skor. Hadiah Klasik tetap terpisah.','Preview, equip or remove one cosmetic per category. Cosmetics never change scores. Classic rewards are separate.','種類ごとに1つ試着、装備、解除できます。スコアは変わりません。クラシック報酬は別枠です。'),
            tr('60 pencapaian. Klaim satu kali per akun atau pilih Klaim semua. Statistik permainan dihitung dari kemenangan setelah pembaruan.','60 achievements. Claim once per account or use Claim all. Gameplay stats track wins since this update.','実績は60個。アカウントごとに1回受取可能。一括受取もできます。更新後の勝利から集計します。')))+`</div>`;
    }
    return {label,gate,owner,begin,finish,check,checkpointUI,secure,continued(){if(round)round.pending=0},
        styleProfile,launch,page,choose,inspect,action,amount,confirmSwap,rules,stop};
})();
