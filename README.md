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
- `song-mode.js` plays Isolation with 559 chart events (A/D/J/L), with speed and breaks following the 14 user-selected song sections. Medium sections have extra pickups and fast sections have more two-key accents. Lanes are randomized each round. Choose a miss limit of 10, 25 or 40. An interrupted audio engine pauses gameplay. Song Mode has no difficulty selector or timing slider. Use the local server or GitHub Pages to load audio.
- `PETA_ISOLATION.md` records the applied sections, note counts and implementation choices.
- `RENCANA_LAGU_DAN_IKON.md` records future song work and icon analysis. No icon redesign has been implemented.
- `PANDUAN_PENILAIAN_ISOLATION.md` provides a timestamp worksheet for manual speed, density and musical timing feedback.
- `HANDOFF_AI_SONG_MODE.md` is the Indonesian handoff for another AI working on musical timing. Send it together with the audio and source code, or use the public repository links inside it.
- `responsive-game.css` adapts rhythm lanes and the HUD to narrow screens. Song Mode rules are included in the Rules menu in all three languages.
- `Isolation - Game.opus` is the web audio asset. The local source is `Isolation - Copy.mp3`.
- `index.html` opens the game from the website root.
- `local-server.js` serves the game locally.
- `tests/` contains isolated regression checks and browser smoke checks.
- `ANALISIS_RHYTHM_LEGENDS.md` contains the code audit.
- `PERUBAHAN_RHYTHM_LEGENDS.md` records implemented changes and verification.

## Notes

The local account system stores data in the browser. The Firebase values in the HTML are placeholders until an actual project configuration and database rules are added.

Profiles and progress saved on the localhost address are separate from profiles on the published website. Sign up on the website to start a profile there.
