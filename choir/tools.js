// Cantate: the metronome (choir/index.html).
//
//   window.mcChoirTools.metronome   → { start(), stop(), running, bpm, beats, onBeat }
//   window.mcChoirTools.tapTempo()  → the tempo of the last few taps, or null
//   window.mcChoirTools.stopAll()
//
// Every click is made live by the browser's sound engine (Web Audio): no
// recordings. The engine is only woken inside a tap: an iPhone won't let a
// page start sound any other way. Before it wakes, the page asks iOS for
// "playback" sound, so the ring/silent switch doesn't mute the metronome.
//
// Steady timing: a timer is never asked to make a click (timers can run a few
// milliseconds late). Instead a helper wakes every 25 ms and books the clicks
// due in the next 120 ms on the sound engine's own clock, which is exact.
// This is the "lookahead" scheduler.
//
// (Until AB#190 this file also held a singing warm-up and a held note, on a
// Voice tab. They were taken out to keep the page to the songs; git history
// has them.)
(() => {
  'use strict';

  const LOOKAHEAD = 0.12;   // seconds booked ahead
  const TICK = 25;          // ms between booking rounds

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

  // ── Keep the screen awake while the metronome plays ─────────────────────────────
  let lock = null;
  const anyRunning = () => metronome.running;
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

  // ── The booking loop ─────────────────────────────────────────────────────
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

  // ── Metronome ────────────────────────────────────────────────────────────
  // The beat's pictures wait in a list of their own, cleared on stop.
  const later = (set, when, fn) => { const t = at(when, () => { set.delete(t); fn(); }); set.add(t); };
  const clearLater = set => { for (const t of set) clearTimeout(t); set.clear(); };

  const metronome = {
    bpm: 72, beats: 4, running: false, onBeat: null,
    _next: 0, _beat: 0, _pics: new Set(),
    _loop: scheduler(() => {
      const m = metronome;
      // The page was asleep (another app, a locked phone): the beats it missed
      // are let go, not all sounded at once, and the count goes on.
      while (m._next < ctx.currentTime) { m._next += 60 / m.bpm; m._beat = (m._beat + 1) % m.beats; }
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

  function stopAll() {
    metronome.stop();
  }
  window.addEventListener('pagehide', stopAll);

  window.mcChoirTools = { metronome, tapTempo, stopAll };
})();
