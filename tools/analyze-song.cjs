const { spawn } = require('node:child_process');
const path = require('node:path');

const ffmpeg = 'C:\\Program Files\\EaseUS\\EaseUS Data Recovery Wizard\\VideoViewer\\ffmpeg.exe';
const file = path.resolve(process.argv[2] || 'Isolation - Copy.mp3');
const sampleRate = 11025;
const hop = 220;
const processAudio = spawn(ffmpeg, ['-v', 'error', '-i', file, '-vn', '-ac', '1', '-ar', String(sampleRate), '-f', 's16le', '-']);
const energies = [];
let carry = Buffer.alloc(0), sum = 0, count = 0;
processAudio.stdout.on('data', chunk => {
  const data = carry.length ? Buffer.concat([carry, chunk]) : chunk;
  const bytes = data.length - data.length % 2;
  for (let i = 0; i < bytes; i += 2) {
    const value = data.readInt16LE(i) / 32768;
    sum += value * value;
    if (++count === hop) { energies.push(Math.sqrt(sum / hop)); count = 0; sum = 0; }
  }
  carry = data.subarray(bytes);
});
processAudio.on('close', code => {
  if (code) throw new Error(`ffmpeg failed: ${code}`);
  const frameSeconds = hop / sampleRate;
  // Energy rise is a rough onset proxy; local average removes slow loudness changes.
  const novelty = energies.map((e, i) => Math.max(0, e - (energies[Math.max(0, i - 2)] || 0)));
  const smooth = novelty.map((_, i) => {
    let value = 0;
    for (let j = Math.max(0, i - 2); j <= Math.min(novelty.length - 1, i + 2); j++) value += novelty[j];
    return value / 5;
  });
  const scores = [];
  for (let bpm = 60; bpm <= 200; bpm += 0.25) {
    const lag = 60 / bpm / frameSeconds;
    let score = 0;
    for (let i = 0; i + lag + 1 < smooth.length; i++) {
      const j = Math.floor(i + lag), frac = i + lag - j;
      score += smooth[i] * (smooth[j] * (1 - frac) + smooth[j + 1] * frac);
    }
    scores.push({ bpm, score });
  }
  scores.sort((a, b) => b.score - a.score);
  const candidates = [];
  for (const row of scores) if (candidates.every(x => Math.abs(x.bpm - row.bpm) > 3)) candidates.push(row);
  const top = candidates.slice(0, 8).map(x => ({ bpm: x.bpm, relative: +(x.score / scores[0].score).toFixed(3) }));
  const phaseChecks = [];
  for (const start of [20, 60, 100, 140, 170]) {
    const period = 0.6;
    let best = { phase: 0, score: -Infinity };
    for (let phase = 0; phase < period; phase += 0.01) {
      let score = 0;
      for (let t = start + phase; t < start + 20; t += period) {
        const i = Math.round(t / frameSeconds);
        for (let j = -2; j <= 2; j++) score += smooth[i + j] || 0;
      }
      if (score > best.score) best = { phase: +phase.toFixed(2), score };
    }
    phaseChecks.push({ section: start, phase: best.phase });
  }
  const perSection = [];
  for (let start = 0; start < energies.length * frameSeconds; start += 10) {
    const slice = energies.slice(Math.floor(start / frameSeconds), Math.floor((start + 10) / frameSeconds));
    perSection.push({ start: +start.toFixed(1), rms: +Math.sqrt(slice.reduce((a, b) => a + b * b, 0) / Math.max(1, slice.length)).toFixed(4) });
  }
  const peaks = [];
  for (let i = 2; i < smooth.length - 2; i++) {
    if (smooth[i] > smooth[i - 1] && smooth[i] >= smooth[i + 1] && smooth[i] > 0.012) peaks.push({ t: +(i * frameSeconds).toFixed(3), strength: +smooth[i].toFixed(3) });
  }
  console.log(JSON.stringify({ duration: +(energies.length * frameSeconds).toFixed(3), bpmCandidates: top, phaseChecks, sections: perSection, firstPeaks: peaks.filter(x => x.t < 20).slice(0, 70), peakCount: peaks.length }, null, 2));
});
