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
    function hallRewards(){
        const u=owner();
        const rank=u?_getAccounts()[u]?.rank:null;
        let profile=null;
        if(u)try{profile=read(u)}catch{}
        const format=new Intl.NumberFormat(tr('id-ID','en-US','ja-JP'));
        return target=>{
            if(!Object.hasOwn(R.rankRewards,target))return '';
            const state=profile?R.rankRewardState(profile,target,rank):'locked';
            const status=state==='claimed'?tr('Sudah diklaim','Claimed','受取済み')
                :u?tr('Belum tercapai','Rank not reached','ランク未到達'):tr('Masuk untuk klaim','Sign in to claim','受取にはログインが必要');
            const regalia=R.rankRegalia[target];
            return `<div class="hof-reward" data-rank-reward="${target}">
                <div class="hof-reward-contents"><b>+${format.format(R.rankRewards[target])} Resonance Dust</b>
                ${regalia?`<div class="hof-regalia"><div>
                    <img width="36" height="36" alt="" src="assets/avatars/avatar-${regalia}.png">
                    <img width="36" height="36" alt="" src="assets/avatar-frames/avatar-frame-${regalia}.png">
                </div><small>${tr('Avatar + bingkai','Avatar + frame','アバター＋枠')}</small></div>`:''}</div>
                ${state==='ready'?'<button type="button" onclick="HR.claimHallReward(this)">'
                    +tr('Klaim hadiah','Claim reward','報酬を受け取る')+'</button>':'<span>'+status+'</span>'}
            </div>`;
        };
    }
    async function claimHallReward(button){
        const row=button.closest('[data-rank-reward]');
        const user=owner();
        if(!row||!row.isConnected||button.disabled||!user)return;
        const rank=row.dataset.rankReward;
        button.disabled=true;
        try{
            const {result}=await write(user,p=>R.claimRankReward(p,rank,_getAccounts()[user]?.rank));
            if(owner()!==user)return;
            if(row.isConnected)row.outerHTML=hallRewards()(rank);
            if(result)showToast('+'+result+' Resonance Dust'+(R.rankRegalia[rank]?
                tr(' · Avatar dan bingkai dibuka',' · Avatar and frame unlocked','・アバターと枠を解放'):''));
        }catch{
            if(owner()===user)showToast(errorMsg());
            if(button.isConnected)button.disabled=false;
        }
    }
    async function welcome(){
        const u=owner();
        if(!u)return;
        try{

            const {result}=await write(u,p=>{
                // Recheck under the same account lock as spending and exchanging.
                Deck.missions(p);
                if(p.welcome10)return false;
                p.crystals+=10;
                p.welcome10=true;
                return true;
            });
            if(result && owner()===u){
                showToast(tr('Bonus','Bonus','ボーナス')+' +10 Harmonic Crystal');
                if(activeUser===u && document.querySelector('.hr[data-hr-page="summon"]'))page('summon');
            }
        }catch{if(owner()===u)showToast(errorMsg())}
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
        if(!round?.u||game.mode!=='survival'||game.isPaused||game.elapsedTime<round.next*60||game.miss1>=(game.deckCap1??game.maxMiss))return;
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
        const s=game.stats1;
        const data={...r,mode:game.mode,score:game.score1,won:reason==='finished'&&game.miss1<(game.deckCap1??game.maxMiss),
            diff:game.difficulty,miss:game.miss1,limit:game.maxMiss,duration:game.duration,lanes:game.lanes,
            accuracy:getPlayerAccuracy('p1'),combo:s.maxCombo,good:s.good,perfect:s.perfect,holds:s.holds||0,tier:RANKS.indexOf(game.rank)};
        if(!data.won||!data.score){if(box)box.textContent='+0 Resonance Dust';return}
        try{
            const {result}=await write(r.u,p=>{
                const before=R.goals.filter(g=>R.ready(p,g)).length;
                const {dust,extra,task}=Deck.settle(p,data);
                return {dust,extra,task,earned:R.goals.filter(g=>R.ready(p,g)).length-before};
            });
            if(!box)return;
            const ranked=data.mode==='rank';
            box.textContent=ranked?getRankDisplayName(data.rank)+' · +'+(result.dust-result.task-result.extra)+' Resonance Dust':
                '+'+result.dust+' Resonance Dust';
            if(!ranked&&(result.extra||result.task))box.append(' · '+tr('termasuk','includes','内訳'));
            if(result.extra)box.append(' · '+tr('Item','Items','装備')+' +'+result.extra);
            if(result.task)box.append(' · '+tr('Misi','Missions','ミッション')+' +'+result.task);
            if(result.earned)box.append(' · '+label()+' +'+result.earned);
        }catch{if(box)box.textContent=errorMsg()}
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
            '5-0-2':rays('<path d="M0 -36L9 -20 0 -9 -9 -20Z" fill="#5cdffd" fill-opacity=".6"/>',3)+jewel,
            '5-1-2':rays('<path d="M0 -35Q27 -17 4 -4L11 -18Z" fill="#ff8846"/>',5)+'<circle r="7" fill="white"/>',
            '5-4-1':rays('<path d="M-8 -36H8L3 -25H-3Z" fill="#ae7aff"/>',8)+'<path d="M-20 0H-9L-3 -16 4 14 10 0H20" stroke="white" stroke-width="4"/>',
            '5-3-1':'<path d="M0 -32L28 -19V0Q26 20 0 34Q-26 20 -28 0V-19Z" fill="#57dacc" fill-opacity=".4"/>'+rays('<path d="M0 -20L5 0 -5 0Z" fill="white"/>',4),
            '5-5-2':'<circle r="24" fill="#284d60"/>'+rays('<path d="M0 -35Q26 -16 4 -5Z" fill="#5cfad7" fill-opacity=".6"/>',3)+'<circle r="5" fill="white"/>',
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
    function wallet(p){return `<div class="hr-wallet"><span><img alt="" width="26" src="assets/currency/resonance-dust.png"> Resonance Dust <b>${p.dust}</b></span><span><img alt="" width="26" src="assets/currency/harmonic-crystal.png"> Harmonic Crystal <b>${p.crystals}</b></span></div>`}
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
        const scene=document.querySelector('.hr-sky canvas');
        if(scene)drawStarVoyage(scene,{banner:true,lite:_ldmActive});
        document.querySelector('.hr nav').children[['summon','shop','collection','badges'].indexOf(which)]?.classList.add('selected');
    }
    function sound(){
        localStorage.setItem('rl_summon_muted',localStorage.getItem('rl_summon_muted')==='1'?'0':'1');page('summon');
    }
    function summon(p){
        return `<div class="hr-sky"><canvas aria-hidden="true"></canvas>
            <small>RHYTHM LEGENDS</small><h2>Harmonic<br>Summon</h2>
            <span class="hr-count">${collection()} &nbsp; ${p.owned.length} / ${R.items.length}</span></div>
            <p class="hr-hint">${tr('Item diundi acak. Jaminan ★5 menentukan kelangkaan, bukan item tertentu.',
                'Items are drawn at random. The ★5 guarantee covers rarity only.',
                'アイテムはランダムです。★5確定はレア度のみで、特定のアイテムは確定しません。')}</p>
        ${[[5,p.five,80],[4,p.four,10]].map(([s,n,max])=>`<div class="hr-meter"><b>★${s}</b><progress value="${n}" max="${max}"></progress>${n} / ${max}</div>`).join('')}
        <div class="hr-pulls">${[1,10].map(n=>`<button ${p.crystals<n?'disabled':''} class="${n===10?'primary':''}" onclick="HR.action('pull',${n})">${tr('Gacha','Pull','ガチャ')} ×${n}<small>${n} Harmonic Crystal</small></button>`).join('')}</div>
        ${!p.crystals?`<p>${tr('Tukar Dust di toko untuk mulai.','Exchange Dust at the shop to start.','ショップでDustを交換しましょう。')}</p>`:''}
        <button onclick="HR.sound()">${tr('Suara','Sound','音声')} ${localStorage.getItem('rl_summon_muted')==='1'?'○':'●'}</button>${btn('odds',tr('Peluang','Rates','提供割合'))}${btn('history',tr('Riwayat','History','履歴'))}`;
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
        return `${Deck.filters(p)}<h2>${collection()} · ${p.owned.length}/${R.items.length}</h2>
            ${select('stars',[[0,all],...[3,4,5].map(n=>[n,stars(n)])],filter)}
            ${select('slot',[[-1,all],...slots().map((s,i)=>[i,s])],slot)}
            <div class="hr-grid">${R.items.filter(x=>(!filter||filter===x.stars)&&(slot<0||slot===x.slot)).sort((a,b)=>a.stars-b.stars).map(x=>`
            <button data-item="${x.id}" data-level="${Deck.level(p,x.id)}" data-fav="${p.favs?.includes(x.id)?1:0}" class="hr-item ${p.owned.includes(x.id)?'':'locked'}" onclick="HR.inspect('${x.id}')">
            <span class="rl-frame" style="background-image:url('assets/frames/rarity-${x.stars}.svg')">${art(x)}</span><b style="color:${color(x)}">${stars(x.stars)}</b>${x.name}<small>${Deck.mark(p,x.id)} ${p.equipped[x.slot]===x.id?tr('Dipakai','Equipped','装備中'):p.owned.includes(x.id)?'✓':tr('Terkunci','Locked','未入手')}</small></button>`).join('')||'—'}</div>
            ${classicCollectionCards()}`;
    }
    function describe(x,p){
        const uses=tr([
            'Menambahkan lambang ke permukaan note biasa. Warna note spesial tetap terlihat.',
            'Menampilkan lambang sesaat di bagian bawah jalur saat kamu menekan tombol atau menyentuh layar.',
            'Memberi garis berwarna pada tepi jalur dan menempatkan lambang di bagian atasnya.',
            'Membingkai panel peringkat di menu utama saat kamu masuk.',
            'Mengubah warna angka kombo dan memberi lambang di sampingnya saat bermain solo.',
            'Mengganti latar arena dengan gradasi dan lambang di belakang jalur.'
        ],[
            'Adds a crest to regular note faces while keeping special note colours visible.',
            'Shows a brief crest near the bottom of a lane when you press a key or tap it.',
            'Outlines the lanes and marks the top of each lane with this crest.',
            'Frames the rank panel on the main menu while signed in.',
            'Tints the solo combo counter and adds an emblem beside the number.',
            'Places the emblem and a colour gradient behind the lanes.'
        ],[
            '通常ノートの表面に紋章を追加します。特殊ノートの色はそのままです。',
            'キー入力やタップの瞬間にレーン下部に紋章を表示します。',
            'レーンの縁に色を付け、上部に紋章を表示します。',
            'ログイン中のメインメニューでランクパネルを飾ります。',
            'ソロプレイのコンボ表示の色を変え、横に紋章を追加します。',
            'レーンの背景にグラデーションと紋章を表示します。'
        ]);
        const legends=tr(
            'Kristal matahari|Pusaran galaksi|Bintang pecah|Bunga sakura|Lintasan rasi bintang|Retakan waktu|Mahkota emas|Gelombang tak berujung|Orbit planet|Gerhana bercincin|Prisma tiga sisi|Pusaran kuasar|Denyut senja|Perisai aurora|Nebula zamrud',
            'Solar crystal|Spiral galaxy|Starburst|Cherry blossom|Constellation trail|Fracture in time|Golden crown|Endless wave|Planetary orbits|Ringed eclipse|Triple prism|Quasar spiral|Twilight pulse|Aurora shield|Emerald nebula',
            '太陽の結晶|渦巻銀河|星の爆発|桜の花|星座の道|時の裂け目|黄金の王冠|無限の波|惑星の軌道|環状の日食|三角プリズム|クエーサーの渦|夕暮れの鼓動|オーロラの盾|翠の星雲').split('|');
        const motif=x.stars===5?legends[R.items.filter(i=>i.stars===5).indexOf(x)]:
            tr('Kristal|Percikan|Rel cahaya|Segel|Pengali|Planet','Crystal|Spark|Light rails|Seal|Multiplier|Planet','水晶|火花|光の軌道|印章|倍率|惑星').split('|')[x.slot];
        const active=R.byId[p.equipped[x.slot]];
        return `<div class="hr-info"><strong><i class="chip" style="background:hsl(${x.hue} 94% 68%)"></i>${motif} · ${slots()[x.slot]}</strong>
            <p>${uses[x.slot]}</p>
            <small>${tr('Pasang efek melalui Susunan Resonansi.','Activate effects in Resonance Deck.','効果は共鳴デッキで設定。')}</small>
            <p>${tr('Sedang dipakai','Equipped','装備中')} · ${active?.name||tr('Bawaan','Default','初期設定')}<br>
            ${tr('Duplikat','Duplicate','重複')} · +${R.refund[x.stars]} Resonance Dust</p></div>`;
    }
    function inspect(id){
        const p=read(activeUser);if(p.owned.includes(id)&&!p.seen?.includes(id))write(activeUser,a=>{a.seen=[...new Set([...(a.seen||[]),id])]});const x=R.byId[id],used=p.equipped[x.slot]===id;
        document.querySelector('#hr-view').innerHTML=`<div class="hr-hero"><small>${slots()[x.slot]}</small><div class="hr-disc">${art(x)}</div>
            <h2>${x.name}</h2><b style="color:${color(x)}">${stars(x.stars)}</b>${describe(x,p)}${Deck.info(id,p)}</div>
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
    function achievementRequirement(metric,target){
        const requirements={
            wins:tr(`Menangkan ${target} ronde solo.`,`Win ${target} solo rounds.`,`ソロで${target}回勝利する。`),
            classic:tr(`Menangkan ${target} ronde Mode Klasik.`,`Win ${target} Classic rounds.`,`クラシックで${target}回勝利する。`),
            ELITE:tr(`Menangkan ${target} ronde Mode Lagu di tingkat Elite.`,`Win ${target} Song Mode rounds on Elite.`,`楽曲モードのEliteで${target}回勝利する。`),
            INSANE:tr(`Menangkan ${target} ronde Mode Lagu di tingkat Insane.`,`Win ${target} Song Mode rounds on Insane.`,`楽曲モードのInsaneで${target}回勝利する。`),
            tight:tr(`Menangkan ${target} ronde Mode Lagu di tingkat Insane dengan batas 25 miss dan tanpa item.`,`Win ${target} Insane Song Mode rounds with a 25-miss limit and no items equipped.`,`楽曲モードのInsaneで、ミス上限25かつ装備なしで${target}回勝利する。`),
            clean:tr(`Menangkan ${target} ronde Mode Lagu tanpa miss.`,`Win ${target} Song Mode rounds with zero misses.`,`楽曲モードでノーミス勝利を${target}回達成する。`),
            flawless:tr(`Menangkan ${target} ronde Mode Lagu tanpa miss atau penilaian GOOD.`,`Win ${target} Song Mode rounds with zero misses and zero GOOD judgments.`,`楽曲モードでMISSもGOODも出さずに${target}回勝利する。`),
            rank:tr(`Menangkan ${target} ronde Ranked.`,`Win ${target} Ranked rounds.`,`ランクモードで${target}回勝利する。`),
            tier:tr(`Capai rank ${target} dan catat satu kemenangan.`,`Reach ${target} rank and record a win.`,`${target}に到達し、勝利を記録する。`),
            survival:tr(`Amankan hadiah di checkpoint dalam ${target} ronde Survival.`,`Secure checkpoint rewards in ${target} Survival rounds.`,`サバイバルのチェックポイントで報酬を${target}回確保する。`),
            minutes:tr(`Capai checkpoint menit ke-${target} atau lebih di Survival, lalu pilih Amankan hadiah.`,`Reach minute ${target} or later in Survival, then select Secure rewards.`,`サバイバルで${target}分以降のチェックポイントに到達し、報酬を確保する。`),
            short:tr(`Menangkan ${target} ronde Overclock berdurasi 5 menit.`,`Win ${target} five-minute Overclock rounds.`,`5分のオーバークロックで${target}回勝利する。`),
            long:tr(`Menangkan ${target} ronde Overclock berdurasi 10 menit.`,`Win ${target} ten-minute Overclock rounds.`,`10分のオーバークロックで${target}回勝利する。`),
            combo:tr(`Capai kombo ${target} dan menangkan ronde tanpa item.`,`Reach a ${target}-note combo and win the round with no items equipped.`,`装備なしで${target}コンボに到達し、そのラウンドに勝利する。`),
            perfect:tr(`Kumpulkan ${target} penilaian PERFECT dari ronde yang dimenangkan.`,`Earn ${target} PERFECT judgments across rounds you win.`,`勝利したラウンドでPERFECTを合計${target}回出す。`),
            converted:tr(`Tukarkan Resonance Dust di Toko hingga mendapat total ${target} Harmonic Crystal.`,`Exchange Resonance Dust in the shop for a total of ${target} Harmonic Crystals.`,`ショップでResonance Dustを交換し、Harmonic Crystalを合計${target}個入手する。`),
            pulls:tr(`Lakukan total ${target} tarikan di Harmonic Summon. Gacha 10× dihitung 10 tarikan.`,`Make ${target} pulls in Harmonic Summon. A 10× pull counts as ten.`,`Harmonic Summonを合計${target}回引く。10連は10回として数える。`),
            star5:tr('Dapatkan item ★5 dari Harmonic Summon.','Pull a ★5 item from Harmonic Summon.','Harmonic Summonで★5アイテムを獲得する。'),
            owned:tr(`Miliki ${target} item berbeda di Koleksi Ritme.`,`Own ${target} distinct items in Rhythm Collection.`,`リズムコレクションで異なるアイテムを${target}種類所有する。`),
            holds:tr(`Tahan ${target} hold note sampai akhir dalam ronde yang dimenangkan.`,`Complete ${target} hold notes across rounds you win.`,`勝利したラウンドでホールドを最後まで合計${target}回押す。`),
            equipped:tr(`Menangkan ${target} ronde dengan minimal satu item terpasang.`,`Win ${target} rounds with at least one item equipped.`,`アイテムを1つ以上装備して${target}回勝利する。`),
            four:tr(`Menangkan ${target} ronde dengan empat tombol.`,`Win ${target} rounds using four keys.`,`4キーで${target}回勝利する。`),
            solo:tr(`Menangkan ${target} ronde tanpa memasang item.`,`Win ${target} rounds with no items equipped.`,`アイテムを装備せずに${target}回勝利する。`),
            precise:tr(`Menangkan ${target} ronde dengan akurasi minimal 98%.`,`Win ${target} rounds with at least 98% accuracy.`,`精度98%以上で${target}回勝利する。`)
        };
        return requirements[metric];
    }
    function badges(p){
        const categories=tr('Perjalanan|Lagu|Peringkat|Bertahan|Overclock|Keahlian|Gacha|Kolektor|Klasik|Kombo|Note tahan|Perlengkapan|Empat tombol|Tanpa item|Akurasi tinggi|Rahasia','Journey|Song|Ranked|Survival|Overclock|Skill|Gacha|Collector|Classic|Combo|Holds|Deck|Four keys|No items|High accuracy|Secret','旅路|楽曲|ランク|サバイバル|オーバークロック|スキル|ガチャ|コレクター|クラシック|コンボ|ホールド|装備|4キー|装備なし|高精度|秘密').split('|');
        const metrics=tr('Kemenangan|Menang Klasik|Song Elite|Song Insane|Insane · batas 25|Lagu tanpa miss|Lagu semua Perfect|Menang Ranked|Rank|Menang Survival|Menit diamankan|Overclock 5 menit|Overclock 10 menit|Kombo tertinggi|Jumlah Perfect|Crystal ditukar|Jumlah gacha|Item ★5|Koleksi|Tahan sempurna|Menang dengan item|Menang 4 tombol|Menang tanpa item|Menang dengan akurasi ≥98%',
            'Wins|Classic wins|Song Elite|Song Insane|Insane · limit 25|No-miss songs|All-Perfect songs|Ranked wins|Rank|Survival wins|Minutes secured|Overclock 5 min|Overclock 10 min|Best combo|Perfect hits|Crystals exchanged|Pulls|★5 drops|Items owned|Perfect holds|Wins with items|Four-key wins|Unassisted wins|Wins with ≥98% accuracy',
            '勝利数|クラシック勝利|楽曲エリート|楽曲インセイン|インセイン・上限25|ノーミス楽曲|全パーフェクト楽曲|ランク勝利|ランク|サバイバル勝利|確保した分数|オーバークロック5分|オーバークロック10分|最高コンボ|パーフェクト数|交換したCrystal|ガチャ回数|★5獲得数|所持数|ホールド成功|装備ありの勝利|4キーで勝利|装備なしの勝利|精度98%以上の勝利').split('|');
        const keys='wins classic ELITE INSANE tight clean flawless rank tier survival minutes short long combo perfect converted pulls star5 owned holds equipped four solo precise'.split(' ');
        const tiers=tr('Perunggu|Perak|Emas|Platinum|Legendaris|Rahasia','Bronze|Silver|Gold|Platinum|Legendary|Secret','ブロンズ|シルバー|ゴールド|プラチナ|伝説|秘密').split('|');
        const states=tr('Semua|Bisa diklaim|Berlangsung|Diklaim','All|Ready|In progress|Claimed','すべて|受取可能|進行中|受取済み').split('|');
        const options=(list,sel,offset=0)=>list.map((v,i)=>`<option value="${i-offset}" ${sel===i-offset?'selected':''}>${v}</option>`).join('');
        const ready=R.goals.filter(g=>R.ready(p,g));
        const claimed=R.goals.filter(g=>p.claimed.includes(g.id)).length;
        const number=new Intl.NumberFormat(tr('id-ID','en-US','ja-JP'));
        const iconNames=['legend-milestone','song-legacy','competitive-glory','endurance','overdrive-core','rhythm-mastery','harmonic-fortune','cosmic-collector','classic-mastery','combo-master','hold-mastery','deck-strategist','duel-champion','social-harmony','season-legacy','hidden-constellation'];
        const ordered=[...ready,...R.goals.filter(g=>!R.ready(p,g)&&!p.claimed.includes(g.id)),...R.goals.filter(g=>p.claimed.includes(g.id))];
        const cards=ordered.map(g=>{
            const done=p.claimed.includes(g.id),can=R.ready(p,g),state=done?3:can?1:2;
            if(group!==-1&&group!==g.category||status&&status!==state)return '';
            const hidden=g.tier===5&&state===2,n=Math.min(g.target,R.progress(p,g));
            const target=g.metric==='tier'?getRankDisplayName(RANKS[g.target]):number.format(g.target);
            const title=hidden?tr('Pencapaian rahasia','Secret achievement','秘密の実績'):metrics[keys.indexOf(g.metric)]+' · '+target;
            const hint=g.metric==='combo'
                ?tr('Coba pertahankan kombo panjang dalam ronde tanpa item.','Try keeping a long combo in a round without items.','装備なしのラウンドで長いコンボをつないでみよう。')
                :tr('Coba selesaikan lagu hanya dengan penilaian PERFECT.','Try finishing a song with only PERFECT judgments.','すべてPERFECTで楽曲をクリアしてみよう。');
            const progress=g.metric==='tier'
                ? `<span>${tr('Rank tercatat','Recorded rank','記録されたランク')} · ${getRankDisplayName(RANKS[Math.min(RANKS.length-1,R.progress(p,g))])} → ${target}</span>`
                : `<progress aria-label="${title}" value="${n}" max="${g.target}"></progress><span>${number.format(n)} / ${target}</span>`;
            return `<article class="hr-row hr-achievement" data-state="${state}">
                <header><img width="36" height="36" loading="lazy" alt="" src="assets/achievements/${iconNames[g.category]}.svg"><div><small>${categories[g.category]} · ${tiers[g.tier]}</small><h3>${title}</h3></div></header>
                <p class="hr-achievement-task">${hidden?hint:achievementRequirement(g.metric,target)}</p>
                ${hidden?'':`<div class="hr-achievement-progress">${progress}</div>`}
                <footer><b>+${number.format(g.dust)} Resonance Dust</b>${can?`<button onclick="HR.action('claim','${g.id}')">${tr('Klaim','Claim','受取')}</button>`:`<span>${states[state]}</span>`}</footer>
            </article>`;
        }).join('');
        return `<h2>${label()}</h2>
        <div class="hr-achievement-overview"><span><b>${claimed+ready.length} / ${R.goals.length}</b> ${tr('Selesai','Completed','達成')}</span><span><b>${ready.length}</b> ${states[1]}</span><span><b>${claimed}</b> ${states[3]}</span></div>
        <div class="hr-achievement-filters">
            <label>${tr('Kategori','Category','カテゴリ')}<select onchange="HR.choose('group',this.value)">${options([states[0],...categories],group,1)}</select></label>
            <label>${tr('Status','Status','進捗')}<select onchange="HR.choose('status',this.value)">${options(states,status)}</select></label>
            <button class="primary" ${ready.length?'':'disabled'} onclick="HR.action('claim','all')">${tr('Klaim semua','Claim all','一括受取')} (${ready.length})</button>
        </div>
        <p>${tr('Progres permainan dihitung dari ronde solo yang dimenangkan sejak fitur pencapaian aktif. Untuk pencapaian lagu, mainkan ronde Mode Lagu penuh.','Gameplay progress counts solo rounds won since achievements were enabled. Play full Song Mode rounds for song achievements.','実績の集計開始後に勝利したソロラウンドが対象です。楽曲の実績は通常の楽曲モードで最後までプレイすると達成できます。')}</p>
        <div class="hr-achievement-grid">${cards||`<p role="status">${tr('Tidak ada pencapaian dengan filter ini.','No achievements match these filters.','この条件に一致する実績はありません。')}</p>`}</div>`;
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
    const openingMs=14000;
    const cardMs={3:1800,4:2400,5:3200};
    let audio;
    function tone(level,opening){
        if(localStorage.getItem('rl_summon_muted')==='1')return;
        try{
            audio??=new AudioContext();
            if(audio.state==='suspended')audio.resume().catch(()=>{});
            const ctx=audio;
            if(opening)for(const [delay,from,to] of [[0,110,110],[2,82.4,82.4],[4,87.3,87.3],[6,98,98],[8,73.4,73.4],[10,82.4,110],[12,110,55]]){
                const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay;
                o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+1.8);
                g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.028,t+.86);g.gain.linearRampToValueAtTime(0,t+1.85);
                o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+1.9);reveal.voices.push(o);
            }
            for(const [i,n] of (opening?[0,7,12,15,7,14,19,8,12,15,10,17,22,5,12,17,7,11,14,19,12,level===5?27:level===4?24:19,19,12]:[0,level===5?12:7,level===5?16:12]).entries()){
                const osc=ctx.createOscillator(),gain=ctx.createGain();
                osc.type=opening||i%2?'sine':'triangle';
                const t=ctx.currentTime+(opening?[0,.75,1.25,1.75,2,2.75,3.5,4,4.75,5.5,6,6.75,7.5,8,8.5,9,10,10.5,11,11.5,12,12.12,12.25,12.75][i]:i*.09);
                const sustain=opening?1.24:.58;
                osc.frequency.value=220*2**(n/12);
                gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(opening?.019:.026,t+.045);
                gain.gain.exponentialRampToValueAtTime(.0001,t+sustain);
                osc.connect(gain);
                if(ctx.createStereoPanner){
                    const pan=ctx.createStereoPanner();
                    pan.pan.value=Math.sin(i*1.3)*.46;gain.connect(pan).connect(ctx.destination);
                }else gain.connect(ctx.destination);osc.start(t);osc.stop(t+sustain+.02);
                reveal.voices.push(osc);
            }
        }catch{}
    }
    function stop(){
        if(!reveal)return;
        reveal.cancelScene?.();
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
        layer.innerHTML=`<button class="hr-skip">${tr('Lewati','Skip','スキップ')} »</button><div class="hr-stage"><canvas class="hr-voyage" aria-hidden="true"></canvas><div class="hr-caption">HARMONIC SUMMON<div class="hr-track"><i></i></div></div></div>`;
        reveal={entries,layer,i:-1,voices:[]};
        document.body.append(layer);layer.showModal();
        layer.querySelector('button').onclick=skip;
        layer.querySelector('.hr-stage').onclick=advanceCard;
        layer.oncancel=e=>{e.preventDefault();skip()};
        reveal.cancelScene=drawStarVoyage(layer.querySelector('canvas'),{lite:reduced,tone:color({stars:top}),duration:openingMs});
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
        r.cancelScene?.();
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
        if(document.querySelector('dialog.rd-dialog[open]'))return;
        if(!reveal){
            if(e.key==='Escape' && document.querySelector('#hr-view .hr-info')){
                e.preventDefault();e.stopImmediatePropagation();
                if(!e.repeat)page('collection');
            }
            return;
        }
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
            tr('Jaminan terpisah. ★4 paling lambat pull ke-10 dan ★5 ke-80. Hanya tingkat yang didapat yang direset. Jika bertepatan, ★4 maju ke pull ke-79. Item ★5 dipilih acak dari 15 item.','Separate counters guarantee ★4 by pull 10 and ★5 by 80. Only the awarded tier resets. If deadlines coincide, ★4 comes on pull 79. The ★5 item is drawn randomly from 15 items.','★4は10回以内、★5は80回以内に確定。獲得したレア度のカウントのみリセット。同時に期限が来る場合は79回目に★4が確定します。★5は15種類からランダムに選ばれます。'),
            tr('Setelah dua duplikat ★5 beruntun di antara hasil ★5, hasil ★5 berikutnya pasti baru jika masih ada. Pembukaan 14 detik. Ketuk kartu untuk maju atau pilih Lewati untuk melihat semua hasil.','After two consecutive duplicate ★5 drops, the next ★5 is new if possible. The intro lasts 14 seconds. Tap a card to advance or Skip to see all results.','★5が2回連続で重複した場合、次の★5は未所持のものを優先。演出は14秒間です。カードをタップすると次へ進み、スキップですべての結果を表示します。')));
        if(onlyOdds)return odds;
        return `<div class="hr-manual">`+Deck.rules()+
        row(tr('Akun & penyimpanan','Account & saves','アカウントと保存'),lines(
            tr('Masuk untuk membuka semua fitur gacha, toko, koleksi dan pencapaian. Overclock bisa dimainkan sebagai tamu. Masuk sebelum mulai untuk mendapat hadiah.','Sign in for all gacha features, shop, collection and achievements. Guests can play Overclock. Sign in before starting to earn rewards.','ガチャ、ショップ、コレクション、実績にはログインが必要です。オーバークロックはゲストもプレイ可能。報酬を得るには開始前にログインしてください。'),
            tr('Bonus sekali per akun, termasuk akun lama. Masuk untuk menerima 10 Harmonic Crystal gratis untuk 10 putaran.','New and existing accounts get 10 free Harmonic Crystals for 10 pulls on sign-in, once per account.','新規・既存アカウントともに、ログイン時に1回限り、ガチャ10回分のHarmonic Crystalを10個プレゼント。'),
            tr('Progres hanya tersimpan di browser ini. Menghapus data browser bisa menghilangkan akun dan item.','Progress is local to this browser. Clearing browser data can erase accounts and items.','データはこのブラウザにのみ保存されます。ブラウザのデータを削除するとアカウントやアイテムも失われます。')))+
        row('Resonance Dust · '+tr('Hadiah menang','Win rewards','勝利報酬'),lines(
            tr('Selesaikan ronde dengan skor positif. Kalah, keluar, ulang, Klasik, multipemain dan mini game memberi 0 Dust.','Finish with a positive score. Losses, exits, restarts, Classic, multiplayer and mini games award 0 Dust.','スコアを獲得してクリアすると報酬を獲得。敗北、退出、再開し直し、クラシック、対戦、ミニゲームは0 Dustです。'),
            `<table><tr><th>${tr('Batas miss','Miss limit','ミス上限')}</th><th>${songDifficultyLabel('ELITE')}</th><th>${songDifficultyLabel('INSANE')}</th></tr>${R.limits.map((n,i)=>`<tr><td>${n}</td><td>${R.song.ELITE[i]}</td><td>${R.song.INSANE[i]}</td></tr>`).join('')}</table>`,
            tr('Isolation / Bossfight · bonus tertinggi saja. Akurasi 95% +5, 98% +10, tanpa miss +20, semua Perfect +30.','Isolation / Bossfight · best bonus only. Accuracy 95% +5, 98% +10, no misses +20, all Perfect +30.','Isolation / Bossfight · 最高ボーナスのみ。精度95%で+5、98%で+10、ノーミスで+20、全パーフェクトで+30。'),
            `${tr('Overclock','Overclock','オーバークロック')} · 05:00 +${R.overclock[300]} / 10:00 +${R.overclock[600]}`))+
        row(tr('Ranked · '+R.seconds+' detik','Ranked · '+R.seconds+' seconds','ランク戦・'+R.seconds+'秒'),lines(
            tr('Dust per kemenangan mengikuti rank saat ronde dimulai. Misi dan hadiah promosi dihitung terpisah.','Dust per win uses the starting rank. Missions and promotions pay separately.','勝利報酬のDustは開始時のランクで決まります。ミッションと昇格報酬は別です。'),
            Object.entries(R.ranked).map(([r,d])=>getRankDisplayName(r)+' +'+d).join(' · '),
            tr('Hadiah Ranked tetap. Item penambah Dust hanya tersedia di Mode Lagu, Survival, dan Overclock.','Ranked rewards are fixed. Dust items are available in Song Mode, Survival and Overclock only.','ランク戦の報酬は固定です。Dust増加アイテムは楽曲、サバイバル、オーバークロック専用です。'),
            tr('Batas tetap 25 miss untuk semua rank dan tingkat kesulitan. Kalah saat mencapai 25 miss. Item tidak menambah batas ini.','Fixed 25-miss limit for every rank and difficulty. Reaching 25 misses ends the round in defeat. Items cannot increase this limit.','全ランク・全難易度でミス上限は25固定。ミス数が25に達すると敗北します。アイテムで上限は増えません。')))+
        row(tr('Survival · titik aman','Survival checkpoints','サバイバルのチェックポイント'),lines(
            tr('Amankan untuk menang atau lanjut setelah hitungan 3 detik. Kalah menghapus seluruh hadiah ronde. Nilai berikut adalah total, tidak dijumlahkan.','Secure to win or continue after a 3-second countdown. Losing forfeits all rewards for that round. Values are totals, not cumulative.','確保してクリア、または3秒後に続行します。敗北するとそのラウンドの報酬をすべて失います。下記の数値は各時点の合計です。'),
            R.checkpoints.map(([m,v])=>m+':00 → '+v).join(' · '),
            tr('Setelah 30 menit, +150 tiap 5 menit.','After 30 minutes, +150 every 5 minutes.','30分以降は5分ごとに+150。')+' 2K ×1 · 3K ×1.1 · 4K ×1.2'))+
        row(storeName(),lines(`${R.price} Resonance Dust → 1 Harmonic Crystal`,
            tr('Maksimal menukar kelipatan penuh dan menyimpan sisanya. Gacha 1× memakai 1 Crystal, 10× memakai 10 secara berurutan.','Max converts whole units and keeps the remainder. One pull costs 1 Crystal, ten cost 10 and resolve in order.','最大交換では端数を残します。1回は1 Crystal、10連は10 Crystalで順番に抽選します。')))+odds+
        row(collection()+' · '+label(),lines(
            tr('Pilih item untuk pratinjau, gunakan atau lepas. Satu kosmetik per kategori, tanpa bonus skor. Hadiah Klasik tetap terpisah.','Preview, equip or remove one cosmetic per category. Cosmetics never change scores. Classic rewards are separate.','種類ごとに1つ試着、装備、解除できます。スコアは変わりません。クラシック報酬は別枠です。'),
            tr('Ada 200 pencapaian. Baca syarat dan progres di tiap kartu. Progres permainan dihitung dari kemenangan solo. Hadiah bisa diklaim satu kali per akun atau sekaligus lewat Klaim semua.','There are 200 achievements. Each card shows its requirements and progress. Gameplay progress counts solo wins. Claim rewards once per account or use Claim all.','実績は200個。各カードで条件と進捗を確認できます。ソロでの勝利が集計対象です。報酬はアカウントごとに1回受け取れ、一括受取もできます。')))+`</div>`;
    }
    return {sound,art,read,write,label,gate,welcome,owner,begin,finish,check,checkpointUI,secure,continued(){if(round)round.pending=0},
        styleProfile,launch,page,choose,inspect,action,amount,confirmSwap,rules,stop,hallRewards,claimHallReward};
})();
