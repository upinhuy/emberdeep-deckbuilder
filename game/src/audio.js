// Sound: tiny WebAudio bleeps, synthesised in code — no audio files, no
// network. A short blip when a card is played, a low thud when the player
// is hit, a chime on victory.

let ctx = null;

function audioContext() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, dur, type, gainValue) {
  const ac = audioContext();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue || 0.08, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish; a blocked context never stops the game.
  }
}

export function playCardSound() { blip(660, 0.12, 'triangle', 0.09); blip(990, 0.1, 'sine', 0.05); }
export function hitSound() { blip(120, 0.2, 'sawtooth', 0.1); }
export function blockSound() { blip(320, 0.1, 'square', 0.05); }
export function turnSound() { blip(440, 0.08, 'sine', 0.06); }
export function winSound() { blip(523, 0.15, 'triangle', 0.09); setTimeout(() => blip(784, 0.25, 'triangle', 0.09), 140); }
export function loseSound() { blip(220, 0.3, 'sawtooth', 0.08); }
export function clickSound() { blip(520, 0.05, 'sine', 0.04); }
