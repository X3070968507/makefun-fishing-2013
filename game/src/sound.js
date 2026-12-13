// Tiny synthesized sounds, no audio files: a cast whoosh, splashes, the bite alarm,
// a coin chime for the shop. The context starts on the first user gesture; M mutes.
import {
  EVENT_BITE, EVENT_CAST, EVENT_CATCH, EVENT_COIN, EVENT_DAY_END,
  EVENT_ESCAPE, EVENT_HOOK, EVENT_NIBBLE, EVENT_SNAP, EVENT_SPLASH,
} from './world.js';

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try { context = new (window.AudioContext || window.webkitAudioContext)(); } catch { context = null; }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, seconds, type = 'sine', gain = 0.12, slideTo = null) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  function splash(big) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const length = Math.floor(ctx.sampleRate * (big ? 0.4 : 0.22));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = big ? 900 : 1400;
    const amp = ctx.createGain();
    amp.gain.value = big ? 0.25 : 0.14;
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start();
  }

  return {
    toggleMute() { muted = !muted; return muted; },
    play(events) {
      if (!events) return;
      if (events & EVENT_CAST) tone(320, 0.35, 'sine', 0.06, 90);
      if (events & EVENT_SPLASH) splash(false);
      if (events & EVENT_NIBBLE) tone(660, 0.09, 'sine', 0.07);
      if (events & EVENT_BITE) { tone(880, 0.14, 'square', 0.09); tone(1174, 0.2, 'square', 0.09); splash(true); }
      if (events & EVENT_HOOK) { tone(196, 0.3, 'triangle', 0.16, 392); splash(true); }
      if (events & EVENT_CATCH) { splash(true); tone(523, 0.16, 'triangle', 0.14); tone(784, 0.28, 'triangle', 0.14); }
      if (events & EVENT_ESCAPE) tone(392, 0.35, 'sine', 0.1, 164);
      if (events & EVENT_SNAP) tone(1400, 0.12, 'sawtooth', 0.1, 220);
      if (events & EVENT_COIN) { tone(988, 0.1, 'square', 0.07); tone(1318, 0.18, 'square', 0.07); }
      if (events & EVENT_DAY_END) tone(440, 0.7, 'triangle', 0.12, 330);
    },
  };
}
