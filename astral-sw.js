// Only bundled public game files are eligible. Keep accounts and API traffic outside the cache.
const root = self.registration.scope;
const key = 'rhythm-astral:'+root+':7';
const bundled = [
  "RHYTHM LEGENDS.HTML",
  "index.html",
  "astral.js",
  "astral.css",
  "astral.webmanifest",
  "assets/ranks/the-eternal-legend-card.png",
  "assets/avatars/avatar-demi-god.png",
  "assets/avatar-frames/avatar-frame-demi-god.png",
  "assets/avatars/avatar-the-eternal-legend.png",
  "assets/avatar-frames/avatar-frame-the-eternal-legend.png",
  "Bossfight - Dr. Finkelfracken's Cure.mp3",
  "Isolation - Game.opus",
  "arcade-music.js",
  "deck.css",
  "deck.js",
  "music/classic.ogg",
  "music/multi.ogg",
  "music/overclock.ogg",
  "music/rank.ogg",
  "music/survival.ogg",
  "resonance-ui.js",
  "resonance.css",
  "resonance.js",
  "responsive-game.css",
  "song-mode.css",
  "song-mode.js",
  "star-voyage.js",
  "assets/account/cloud-save.svg",
  "assets/account/cloud-sync.svg",
  "assets/account/email.svg",
  "assets/account/friends.svg",
  "assets/account/inbox.svg",
  "assets/account/offline-mode.svg",
  "assets/account/password-visibility.svg",
  "assets/account/verified-account.svg",
  "assets/achievements/classic-mastery.svg",
  "assets/achievements/combo-master.svg",
  "assets/achievements/competitive-glory.svg",
  "assets/achievements/cosmic-collector.svg",
  "assets/achievements/deck-strategist.svg",
  "assets/achievements/duel-champion.svg",
  "assets/achievements/endurance.svg",
  "assets/achievements/harmonic-fortune.svg",
  "assets/achievements/hidden-constellation.svg",
  "assets/achievements/hold-mastery.svg",
  "assets/achievements/legend-milestone.svg",
  "assets/achievements/overdrive-core.svg",
  "assets/achievements/rhythm-mastery.svg",
  "assets/achievements/season-legacy.svg",
  "assets/achievements/social-harmony.svg",
  "assets/achievements/song-legacy.svg",
  "assets/avatar-frames/avatar-frame-celestial.svg",
  "assets/avatar-frames/avatar-frame-cyberpunk.svg",
  "assets/avatar-frames/avatar-frame-nebula.svg",
  "assets/avatar-frames/avatar-frame-void.svg",
  "assets/avatars/avatar-echo.webp",
  "assets/avatars/avatar-luna.webp",
  "assets/avatars/avatar-nova.webp",
  "assets/avatars/avatar-orbit.webp",
  "assets/avatars/avatar-solaris.webp",
  "assets/avatars/avatar-vex.webp",
  "assets/banners/banner-nebula-horizon.webp",
  "assets/banners/banner-neon-district.webp",
  "assets/banners/banner-solar-ascension.webp",
  "assets/banners/banner-void-symphony.webp",
  "assets/branding/horizontal.svg",
  "assets/branding/logo-orbital-rhythm.svg",
  "assets/branding/logo-pulse-monogram.svg",
  "assets/branding/symbol.svg",
  "assets/currency/harmonic-crystal.png",
  "assets/currency/resonance-dust.png",
  "assets/frames/rarity-3.svg",
  "assets/frames/rarity-4.svg",
  "assets/frames/rarity-5.svg",
  "assets/gameplay/cosmic-note.svg",
  "assets/gameplay/diamond-note.svg",
  "assets/gameplay/golden-note.svg",
  "assets/gameplay/hold-note.svg",
  "assets/gameplay/normal-note.svg",
  "assets/gameplay/ultra-rare-note.svg",
  "assets/icons/deck/auto-equip.svg",
  "assets/icons/deck/compare.svg",
  "assets/icons/deck/equip.svg",
  "assets/icons/deck/favorite.svg",
  "assets/icons/deck/preset.svg",
  "assets/icons/deck/reset-loadout.svg",
  "assets/icons/deck/resonance-deck.svg",
  "assets/icons/deck/unequip.svg",
  "assets/icons/modes/classic.svg",
  "assets/icons/modes/gacha.svg",
  "assets/icons/modes/multiplayer.svg",
  "assets/icons/modes/overclock.svg",
  "assets/icons/modes/ranked.svg",
  "assets/icons/modes/rules.svg",
  "assets/icons/modes/song.svg",
  "assets/icons/modes/spam.svg",
  "assets/icons/modes/survival.svg",
  "assets/icons/navigation/account.svg",
  "assets/icons/navigation/achievements.svg",
  "assets/icons/navigation/back.svg",
  "assets/icons/navigation/close.svg",
  "assets/icons/navigation/confirm.svg",
  "assets/icons/navigation/delete-data.svg",
  "assets/icons/navigation/exchange-shop.svg",
  "assets/icons/navigation/exit.svg",
  "assets/icons/navigation/history.svg",
  "assets/icons/navigation/information.svg",
  "assets/icons/navigation/keybind.svg",
  "assets/icons/navigation/language.svg",
  "assets/icons/navigation/ldm.svg",
  "assets/icons/navigation/leaderboard.svg",
  "assets/icons/navigation/lock.svg",
  "assets/icons/navigation/login.svg",
  "assets/icons/navigation/logout.svg",
  "assets/icons/navigation/music-volume.svg",
  "assets/icons/navigation/pause.svg",
  "assets/icons/navigation/register.svg",
  "assets/icons/navigation/restart.svg",
  "assets/icons/navigation/resume.svg",
  "assets/icons/navigation/settings.svg",
  "assets/icons/navigation/sound-effects.svg",
  "assets/icons/navigation/statistics.svg",
  "assets/icons/navigation/theme.svg",
  "assets/icons/navigation/tutorial.svg",
  "assets/icons/navigation/unlocked.svg",
  "assets/items/orbit-disc.png",
  "assets/items/pulse-pick.png",
  "assets/items/solar-lyre.png",
  "assets/multiplayer/create-room.svg",
  "assets/multiplayer/custom-room.svg",
  "assets/multiplayer/invite-friend.svg",
  "assets/multiplayer/join-room.svg",
  "assets/multiplayer/local-multiplayer.svg",
  "assets/multiplayer/online-multiplayer.svg",
  "assets/multiplayer/quick-match.svg",
  "assets/multiplayer/ready.svg",
  "assets/multiplayer/spectator.svg",
  "assets/multiplayer/tournament.svg",
  "assets/music-library/audio-preview.svg",
  "assets/music-library/download-song.svg",
  "assets/music-library/downloaded.svg",
  "assets/music-library/full-combo.svg",
  "assets/music-library/music-library.svg",
  "assets/music-library/playlist.svg",
  "assets/music-library/search-song.svg",
  "assets/music-library/shuffle.svg",
  "assets/ranks/demi-god.svg",
  "assets/ranks/maestro.svg",
  "assets/ranks/rhythm-lord.svg",
  "assets/ranks/rising-star.svg",
  "assets/ranks/street-performer.svg",
  "assets/ranks/superstar.svg",
  "assets/ranks/the-eternal-legend.svg",
  "assets/ranks/virtuoso.svg",
  "assets/results/defeat.webp",
  "assets/results/victory.webp",
  "assets/songs/dr-finkelfrackens-cure.webp",
  "assets/songs/isolation.webp",
  "assets/statistics/accuracy.svg",
  "assets/statistics/personal-records.svg",
  "assets/statistics/practice-mode.svg",
  "assets/statistics/replay.svg",
  "assets/statistics/segment-loop.svg",
  "assets/statistics/timing-analysis.svg"
];
const publicFiles = new Set(bundled.map(path=>new URL(path,root).href));
self.addEventListener('install',event=>{
    event.waitUntil((async()=>{
        const cache=await caches.open(key);
        await cache.addAll([...publicFiles].map(url=>new Request(url,{cache:'reload'})));
        await self.skipWaiting();
    })());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
    await Promise.all([1,2,3,4,5,6].map(version=>caches.delete('rhythm-astral:'+root+':'+version)));
    await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
    const request=event.request;
    if(request.method!=='GET')return;
    const url=new URL(request.url);
    if(url.href===root)url.pathname+='RHYTHM%20LEGENDS.HTML';
    url.search='';
    url.pathname=url.pathname.replace(/%27/g,"'");
    if(!publicFiles.has(url.href))return;
    event.respondWith((async()=>{
        const range=/^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range')||'');
        if(!range){
            try{return await fetch(request)}catch{}
        }
            const file=await (await caches.open(key)).match(url.href);
            if(!file)return range?fetch(request):Response.error();
            if(!range)return file;
            const blob=await file.blob(),start=Number(range[1]),end=range[2]?Math.min(blob.size-1,Number(range[2])):blob.size-1;
            if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}});
            return new Response(blob.slice(start,end+1),{status:206,headers:{
                'Content-Type':blob.type,'Content-Length':String(end-start+1),
                'Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+blob.size
            }});
    })());
});
