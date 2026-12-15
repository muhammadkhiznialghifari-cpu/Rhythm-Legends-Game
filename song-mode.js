// Isolation: experimental chart generated from audio onsets, using one audio clock.
let songBuffer, songAudio, songSource, songGain, songFrame, songStart = 0, songOffset = 0;
let songChart = [], songIndex = 0, songActive = [], songPreparing = false;
const songLead = 2;
function songTime() { return songSource ? songOffset + songAudio.currentTime - songStart : songOffset; }
async function showSongSetup() {
    if (songPreparing) return;
    showMenu(`<h1>🎵 SONG MODE</h1><h2>Isolation</h2><p>Chart beta · 4 keys · A D J L</p><p>${currentLang === 'id' ? 'Pola dibuat dari lonjakan audio. Ketepatan musikal masih perlu penyempurnaan.' : 'Audio onset chart. Musical timing is experimental.'}</p><button class="btn btn-blue" onclick="prepareSong()">${currentLang === 'id' ? 'SIAPKAN LAGU' : 'PREPARE SONG'}</button><p id="song-status"></p>`);
}
function makeSongChart(buffer) {
    const channels = Array.from({length: buffer.numberOfChannels}, (_, i) => buffer.getChannelData(i));
    const hop = Math.round(buffer.sampleRate * 0.01), energy = [];
    for (let i = 0; i < buffer.length; i += hop) {
        let sum = 0;
        for (let j = i; j < Math.min(i + hop, buffer.length); j++) {
            let sample = 0; for (const data of channels) sample += data[j] / channels.length;
            sum += sample * sample;
        }
        energy.push(Math.sqrt(sum / hop));
    }
    const rises = energy.map((x, i) => Math.max(0, x - (energy[Math.max(0, i - 2)] || 0)));
    const notes = []; let last = -1;
    for (let i = 200; i < rises.length - 30; i++) {
        const t = i * hop / buffer.sampleRate;
        const local = rises.slice(Math.max(0, i - 50), i + 51);
        const mean = local.reduce((a, b) => a + b, 0) / local.length;
        if (t - last < 0.42 || rises[i] < Math.max(0.018, mean * 2.1) || rises[i] < rises[i - 1] || rises[i] <= rises[i + 1]) continue;
        notes.push({time: t, key: ['A','D','J','L'][(notes.length * 3 + Math.floor(t / 8)) % 4]}); last = t;
    }
    return notes;
}
async function prepareSong() {
    if (songPreparing) return;
    songPreparing = true;
    const status = document.getElementById('song-status');
    status.textContent = 'Loading audio…';
    try {
        songAudio ??= new (window.AudioContext || window.webkitAudioContext)();
        await songAudio.resume();
        if (!songBuffer) {
            const response = await fetch('./Isolation%20-%20Game.opus');
            if (!response.ok) throw Error('Audio HTTP ' + response.status);
            songBuffer = await songAudio.decodeAudioData(await response.arrayBuffer());
            songChart = makeSongChart(songBuffer);
        }
        if (!songChart.length) throw Error('No chart notes detected');
        if (!status.isConnected) return;
        game.mode = 'song'; game.lanes = 4; game.difficulty = 'DEBUT';
        game.duration = Math.ceil(songBuffer.duration + songLead); game.timeLeft = game.duration;
        game.isEndless = false; game.dynamicDifficulty = false; game.maxMiss = 999999;
        showMenu(`<h1>Isolation</h1><p>${songChart.length} notes · ${Math.round(songBuffer.duration)}s · Chart beta</p><button class="btn btn-blue" onclick="startGameplaySession()">PLAY</button>`);
    } catch (error) { if (status.isConnected) status.textContent = 'Audio gagal dimuat: ' + error.message; }
    finally { songPreparing = false; }
}
function stopSongPlayback() {
    cancelAnimationFrame(songFrame);
    if (songSource) { songSource.stop(); songSource.disconnect(); songSource = null; }
    if (songGain) { songGain.disconnect(); songGain = null; }
    songOffset = 0; songIndex = 0; songActive = [];
}
function startSongSource() {
    songSource = songAudio.createBufferSource(); songSource.buffer = songBuffer;
    songGain = songAudio.createGain(); songGain.gain.value = 0.65;
    songSource.connect(songGain); songGain.connect(songAudio.destination);
    songStart = songAudio.currentTime;
    if (songOffset < songLead) songSource.start(songStart + songLead - songOffset, 0);
    else songSource.start(songStart, Math.min(songBuffer.duration, songOffset - songLead));
}
function startSongPlayback() {
    stopSongPlayback(); startSongSource();
    const session = game.sessionId;
    function frame() {
        if (game.mode !== 'song' || game.state !== 'INGAME' || session !== game.sessionId) return;
        if (!game.isPaused) {
            const now = songTime(), target = innerHeight - 120;
            game.timeLeft = Math.max(0, Math.ceil(songLead + songBuffer.duration - now));
            game.elapsedTime = Math.floor(now);
            document.getElementById('timer-display').textContent = formatClock(game.timeLeft);
            while (songIndex < songChart.length && songChart[songIndex].time <= now) {
                const entry = songChart[songIndex++], node = document.createElement('div');
                node.className = 'note'; node.style.cssText = 'top:0;background:var(--neon-blue);';
                document.getElementById('l-' + entry.key).appendChild(node);
                songActive.push({...entry, time: entry.time + songLead, node});
            }
            songActive = songActive.filter(entry => {
                if (!entry.node.isConnected) return false;
                const delta = entry.time - now;
                entry.node.laneTop = target - delta / songLead * (target + 50);
                entry.node.style.transform = `translateY(${entry.node.laneTop}px)`;
                if (delta < -0.14) { entry.node.remove(); recordPlayerMiss('p1', 1); showFeedback('MISS'); updateHUD(); return false; }
                return true;
            });
            updateIngameTimerBar();
            if (now >= songLead + songBuffer.duration && !songActive.length) { endGame('finished'); return; }
        }
        songFrame = requestAnimationFrame(frame);
    }
    songFrame = requestAnimationFrame(frame);
}
function pauseSongPlayback(pause) {
    if (pause && songSource) { songOffset = songTime(); songSource.stop(); songSource.disconnect(); songSource = null; songGain.disconnect(); songGain = null; }
    else if (!pause && !songSource) { songAudio.resume().catch(() => {}); startSongSource(); }
}
function hitSongNote(key) {
    const now = songTime();
    const closest = songActive.filter(x => x.key === key && x.node.isConnected).sort((a,b) => Math.abs(a.time-now)-Math.abs(b.time-now))[0];
    const delta = closest ? Math.abs(closest.time - now) : Infinity;
    if (delta <= 0.14) { recordPlayerHit('p1', delta <= 0.06 ? 'perfect' : 'good', delta <= 0.06 ? 1000 : 500); showFeedback(delta <= 0.06 ? 'PERFECT' : 'GOOD'); closest.node.remove(); }
    else applyGhostHitPenalty(key);
    updateHUD();
}
const arcadeSpawnNotes = spawnNotes, arcadeStartTimer = startTimer, arcadeStop = stopGameplayActivity, arcadePause = togglePause, arcadeKey = handleGameplayKeyDown;
spawnNotes = function() { if (game.mode === 'song') startSongPlayback(); else arcadeSpawnNotes(); };
startTimer = function() { if (game.mode !== 'song') arcadeStartTimer(); };
stopGameplayActivity = function() { stopSongPlayback(); arcadeStop(); };
togglePause = function() { if (game.mode === 'song' && game.state === 'INGAME') pauseSongPlayback(!game.isPaused); arcadePause(); };
handleGameplayKeyDown = function(e) {
    const key = e.key.toUpperCase();
    if (game.mode !== 'song' || game.state !== 'INGAME' || !['A','D','J','L'].includes(key)) return arcadeKey(e);
    if (game.isPaused || e.repeat || e.ctrlKey || e.altKey || e.metaKey || game.pressedKeys.has(key)) return;
    game.pressedKeys.add(key); hitSongNote(key);
};
window.addEventListener('keydown', e => {
    if (game.mode === 'song' && game.state === 'INGAME' && ['A','D','J','L'].includes(e.key.toUpperCase())) { e.stopImmediatePropagation(); handleGameplayKeyDown(e); }
}, true);
