const Astral = (() => {
    const choices = [
        ['nova','vex','luna','solaris','echo','orbit'],
        ['nebula','cyberpunk','celestial','void'],
        ['nebula-horizon','neon-district','solar-ascension','void-symphony']
    ];
    const image = (group,index) => 'assets/'+['avatars/avatar-','avatar-frames/avatar-frame-','banners/banner-'][group]+choices[group][index]+(group===1?'.svg':'.webp');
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
    function open(){
        const user=HR.owner();
        if(!user) return openAccountModal();
        if(document.getElementById('astral'))return;
        const tr=(id,en,ja)=>currentLang==='ja'?ja:currentLang==='id'?id:en;
        const dialog=document.createElement('dialog');
        dialog.id='astral';
        const account=_getAccounts()[user];
        const selected=choices.map((list,i)=>Math.max(0,list.indexOf(account.look?.[i])));
        const titles=[tr('Avatar','Avatar','アバター'),tr('Bingkai','Frame','フレーム'),tr('Sampul','Banner','バナー')];
        dialog.setAttribute('aria-label',tr('Profil','Profile','プロフィール'));
        dialog.innerHTML='<header><div class="rl-face"><img alt=""><img alt=""></div><div><b></b><br></div></header>';
        const header=dialog.querySelector('header');
        header.querySelector('b').textContent=user;
        header.lastChild.append(getRankDisplayName(game.rank));
        const stats=document.createElement('p');
        stats.textContent=tr('Rekor lokal','Local records','ローカル記録')+' · '+tr('Peringkat','Ranked','ランク')+' '+(account.bestRankedScore||0)+' · '+tr('Bertahan','Survival','サバイバル')+' '+(account.bestSurvivalTime||0)+'s';
        dialog.append(stats);
        const history=document.createElement('details');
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
            row.textContent=label+' · '+(account.records?.[key] || (key==='rank' && account.bestRankedScore) || '—');
            history.append(row);
        }
        dialog.append(history);
        function paint(){
            header.style.backgroundImage='linear-gradient(90deg,#050819db,#05081938),url('+image(2,selected[2])+')';
            header.querySelectorAll('img').forEach((img,i)=>img.src=image(i,selected[i]));
            dialog.querySelectorAll('section').forEach((s,i)=>[...s.children].forEach((b,j)=>b.setAttribute('aria-pressed',selected[i]===j)));
        }
        choices.forEach((list,i)=>{
            const title=document.createElement('h3'),row=document.createElement('section');
            title.textContent=titles[i];
            dialog.append(title,row);
            list.forEach((name,j)=>{
                const b=document.createElement('button');
                b.innerHTML='<img alt="'+name+'" src="'+image(i,j)+'">';
                b.onclick=()=>{selected[i]=j;paint()};
                row.append(b);
            });
        });
        dialog.insertAdjacentHTML('beforeend','<p role="alert"></p><footer><button>'+tr('Batal','Cancel','キャンセル')+'</button><button>'+tr('Simpan','Save','保存')+'</button></footer>');
        dialog.querySelector('footer button').onclick=()=>dialog.close();
        dialog.querySelector('footer button:last-child').onclick=()=>{
            try{
                const accounts=_getAccounts();
                if(HR.owner()!==user||!Object.hasOwn(accounts,user))throw Error();
                accounts[user].look=choices.map((list,i)=>list[selected[i]]);
                _saveAccounts(accounts);
                dialog.close();
            }catch{dialog.querySelector('[role=alert]').textContent=tr('Profil gagal disimpan','Could not save profile','保存できませんでした')}
        };
        dialog.onclose=()=>dialog.remove();
        document.body.append(dialog);
        paint();
        dialog.showModal();
    }
    return {open,record};
})();
