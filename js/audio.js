/* All sound is synthesised with WebAudio: no audio files. */
(function () {
  'use strict';
  let ctx = null, master = null, noiseBuf = null, muted = false;
  let nextBeat = 0, beat = 0;
  const BASS = [98, 123.5, 146.8, 164.8, 174.6, 164.8, 146.8, 123.5, 130.8, 164.8, 196, 220, 146.8, 138.6, 130.8, 110];

  /* Must be called from a user gesture; safe to call repeatedly. */
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.6;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      roomTone();
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
  }

  function ready() { return ctx && ctx.state === 'running' && !muted; }

  function envelope(t, peak, dur, attack) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(master);
    return g;
  }
  function tone(freq, dur, o = {}) {
    const t = o.at ?? ctx.currentTime + (o.delay || 0);
    const osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    osc.connect(envelope(t, o.gain || 0.2, dur, o.attack || 0.005));
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  function noise(dur, o = {}) {
    const t = o.at ?? ctx.currentTime + (o.delay || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.frequency.setValueAtTime(o.freq || 1500, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    f.Q.value = o.q || 1;
    src.connect(f);
    f.connect(envelope(t, o.gain || 0.2, dur, o.attack || 0.004));
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  function roomTone() {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 260;
    const g = ctx.createGain();
    g.gain.value = 0.035;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
  }

  const fx = {
    drink(combo) {
      tone(1900, 0.09, { gain: 0.1, type: 'triangle' });
      for (let i = 0; i < 2; i++) tone(190 + i * 40, 0.09, { to: 330 + i * 50, delay: 0.07 + i * 0.1, gain: 0.3 });
      tone(440 * Math.pow(2, Math.min(combo, 24) / 24), 0.12, { gain: 0.08, type: 'triangle', delay: 0.02 });
    },
    perfect() {
      tone(1318.5, 0.28, { gain: 0.13, type: 'triangle' });
      tone(1975.5, 0.4, { gain: 0.11, type: 'triangle', delay: 0.06 });
    },
    levelUp() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, { gain: 0.1, type: 'triangle', delay: 0.1 + i * 0.06 })); },
    whiff() { noise(0.12, { freq: 900, to: 300, gain: 0.14 }); },
    miss() { tone(220, 0.25, { to: 120, gain: 0.16, type: 'triangle' }); },
    smash() {
      noise(0.3, { filter: 'highpass', freq: 2500, gain: 0.14 });
      [2100, 2900, 3700].forEach((f, i) => tone(f, 0.12, { gain: 0.04, delay: i * 0.035 }));
    },
    death() {
      tone(300, 0.7, { to: 60, gain: 0.25, type: 'sawtooth' });
      noise(0.5, { freq: 500, to: 120, gain: 0.3, delay: 0.1 });
      tone(75, 0.4, { to: 40, gain: 0.6, delay: 0.75 });
      noise(0.2, { filter: 'lowpass', freq: 300, gain: 0.5, delay: 0.75 });
    },
    life() { [659, 880, 1109, 1319].forEach((f, i) => tone(f, 0.35, { gain: 0.14, type: 'triangle', delay: 0.15 + i * 0.07 })); },
    closed() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.32, { gain: 0.16, type: 'triangle', delay: 0.15 + i * 0.17 })); },
    start() {
      tone(1568, 0.9, { gain: 0.14 });
      tone(3136, 0.6, { gain: 0.05 });
    }
  };
  function play(name, arg) { if (ready()) fx[name](arg); }

  /* Walking bass and brushes; call every frame. intensity 0..1 raises the tempo. */
  function music(intensity) {
    if (!ready()) return;
    const now = ctx.currentTime;
    if (nextBeat < now - 0.2) nextBeat = now + 0.05;
    while (nextBeat < now + 0.12) {
      const len = 0.46 - 0.16 * intensity;
      tone(BASS[beat % BASS.length] / 2, len * 0.95, { at: nextBeat, gain: 0.3, type: 'triangle', attack: 0.012 });
      if (beat % 2) {
        noise(0.07, { at: nextBeat, filter: 'highpass', freq: 6000, gain: 0.05 });
        noise(0.04, { at: nextBeat + len * 0.66, filter: 'highpass', freq: 7000, gain: 0.03 });
      }
      nextBeat += len;
      beat++;
    }
  }

  function setMuted(m) {
    muted = m;
    if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.6, ctx.currentTime, 0.015);
  }
  function suspend() { if (ctx) ctx.suspend().catch(() => {}); }

  window.LCAudio = { unlock, play, music, setMuted, suspend, isMuted: () => muted };
})();
