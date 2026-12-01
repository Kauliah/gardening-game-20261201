// Sunpatch Garden — sound: a tiny WebAudio synth for effects and music.
// One file, one job: every beep, splash and note comes from here. No audio
// files, no network — the browser synthesises it all, so the game stays
// a folder of static files.

let ctx = null;
let musicTimer = null;
let musicStep = 0;

// A calm pentatonic walk for the garden, one soft pluck per beat.
const MELODY = [523, 587, 659, 784, 880, 784, 659, 587, 440, 523, 659, 784, 659, 523, 440, 392];
const BASS = [131, 131, 175, 196, 175, 131, 110, 131];

function audioCtx() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  return ctx;
}

function tone(freq, when, dur, type, gain, slideTo) {
  const ac = audioCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + when);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + when + dur);
  g.gain.setValueAtTime(0.0001, ac.currentTime + when);
  g.gain.exponentialRampToValueAtTime(gain, ac.currentTime + when + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + when);
  osc.stop(ac.currentTime + when + dur + 0.05);
}

export function ensureAudio() {
  const ac = audioCtx();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

export function sfx(name, muted) {
  if (muted) return;
  ensureAudio();
  switch (name) {
    case 'till':
      tone(180, 0, 0.12, 'triangle', 0.12, 90);
      break;
    case 'plant':
      tone(520, 0, 0.14, 'sine', 0.16, 780);
      tone(780, 0.06, 0.16, 'sine', 0.12);
      break;
    case 'water':
      tone(900, 0, 0.25, 'sine', 0.08, 320);
      tone(640, 0.05, 0.22, 'sine', 0.06, 280);
      break;
    case 'harvest':
      tone(660, 0, 0.12, 'sine', 0.16);
      tone(880, 0.08, 0.14, 'sine', 0.16);
      tone(1320, 0.16, 0.2, 'sine', 0.12);
      break;
    case 'coin':
      tone(988, 0, 0.1, 'square', 0.06);
      tone(1319, 0.07, 0.18, 'square', 0.05);
      break;
    case 'buy':
      tone(440, 0, 0.1, 'triangle', 0.12);
      tone(554, 0.08, 0.14, 'triangle', 0.12);
      break;
    case 'error':
      tone(220, 0, 0.18, 'sawtooth', 0.05, 160);
      break;
    case 'day':
      tone(523, 0, 0.3, 'sine', 0.12);
      tone(659, 0.12, 0.3, 'sine', 0.12);
      tone(784, 0.24, 0.4, 'sine', 0.12);
      break;
    case 'festival':
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.3, 'sine', 0.12));
      break;
    default:
      break;
  }
}

export function startMusic(muted) {
  stopMusic();
  if (muted) return;
  ensureAudio();
  musicStep = 0;
  musicTimer = window.setInterval(() => {
    const ac = audioCtx();
    if (!ac || ac.state !== 'running') return;
    const note = MELODY[musicStep % MELODY.length];
    const bass = BASS[Math.floor(musicStep / 2) % BASS.length];
    tone(note, 0, 0.5, 'sine', 0.045);
    if (musicStep % 2 === 0) tone(bass, 0, 0.9, 'triangle', 0.035);
    musicStep += 1;
  }, 420);
}

export function stopMusic() {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}
