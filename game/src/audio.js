// Golden Hour Strikers — sound. Every sound is synthesised live with WebAudio:
// no audio files, no network, nothing to download. The ambient crowd is a quiet
// looped filtered-noise bed; the whistle, kick thump and goal cheer are one-shots.
export function createAudio() {
  let ctx = null;
  let master = null;
  let ambient = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  // Called from the first user gesture (click / keypress): browsers only allow
  // audio after interaction, so the ambient bed starts here, not at page load.
  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    startAmbient();
  }

  function startAmbient() {
    if (ambient || !ctx) return;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.value = 0.028;
    // A slow swell so the crowd breathes instead of sitting flat.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
    lfo.start();
    ambient = { src, lfo, gain };
  }

  function whistle(long) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const bursts = long ? [0, 0.35] : [0];
    for (const off of bursts) {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = 2350;
      const vib = ctx.createOscillator();
      vib.frequency.value = 28;
      const vibGain = ctx.createGain();
      vibGain.gain.value = 90;
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0 + off);
      g.gain.exponentialRampToValueAtTime(0.16, t0 + off + 0.03);
      g.gain.setValueAtTime(0.16, t0 + off + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + off + 0.3);
      osc.connect(g);
      g.connect(master);
      osc.start(t0 + off);
      vib.start(t0 + off);
      osc.stop(t0 + off + 0.32);
      vib.stop(t0 + off + 0.32);
    }
  }

  function kick(power) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t0);
    osc.frequency.exponentialRampToValueAtTime(48, t0 + 0.12);
    const g = ctx.createGain();
    const vol = 0.22 + 0.28 * Math.min(1, Math.max(0, power));
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + 0.16);
  }

  function cheer() {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 1.8);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.8);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  }

  function bounce() {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, t0);
    osc.frequency.exponentialRampToValueAtTime(180, t0 + 0.07);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.1, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + 0.1);
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.9;
    return muted;
  }

  return {
    unlock,
    whistle,
    kick,
    cheer,
    bounce,
    toggleMute,
    get muted() { return muted; },
  };
}
