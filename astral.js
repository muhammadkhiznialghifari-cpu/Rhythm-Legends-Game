const Astral = (() => {
    const baseChoices = [
        ['nova','vex','luna','solaris','echo','orbit'],
        ['nebula','cyberpunk','celestial','void'],
        ['nebula-horizon','neon-district','solar-ascension','void-symphony']
    ];
    const image = (group,name) => 'assets/'+['avatars/avatar-','avatar-frames/avatar-frame-','banners/banner-'][group]+name+
        (baseChoices[group].includes(name)?(group===1?'.svg':'.webp'):'.png');
    function profileChoices(unlocked){
        return [[...baseChoices[0],...unlocked],[...baseChoices[1],...unlocked],baseChoices[2]];
    }
    const tr=(id,en,ja)=>currentLang==='ja'?ja:currentLang==='id'?id:en;
    const selection=(account,choices)=>choices.map((list,i)=>list.includes(account.look?.[i])?account.look[i]:list[0]);
    const accountAction=own=>own?tr('Kelola akun','Manage account','アカウント管理'):tr('Masuk','Log in','ログイン');
    function avatar(account){
        const [face,frame]=selection(account,profileChoices(Object.values(Resonance.rankRegalia)));
        return '<span class="rl-face rl-account-face"><img alt="" src="'+image(0,face)+'"><img alt="" src="'+image(1,frame)+'"></span>';
    }
    function settings(){
        if(document.getElementById('rl-settings'))return;
        const dialog=document.createElement('dialog');
        dialog.id='rl-settings';
        const title=tr('Pengaturan','Settings','設定');
        dialog.setAttribute('aria-label',title);
        dialog.innerHTML='<h2>'+title+'</h2><label>'+tr('Bahasa','Language','言語')+'<select><option value="id">Indonesia</option><option value="en">English</option><option value="ja">日本語</option></select></label>'+
            '<label>'+tr('Mode performa (LDM)','Performance mode (LDM)','軽量モード (LDM)')+'<input name="ldm" type="checkbox"></label>'+
            '<label>'+tr('Efek suara permainan','Gameplay sound effects','ゲーム効果音')+'<input name="sfx" type="checkbox"></label><footer></footer>';
        const lang=dialog.querySelector('select');
        lang.value=currentLang;
        lang.onchange=()=>{setLanguage(lang.value);dialog.close();dialog.remove();settings()};
        const ldm=dialog.querySelector('[name=ldm]');
        ldm.checked=_ldmActive;
        ldm.onchange=()=>applyLDM(ldm.checked);
        const sfx=dialog.querySelector('[name=sfx]');
        sfx.checked=!sfxMuted();
        sfx.onchange=()=>localStorage.setItem('rhythmSfxMuted',sfx.checked?'0':'1');
        for(const [label,action] of [
            [tr('Tema arena','Visual theme','ビジュアルテーマ'),openThemeModal],
            [tr('Atur tombol','Key settings','キー設定'),showKeybindSettings],
            [tr('Tutup','Close','閉じる'),null]
        ]){
            const button=document.createElement('button');
            button.textContent=label;
            button.onclick=()=>{dialog.close();action?.()};
            dialog.querySelector('footer').append(button);
        }
        dialog.onclose=()=>dialog.remove();
        document.body.append(dialog);
        dialog.showModal();
    }
    function sfxMuted(){
        return localStorage.getItem('rhythmSfxMuted')==='1';
    }
    function record(){
        const user=HR.owner(), accounts=_getAccounts();
        if(!user || !Object.hasOwn(accounts,user) || !(game.score1>0))return;
        const mode=game.mode==='song' ? (selectedSong==='boss'?'boss':'isolation') : game.mode;
        if(!['classic','rank','survival','overclock','multi','boss','isolation'].includes(mode))return;
        const records=accounts[user].records ||= {};
        if(game.score1 <= (records[mode]||0))return;
        records[mode]=game.score1;
        _saveAccounts(accounts);
    }
    function open(user=HR.owner(), editing=false){
        if(!user) return openAccountModal();
        if(document.getElementById('astral'))return;
        const accounts=_getAccounts();
        if(!Object.hasOwn(accounts,user))return;
        const own=user===HR.owner();
        const editable=editing && own;
        const dialog=document.createElement('dialog');
        dialog.id='astral';
        const account=accounts[user];
        let unlocked=Object.values(Resonance.rankRegalia);
        if(editable){
            unlocked=[];
            try{
                const profile=HR.read(user);
                unlocked=Object.entries(Resonance.rankRegalia).filter(([rank])=>Resonance.hasRankReward(profile,rank)).map(([,name])=>name);
            }catch{}
        }
        const choices=profileChoices(unlocked);
        const selected=selection(account,choices);
        const titles=[tr('Avatar','Avatar','アバター'),tr('Bingkai','Frame','フレーム'),tr('Sampul','Banner','バナー')];
        dialog.setAttribute('aria-label',tr('Profil','Profile','プロフィール'));
        dialog.innerHTML='<header><div class="rl-face"><img alt=""><img alt=""></div><div><b></b><br></div></header>';
        const header=dialog.querySelector('header');
        header.querySelector('b').textContent=user;
        header.lastChild.insertAdjacentHTML('beforeend',rankEmblem(account.rank,24));
        header.lastChild.append(' '+getRankDisplayName(account.rank||'WARRIOR'));
        const stats=document.createElement('p');
        stats.textContent=tr('Rekor lokal','Local records','ローカル記録')+' · '+tr('Peringkat','Ranked','ランク')+' '+(account.bestRankedScore||0)+' · '+tr('Bertahan','Survival','サバイバル')+' '+(account.bestSurvivalTime||0)+'s';
        dialog.append(stats);
        const history=document.createElement('details');
        history.open=!editable;
        const summary=document.createElement('summary');
        summary.textContent=tr('Skor terbaik per mode','Best score per mode','モード別ハイスコア');
        history.append(summary);
        const modes={
            classic:tr('Klasik','Classic','クラシック'),rank:tr('Peringkat','Ranked','ランク'),
            survival:tr('Bertahan','Survival','サバイバル'),overclock:tr('Overclock','Overclock','オーバークロック'),
            multi:tr('Duel lokal · P1','Local duel · P1','ローカル対戦 · P1'),
            isolation:'Isolation',boss:"Dr. Finkelfracken’s Cure"
        };
        for(const [key,label] of Object.entries(modes)){
            const row=document.createElement('div');
            const score=account.records?.[key] || (key==='rank' && account.bestRankedScore);
            const name=document.createElement('span'), value=document.createElement('b');
            name.textContent=label;
            value.textContent=score?score.toLocaleString(currentLang==='ja'?'ja-JP':currentLang==='id'?'id-ID':'en-US'):'—';
            row.append(name,value);
            history.append(row);
        }
        dialog.append(history);
        function paint(){
            header.style.backgroundImage='linear-gradient(90deg,#050819db,#05081938),url('+image(2,selected[2])+')';
            header.querySelectorAll('.rl-face img').forEach((img,i)=>img.src=image(i,selected[i]));
            dialog.querySelectorAll('section').forEach((s,i)=>[...s.children].forEach((b,j)=>b.setAttribute('aria-pressed',selected[i]===choices[i][j])));
        }
        if(editable)choices.forEach((list,i)=>{
            const title=document.createElement('h3'),row=document.createElement('section');
            title.textContent=titles[i];
            dialog.append(title,row);
            list.forEach(name=>{
                const b=document.createElement('button');
                const rank=Object.keys(Resonance.rankRegalia).find(key=>Resonance.rankRegalia[key]===name);
                const label=rank?getRankDisplayName(rank):name;
                b.innerHTML='<img alt="'+label+'" src="'+image(i,name)+'">';
                b.title=label;
                b.onclick=()=>{selected[i]=name;paint()};
                row.append(b);
            });
        });
        const action=editable?tr('Simpan','Save','保存'):own?tr('Edit profil','Edit profile','プロフィールを編集'):'';
        dialog.insertAdjacentHTML('beforeend','<p role="alert"></p><footer><button>'+ (editable?tr('Batal','Cancel','キャンセル'):tr('Tutup','Close','閉じる'))+'</button>'+(action?'<button>'+action+'</button>':'')+'</footer>');
        dialog.querySelector('footer button').onclick=()=>dialog.close();
        if(own && !editable)dialog.querySelector('footer button:last-child').onclick=()=>{
            dialog.close();
            dialog.remove();
            open(user,true);
        };
        if(editable)dialog.querySelector('footer button:last-child').onclick=()=>{
            try{
                const accounts=_getAccounts();
                if(HR.owner()!==user||!Object.hasOwn(accounts,user))throw Error();
                accounts[user].look=selected.slice();
                _saveAccounts(accounts);
                filterAccountList(document.getElementById('acc-search-input').value);
                dialog.close();
                dialog.remove();
                open(user);
            }catch{dialog.querySelector('[role=alert]').textContent=tr('Profil gagal disimpan','Could not save profile','保存できませんでした')}
        };
        dialog.onclose=()=>dialog.remove();
        document.body.append(dialog);
        paint();
        dialog.showModal();
    }
    return {open,record,avatar,accountAction,settings,sfxMuted};
})();
