// Choir practice: the practice tools (choir/index.html).
//
//   window.mcChoirTools.metronome   → { start(), stop(), running, bpm, beats, onBeat }
//   window.mcChoirTools.warmup      → { start(), stop(), running, bpm, rounds, setRange(low, high), onNote, onEnd }
//   window.mcChoirTools.drone       → { start(), stop(), running, midi, setMidi(m) }
//   window.mcChoirTools.PARTS       → each voice part's warm-up range (MIDI note numbers)
//   window.mcChoirTools.tapTempo()  → the tempo of the last few taps, or null
//   window.mcChoirTools.noteName(m) / freq(m) / stopAll()
//
// Every sound is made live by the browser's sound engine (Web Audio): no
// recordings. The engine is only woken inside a tap: an iPhone won't let a
// page start sound any other way. Before it wakes, the page asks iOS for
// "playback" sound, so the ring/silent switch doesn't mute the metronome.
//
// Steady timing: a timer is never asked to make a click (timers can run a few
// milliseconds late). Instead a helper wakes every 25 ms and books the clicks
// due in the next 120 ms on the sound engine's own clock, which is exact.
// This is the "lookahead" scheduler.
//
// Phone speakers barely play low notes, so the warm-up and the held note use
// a buzzy tone rich in overtones (a softened sawtooth wave): the ear still
// hears the low pitch from the overtones above it. Headphones are better,
// above all for tenors and basses.
(() => {
  'use strict';

  const LOOKAHEAD = 0.12;   // seconds booked ahead
  const TICK = 25;          // ms between booking rounds
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const noteName = m => `${NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
  const freq = m => 440 * Math.pow(2, (m - 69) / 12);

  // ── The sound engine ─────────────────────────────────────────────────────
  let ctx = null;
  let out = null;
  function engine() {
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older iOS */ }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      out = ctx.createGain();
      out.gain.value = 0.9;
      out.connect(ctx.destination);
    }
    // iOS can leave it 'suspended' or 'interrupted' (a call, another app's sound).
    if (ctx.state !== 'running' && ctx.resume) ctx.resume().catch(() => {});
    return ctx;
  }

  // ── Keep the screen awake while a tool plays ─────────────────────────────
  let lock = null;
  const anyRunning = () => metronome.running || warmup.running || drone.running;
  async function wake() {
    if (lock || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    try {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } catch (e) { lock = null; }
  }
  function sleepIfIdle() {
    if (!anyRunning() && lock) { lock.release().catch(() => {}); lock = null; }
  }
  document.addEventListener('visibilitychange', () => { if (anyRunning()) wake(); });

  // ── A booking loop shared by the metronome and the warm-up ──────────────
  function scheduler(book) {
    let timer = null;
    return {
      start() { this.stop(); const run = () => { book(); timer = setTimeout(run, TICK); }; run(); },
      stop() { clearTimeout(timer); timer = null; },
    };
  }

  // Call fn at the moment `when` (engine time) is heard, for the pictures.
  function at(when, fn) {
    const ms = Math.max(0, (when - ctx.currentTime) * 1000);
    return setTimeout(fn, ms);
  }

  // ── Sounds ───────────────────────────────────────────────────────────────
  function click(when, accent) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = accent ? 1760 : 1100;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(accent ? 0.5 : 0.28, when + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
    o.connect(g).connect(out);
    o.start(when);
    o.stop(when + 0.06);
  }

  // A buzzy voice: sawtooth → a low-pass filter that softens it → volume.
  function voice(midi) {
    const o = ctx.createOscillator();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.value = freq(midi);
    f.type = 'lowpass';
    f.frequency.value = 2400;
    f.Q.value = 0.7;
    g.gain.value = 0.0001;
    o.connect(f).connect(g).connect(out);
    return { o, f, g };
  }
  function note(midi, when, dur) {
    const v = voice(midi);
    const end = when + dur;
    v.g.gain.setValueAtTime(0.0001, when);
    v.g.gain.exponentialRampToValueAtTime(0.22, when + 0.025);
    v.g.gain.setValueAtTime(0.22, Math.max(when + 0.03, end - 0.08));
    v.g.gain.exponentialRampToValueAtTime(0.0001, end);
    v.o.start(when);
    v.o.stop(end + 0.02);
  }

  // ── Metronome ────────────────────────────────────────────────────────────
  // Each tool keeps its own list of pending picture updates, so stopping one
  // never cancels the other's.
  const later = (set, when, fn) => { const t = at(when, () => { set.delete(t); fn(); }); set.add(t); };
  const clearLater = set => { for (const t of set) clearTimeout(t); set.clear(); };

  const metronome = {
    bpm: 72, beats: 4, running: false, onBeat: null,
    _next: 0, _beat: 0, _pics: new Set(),
    _loop: scheduler(() => {
      const m = metronome;
      while (m._next < ctx.currentTime + LOOKAHEAD) {
        const beat = m._beat;
        click(m._next, beat === 0);
        if (m.onBeat) later(m._pics, m._next, () => m.running && m.onBeat(beat));
        m._next += 60 / m.bpm;
        m._beat = (beat + 1) % m.beats;
      }
    }),
    start() {
      if (!engine()) return false;
      this.running = true;
      this._next = ctx.currentTime + 0.08;
      this._beat = 0;
      this._loop.start();
      wake();
      return true;
    },
    stop() { this.running = false; this._loop.stop(); clearLater(this._pics); sleepIfIdle(); },
  };

  // Tap tempo: the average gap between the last few taps.
  let taps = [];
  function tapTempo() {
    const now = performance.now();
    if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
    taps.push(now);
    taps = taps.slice(-5);
    if (taps.length < 2) return null;
    const gaps = taps.slice(1).map((t, i) => t - taps[i]);
    const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    return Math.min(160, Math.max(40, Math.round(60000 / avg)));
  }

  // ── Warm-up ──────────────────────────────────────────────────────────────
  // 1-2-3-4-5-4-3-2-1 of a major scale, a half step higher each round from
  // the part's lowest start to its highest, then back down. Each part starts
  // where that voice is easy (the bass one: A2 up to D3 and back), and the
  // top note of the top round stays well inside the part's range.
  const PATTERN = [0, 2, 4, 5, 7, 5, 4, 2, 0];
  const PARTS = Object.freeze({
    soprano: Object.freeze({ name: 'Soprano', low: 60, high: 65 }), // C4 → F4
    alto: Object.freeze({ name: 'Alto', low: 55, high: 60 }),       // G3 → C4
    tenor: Object.freeze({ name: 'Tenor', low: 48, high: 53 }),     // C3 → F3
    bass: Object.freeze({ name: 'Bass', low: 45, high: 50 }),       // A2 → D3
  });
  const ROUNDS = [];
  function setRange(low, high) {
    ROUNDS.length = 0;
    for (let m = low; m <= high; m++) ROUNDS.push(m);
    for (let m = high - 1; m >= low; m--) ROUNDS.push(m);
  }
  setRange(PARTS.bass.low, PARTS.bass.high);
  // Each round: the nine notes, the last held for two beats, then two beats to breathe.
  const ROUND_BEATS = PATTERN.length + 1 + 2;

  const warmup = {
    bpm: 80, running: false, rounds: ROUNDS, pattern: PATTERN, onNote: null, onEnd: null,
    _queue: [], _i: 0, _pics: new Set(),
    // A new range (a new part) takes effect from the next start.
    setRange(low, high) { if (this.running) this.stop(); setRange(low, high); },
    _loop: scheduler(() => {
      const w = warmup;
      while (w._i < w._queue.length && w._queue[w._i].when < ctx.currentTime + LOOKAHEAD) {
        const ev = w._queue[w._i++];
        if (ev.midi !== undefined) {
          note(ev.midi, ev.when, ev.dur);
          if (w.onNote) later(w._pics, ev.when, () => w.running && w.onNote(ev));
        }
      }
      if (w._i >= w._queue.length) {
        const last = w._queue[w._queue.length - 1];
        w._loop.stop();
        later(w._pics, last.when, () => { if (w.running) { w.running = false; sleepIfIdle(); if (w.onEnd) w.onEnd(); } });
      }
    }),
    start(fromRound = 0) {
      if (!engine()) return false;
      const beat = 60 / this.bpm;
      let t = ctx.currentTime + 0.12;
      this._queue = [];
      ROUNDS.slice(fromRound).forEach((root, k) => {
        const round = fromRound + k;
        PATTERN.forEach((step, n) => {
          const long = n === PATTERN.length - 1;
          this._queue.push({ when: t, dur: beat * (long ? 2 : 1) * 0.92, midi: root + step, round, n, root });
          t += beat * (long ? 2 : 1);
        });
        t += beat * 2;
      });
      this._queue.push({ when: t, end: true });
      this._i = 0;
      this.running = true;
      this._loop.start();
      wake();
      return true;
    },
    stop() { this.running = false; this._loop.stop(); clearLater(this._pics); sleepIfIdle(); },
  };

  // ── Held note (drone) ────────────────────────────────────────────────────
  const LOWEST = 36; // C2
  const drone = {
    midi: 45, running: false, _v: null,
    setMidi(m) {
      this.midi = Math.min(LOWEST + 43, Math.max(LOWEST, m)); // C2 to G5
      if (this._v && ctx) this._v.o.frequency.setTargetAtTime(freq(this.midi), ctx.currentTime, 0.03);
      return this.midi;
    },
    start() {
      if (!engine()) return false;
      if (this._v) return true;
      this._v = voice(this.midi);
      const now = ctx.currentTime;
      this._v.g.gain.setValueAtTime(0.0001, now);
      this._v.g.gain.exponentialRampToValueAtTime(0.2, now + 0.08);
      this._v.o.start(now);
      this.running = true;
      wake();
      return true;
    },
    stop() {
      const v = this._v;
      this._v = null;
      this.running = false;
      if (v && ctx) {
        const now = ctx.currentTime;
        v.g.gain.cancelScheduledValues(now);
        v.g.gain.setValueAtTime(Math.max(v.g.gain.value, 0.0001), now);
        v.g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        v.o.stop(now + 0.15);
      }
      sleepIfIdle();
    },
  };

  function stopAll() {
    metronome.stop();
    warmup.stop();
    drone.stop();
  }
  window.addEventListener('pagehide', stopAll);

  window.mcChoirTools = { metronome, warmup, drone, PARTS, tapTempo, noteName, freq, stopAll, ROUND_BEATS };
})();
