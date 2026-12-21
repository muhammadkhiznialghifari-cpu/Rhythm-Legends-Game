# Rhythm Legends

Rhythm Legends is a browser rhythm game built with HTML, CSS and JavaScript.

## Website

The GitHub Pages entry point is `index.html`, which opens `RHYTHM LEGENDS.HTML`.
The website address after Pages is enabled is:

https://muhammadkhiznialghifari-cpu.github.io/Rhythm-Legends-Game/

GitHub Pages should publish from the `main` branch, folder `/ (root)`.
The `.nojekyll` file lets Pages serve the files directly.

## Run locally

Open `RHYTHM LEGENDS.HTML` in a browser, or use the included local server from PowerShell:

```powershell
node local-server.js
```

Then open http://127.0.0.1:8000/.

## Included files

- `RHYTHM LEGENDS.HTML` contains the game.
- `song-mode.js` plays Isolation with 850 notes on Elite or 1,150 notes on Insane, including regular, hold, Golden, Diamond, Cosmic and Ultra Rare notes. Elite has 150 two-key hits and 75 holds. Insane has 225 two-key hits and 100 holds. Lanes are randomized each round. Choose a miss limit of 25, 40, 70 or 130 after selecting a difficulty. An interrupted audio engine pauses gameplay. Use the local server or GitHub Pages to load audio.
- `PETA_ISOLATION.md` records the applied sections, note counts and implementation choices.
- `RENCANA_LAGU_DAN_IKON.md` records future song work and icon analysis. No icon redesign has been implemented.
- `PANDUAN_PENILAIAN_ISOLATION.md` provides a timestamp worksheet for manual speed, density and musical timing feedback.
- `HANDOFF_AI_SONG_MODE.md` is the Indonesian handoff for another AI working on musical timing. Send it together with the audio and source code, or use the public repository links inside it.
- `responsive-game.css` adapts rhythm lanes and the HUD to narrow screens. Song Mode rules are included in the Rules menu in all three languages.
- Key Settings saves separate keyboard layouts for 2, 3 and 4 lanes in this browser. Holds last 300 ms in Song Mode and all arcade modes. Isolation leaves at least 150 ms after each hold before the next input. Hold the key or touch lane until the tail, then release. The Rules menu explains this in Indonesian, English and Japanese.
- `Isolation - Game.opus` is the web audio asset. The local source is `Isolation - Copy.mp3`.

Classic, Ranked, Survival, Overclock and Multiplayer have separate looping background tracks in `music/`. They pause and resume with gameplay and stop on restart, exit, or round end. The notes in these arcade modes remain randomly generated, so their background loops are not fixed beat charts.

All five tracks are listed as CC0 on their source pages. Classic uses [Electronic Music Loop by Rami99](https://opengameart.org/content/electronic-music-loop), Ranked uses [Simple BGM Loop by Theforeshadower](https://opengameart.org/content/simple-bgm-loop), Survival uses “Winter Dust” from [Short Loops Background Music Pack by hernandack](https://opengameart.org/content/short-loops-background-music-pack), and Overclock and Multiplayer use different loops from [Melodic EDM Loops by Fupi](https://opengameart.org/content/melodic-edm-loops).
- `index.html` opens the game from the website root.
- `local-server.js` serves the game locally.
- `tests/` contains isolated regression checks and browser smoke checks.
- `.github/workflows/tests.yml` runs the gameplay/chart checks and Edge browser smoke check for pushes and pull requests to `main`.
- `ANALISIS_RHYTHM_LEGENDS.md` contains the code audit.
- `PERUBAHAN_RHYTHM_LEGENDS.md` records implemented changes and verification.

## Notes

The local account system stores data in the browser. The Firebase values in the HTML are placeholders until an actual project configuration and database rules are added.

Profiles and progress saved on the localhost address are separate from profiles on the published website. Sign up on the website to start a profile there.

## Harmonic Resonance

See [the gameplay and economy guide](HARMONIC_RESONANCE.md). Ranked rounds last 90 seconds. The shop, item pulls and achievements use local account storage. Run `node --test tests/*.test.cjs` to include the million-pull simulation.
