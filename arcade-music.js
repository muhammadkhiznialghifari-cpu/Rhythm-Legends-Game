// Background loops for modes with time-based, randomly generated notes.
const ARCADE_TRACKS = {
    classic: './music/classic.ogg',
    rank: './music/rank.ogg',
    survival: './music/survival.ogg',
    overclock: './music/overclock.ogg',
    multi: './music/multi.ogg'
};

let arcadeMusic = null;

function stopArcadeMusic() {
    if (!arcadeMusic) return;
    arcadeMusic.pause();
    arcadeMusic.currentTime = 0;
    arcadeMusic = null;
}

function playArcadeMusic() {
    if (!arcadeMusic) return;
    arcadeMusic.play().catch(error => {
        if (arcadeMusic && game.state === 'INGAME') {
            console.warn('Background music could not start', error);
        }
    });
}

function startArcadeMusic() {
    stopArcadeMusic();
    const track = ARCADE_TRACKS[game.mode];
    if (!track) return;
    arcadeMusic = new Audio(track);
    arcadeMusic.loop = true;
    arcadeMusic.volume = 0.22;
    playArcadeMusic();
}

function pauseArcadeMusic() {
    arcadeMusic?.pause();
}
