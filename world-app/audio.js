// The garden's voice, woven from nothing: no sound files, only WebAudio
// oscillators and filtered noise shaped live — wind moving in slow gusts,
// the river heard as a low soft brook near its banks, birdsong scattered
// through the day (hushed while rain falls), a soft patter when the shower
// passes over, the hum of bees near their beds of blossom, crickets after
// dark in short phrases (never a drone), and a quiet chime of reverence
// near the sacred trees — and in heaven (AB#106), none of the garden's sounds
// at all, only a soft held chord, harps under his steps, and the multitude's
// Alleluia when his prayer has risen (v33). Everything passes through one mellowing low-pass,
// so nothing in Eden ever hisses or bites. The garden sounds by default (like
// Camino); the corner toggle mutes it, and that choice is saved under the
// same key Camino uses, so muting in one mutes the other.

import { clamp, smoothstep } from './util.js';
import { riverEdgeDist } from './scenes/terrain.js';
import { BEE_PATCHES } from './scenes/creatures.js';
import { SPRING_POS } from './scenes/spring.js';

const PREF_KEY = 'camino_sound';

export function createAmbience() {
  const AC = window.AudioContext || window.webkitAudioContext;
  let supported = typeof AC === 'function';
  // On by default; only an explicit, persisted "off" (shared with Camino) mutes it.
  let muted = false;
  try { muted = localStorage.getItem(PREF_KEY) === 'off'; } catch (_) { /* private mode etc. */ }

  let ctx = null;
  let master = null;
  let refs = null;        // live gain nodes the update loop steers
  let acc = 0;            // update throttle — audio params need ~4Hz, not 60
  let birdIn = 2.0;       // seconds until the next possible chirp
  let cricketIn = 1.5;    // seconds until the next possible cricket phrase
  let lowIn = 10.0;       // seconds until the next possible lowing
  let doveIn = 6.0;       // seconds until the next possible turtledove coo
  let clapIn = 1.0;       // seconds until the trees may next clap their hands
  let night = 0;

  // ── The toggle: a small pill in the world's corner ──
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sound' + (muted ? ' sound--off' : '');
  btn.setAttribute('aria-label', 'Toggle sound');
  btn.setAttribute('aria-pressed', String(!muted));
  btn.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M4 9.5v5h3.2L12 19V5L7.2 9.5H4Z"/>' +
    '<path class="wave" d="M15 9.6a4 4 0 0 1 0 4.8"/>' +
    '<path class="wave" d="M17.6 7.4a7 7 0 0 1 0 9.2"/>' +
    '<path class="slash" d="M15 9l6 6M21 9l-6 6"/>' +
    '</svg>';
  document.body.appendChild(btn);
  // "On" but not actually sounding (the phone hasn't allowed audio yet, or
  // iOS parked it): the toggle says so, and a tap on it wakes the sound
  // instead of muting it.
  // The tap's own touchend/pointerup already wakes the audio before `click`
  // arrives, so judge "was it waiting?" from the moment the press began.
  let pressedWhileWaiting = false;
  const notePress = () => { pressedWhileWaiting = !muted && !running(); };
  btn.addEventListener('pointerdown', notePress);
  btn.addEventListener('touchstart', notePress, { passive: true });
  btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') notePress(); });
  btn.addEventListener('click', () => {
    const wasWaiting = pressedWhileWaiting || (!muted && !running());
    pressedWhileWaiting = false;
    if (wasWaiting) { ensureStarted(); return; }
    setMuted(!muted);
  });
  function running() { return !!(ctx && ctx.state === 'running'); }
  function syncButton() {
    const waiting = !muted && supported && !running();
    btn.classList.toggle('sound--waiting', waiting);
    btn.setAttribute('aria-label', waiting ? 'Tap to turn sound on' : 'Toggle sound');
  }

  function noiseBuffer(shape) {
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (shape === 'deep') {          // brown-ish, for wind
        b0 = (b0 + 0.02 * w) / 1.02;
        d[i] = b0 * 3.5;
      } else if (shape === 'rain') {   // lighter, with a soft patter of hiss
        b0 = 0.96 * b0 + w * 0.08;
        d[i] = b0 * 1.4 + w * 0.22;
      } else {                          // deep-brushed brown, for gentle water
        b0 = 0.99 * b0 + w * 0.02;
        b1 = 0.8 * b1 + w * 0.25;
        d[i] = b0 * 2.2 + b1 * 0.5 + w * 0.02;
      }
    }
    return buf;
  }

  function loopNoise(buf) {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.start();
    return src;
  }

  function buildGraph() {
    master = ctx.createGain();
    master.gain.value = 0;
    // One mellowing low-pass over everything: the air of the garden.
    const air = ctx.createBiquadFilter();
    air.type = 'lowpass';
    air.frequency.value = 5600;
    air.Q.value = 0.4;
    master.connect(air);
    air.connect(ctx.destination);

    // Wind: deep noise through a low-pass whose cutoff and level breathe
    // together on one slow LFO — gusts, not a steady hiss.
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 0.4;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.045;
    loopNoise(noiseBuffer('deep')).connect(windFilter);
    windFilter.connect(windGain).connect(master);
    const gust = ctx.createOscillator();
    gust.frequency.value = 0.06;
    const gustToFreq = ctx.createGain();
    gustToFreq.gain.value = 90;
    gust.connect(gustToFreq).connect(windFilter.frequency);
    const gustToGain = ctx.createGain();
    gustToGain.gain.value = 0.012;
    gust.connect(gustToGain).connect(windGain.gain);
    gust.start();

    // The river: a low brook, not a hiss — dark water-noise kept under a
    // gentle low-pass, its cutoff swaying slowly so the flow murmurs. Its
    // level is set each update from the walker's true distance to the
    // water's edge — the same riverEdgeDist the terrain is carved with.
    const waterLP = ctx.createBiquadFilter();
    waterLP.type = 'lowpass';
    waterLP.frequency.value = 460;
    waterLP.Q.value = 0.7;
    const waterGain = ctx.createGain();
    waterGain.gain.value = 0;
    loopNoise(noiseBuffer('water')).connect(waterLP);
    waterLP.connect(waterGain).connect(master);
    const lap = ctx.createOscillator();
    lap.frequency.value = 0.32;
    const lapAmt = ctx.createGain();
    lapAmt.gain.value = 110;
    lap.connect(lapAmt).connect(waterLP.frequency);
    lap.start();

    // Rain: a soft patter, brighter than the brook but kept gentle under
    // its own low-pass; its level simply follows the sky's shower.
    const rainLP = ctx.createBiquadFilter();
    rainLP.type = 'lowpass';
    rainLP.frequency.value = 2300;
    rainLP.Q.value = 0.4;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    loopNoise(noiseBuffer('rain')).connect(rainLP);
    rainLP.connect(rainGain).connect(master);

    // The bees: one soft triangle hum with a slow wobble, heard only near
    // their two beds of blossom, by day, and never above a murmur.
    const beeLP = ctx.createBiquadFilter();
    beeLP.type = 'lowpass';
    beeLP.frequency.value = 700;
    beeLP.Q.value = 0.5;
    const beeGain = ctx.createGain();
    beeGain.gain.value = 0;
    const bee = ctx.createOscillator();
    bee.type = 'triangle';
    bee.frequency.value = 172;
    const beeWobble = ctx.createOscillator();
    beeWobble.frequency.value = 5.7;
    const beeWobbleAmt = ctx.createGain();
    beeWobbleAmt.gain.value = 9;
    beeWobble.connect(beeWobbleAmt).connect(bee.frequency);
    bee.connect(beeLP);
    beeLP.connect(beeGain).connect(master);
    bee.start();
    beeWobble.start();

    // The spring's first murmur (Genesis 2:10): brighter than the river's
    // low brook, heard only right where the water is first found rising.
    const springBP = ctx.createBiquadFilter();
    springBP.type = 'bandpass';
    springBP.frequency.value = 1400;
    springBP.Q.value = 0.8;
    const springGain = ctx.createGain();
    springGain.gain.value = 0;
    loopNoise(noiseBuffer('rain')).connect(springBP);
    springBP.connect(springGain).connect(master);

    // Kept for the one-shot sounds that want a burst of noise of their own:
    // the trees' clapping (a dry rustle) and the thunder (a deep roll).
    const rustleBuf = noiseBuffer('rain');
    const rollBuf = noiseBuffer('deep');

    // The rush of the great flock's wings (v29): a soft breathy band of
    // noise, heard only as the flock wheels close.
    const rushBP = ctx.createBiquadFilter();
    rushBP.type = 'bandpass';
    rushBP.frequency.value = 950;
    rushBP.Q.value = 0.6;
    const rushGain = ctx.createGain();
    rushGain.gain.value = 0;
    loopNoise(noiseBuffer('rain')).connect(rushBP);
    rushBP.connect(rushGain).connect(master);

    refs = { windGain, windFilter, waterGain, rainGain, beeGain, springGain, rushGain, rushBP, rustleBuf, rollBuf };
    master.gain.setTargetAtTime(1, ctx.currentTime, 0.8);
  }

  // One short birdcall: a few quick rising notes, softly panned somewhere.
  // `k` (v44): how loud, 1 as it always was — softer when it is far off.
  function chirp(k = 1) {
    const t0 = ctx.currentTime + 0.02;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const base = 1600 + Math.random() * 1000;
    const notes = 2 + Math.floor(Math.random() * 4);
    g.gain.setValueAtTime(0, t0);
    let tt = t0;
    for (let n = 0; n < notes; n++) {
      const f = base * (1 + (Math.random() - 0.5) * 0.18);
      osc.frequency.setValueAtTime(f, tt);
      osc.frequency.exponentialRampToValueAtTime(f * (1.12 + Math.random() * 0.2), tt + 0.055);
      g.gain.linearRampToValueAtTime(0.032 * k, tt + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0008, tt + 0.1);
      tt += 0.1 + Math.random() * 0.08;
    }
    osc.connect(g);
    if (pan) {
      pan.pan.value = Math.random() * 1.6 - 0.8;
      g.connect(pan).connect(master);
    } else {
      g.connect(master);
    }
    osc.start(t0);
    osc.stop(tt + 0.15);
    osc.onended = () => { osc.disconnect(); g.disconnect(); if (pan) pan.disconnect(); };
  }

  // One cricket phrase: a few soft pulses of one high-but-hushed tone,
  // rounded by its own low-pass and panned into the grass somewhere.
  // Phrases with silences between them — night music, not a constant beep.
  function cricketPhrase() {
    const t0 = ctx.currentTime + 0.02;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 4300;
    lp.Q.value = 0.5;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    osc.frequency.value = 3350 + Math.random() * 480;
    const pulses = 3 + Math.floor(Math.random() * 3);
    g.gain.setValueAtTime(0.0001, t0);
    let tt = t0;
    for (let p = 0; p < pulses; p++) {
      g.gain.linearRampToValueAtTime(0.011, tt + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0005, tt + 0.085);
      tt += 0.115 + Math.random() * 0.02;
    }
    osc.connect(lp);
    lp.connect(g);
    if (pan) {
      pan.pan.value = Math.random() * 1.4 - 0.7;
      g.connect(pan).connect(master);
    } else {
      g.connect(master);
    }
    osc.start(t0);
    osc.stop(tt + 0.1);
    osc.onended = () => { osc.disconnect(); lp.disconnect(); g.disconnect(); if (pan) pan.disconnect(); };
  }

  // A flock begun (Genesis 1:24): the cattle low softly to one another —
  // one breathy, low-pitched tone that swells and settles, panned softly
  // somewhere in the western meadow they keep to. (`k`: how loud, as chirp.)
  function low(k = 1) {
    const t0 = ctx.currentTime + 0.02;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const base = 90 + Math.random() * 35;
    osc.frequency.setValueAtTime(base, t0);
    osc.frequency.linearRampToValueAtTime(base * 0.82, t0 + 0.9);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 340;
    lp.Q.value = 0.6;
    const g = ctx.createGain();
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.05 * k, t0 + 0.18);
    g.gain.linearRampToValueAtTime(0.035 * k, t0 + 0.55);
    g.gain.exponentialRampToValueAtTime(0.0004, t0 + 1.1);
    osc.connect(lp);
    lp.connect(g);
    if (pan) {
      pan.pan.value = Math.random() * 1.6 - 0.8;
      g.connect(pan).connect(master);
    } else {
      g.connect(master);
    }
    osc.start(t0);
    osc.stop(t0 + 1.2);
    osc.onended = () => { osc.disconnect(); lp.disconnect(); g.disconnect(); if (pan) pan.disconnect(); };
  }

  // The turtledove's voice, answering the wind (Song of Solomon 2:12: "the
  // flowers appear on the earth... the time of the singing of birds is
  // come, and the voice of the turtle is heard in our land") — three soft,
  // low coos, only called up while the evening gust is really moving.
  // (`k`: how loud, as chirp.)
  function coo(k = 1) {
    const t0 = ctx.currentTime + 0.02;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    lp.Q.value = 0.5;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const base = 320 + Math.random() * 40;
    const notes = [1, 1.22, 0.9];
    g.gain.setValueAtTime(0.0001, t0);
    let tt = t0;
    for (const mult of notes) {
      osc.frequency.setValueAtTime(base * mult, tt);
      g.gain.linearRampToValueAtTime(0.024 * k, tt + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0006, tt + 0.34);
      tt += 0.42;
    }
    osc.connect(lp);
    lp.connect(g);
    if (pan) {
      pan.pan.value = Math.random() * 1.6 - 0.8;
      g.connect(pan).connect(master);
    } else {
      g.connect(master);
    }
    osc.start(t0);
    osc.stop(tt + 0.2);
    osc.onended = () => { osc.disconnect(); lp.disconnect(); g.disconnect(); if (pan) pan.disconnect(); };
  }

  // "All the trees of the field shall clap their hands" (Isaiah 55:12) — as
  // the evening gust goes through, the leaves strike together in short dry
  // claps: two to four quick bursts of bright noise, panned to wherever this
  // tree happens to stand.
  function clap(level) {
    const t0 = ctx.currentTime + 0.02;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2200 + Math.random() * 1400;
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const src = ctx.createBufferSource();
    src.buffer = refs.rustleBuf;
    const n = 2 + Math.floor(Math.random() * 3);
    let tt = t0;
    for (let i = 0; i < n; i++) {
      g.gain.linearRampToValueAtTime(0.03 * level, tt + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0004, tt + 0.06);
      tt += 0.07 + Math.random() * 0.07;
    }
    src.connect(bp);
    bp.connect(g);
    if (pan) {
      pan.pan.value = Math.random() * 1.8 - 0.9;
      g.connect(pan).connect(master);
    } else {
      g.connect(master);
    }
    src.start(t0, Math.random() * 1.5);
    src.stop(tt + 0.1);
    src.onended = () => { src.disconnect(); bp.disconnect(); g.disconnect(); if (pan) pan.disconnect(); };
  }

  // "A way for the lightning of thunder" (Job 38:25): the roll comes a while
  // after the flash — `delay` seconds — and the farther off the strike, the
  // later and the softer it is. Deep noise under a low lowpass, swelling in
  // and rolling away over a few seconds.
  function thunder(delay = 3, dist = 80) {
    if (!ctx || ctx.state !== 'running' || muted || !refs) return;
    const t0 = ctx.currentTime + delay;
    const loud = 0.22 * clamp(80 / dist, 0.5, 1.2);
    const src = ctx.createBufferSource();
    src.buffer = refs.rollBuf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, t0);
    lp.frequency.exponentialRampToValueAtTime(90, t0 + 3.6);
    lp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(loud, t0 + 0.25);
    g.gain.linearRampToValueAtTime(loud * 0.55, t0 + 0.9);
    g.gain.linearRampToValueAtTime(loud * 0.8, t0 + 1.5);
    g.gain.exponentialRampToValueAtTime(0.0004, t0 + 4.2);
    src.connect(lp);
    lp.connect(g).connect(master);
    src.start(t0, Math.random() * 1.5);
    src.stop(t0 + 4.4);
    src.onended = () => { src.disconnect(); lp.disconnect(); g.disconnect(); };
  }

  // "Let me hear thy voice" (Song of Solomon 2:14): the dove in the cleft
  // calls once each time she steps out to the walker — the turtledove's own
  // coo, but given on being asked rather than called up by the wind.
  function call() {
    if (!ctx || ctx.state !== 'running' || muted || !refs) return;
    coo();
  }

  // The great eagle's cry (v46, Job 39:27): two high, thin, falling whistles
  // with a quick shiver in them — heard from far off, never shrill.
  function cry(k = 1) {
    if (!ctx || ctx.state !== 'running' || muted) return;
    const t0 = ctx.currentTime + 0.03;
    for (const [at, f0, f1, len] of [[0, 2250, 1650, 0.34], [0.42, 2050, 1350, 0.62]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, t0 + at);
      osc.frequency.exponentialRampToValueAtTime(f1, t0 + at + len);
      const shiver = ctx.createOscillator();
      shiver.frequency.value = 23;
      const depth = ctx.createGain();
      depth.gain.value = 38;
      shiver.connect(depth).connect(osc.frequency);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.linearRampToValueAtTime(0.022 * k, t0 + at + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0004, t0 + at + len);
      osc.connect(g).connect(master);
      osc.start(t0 + at);
      shiver.start(t0 + at);
      osc.stop(t0 + at + len + 0.05);
      shiver.stop(t0 + at + len + 0.05);
      osc.onended = () => { osc.disconnect(); g.disconnect(); shiver.disconnect(); depth.disconnect(); };
    }
  }

  // The reverence chime: two soft bell tones, a fifth apart, when a walker
  // draws near the sacred trees — felt more than heard.
  function chime() {
    if (!ctx || ctx.state !== 'running' || muted) return;
    const t0 = ctx.currentTime + 0.03;
    for (const [f, at, amp] of [[659.25, 0, 0.03], [987.77, 0.4, 0.018]]) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.linearRampToValueAtTime(amp, t0 + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0004, t0 + at + 2.6);
      osc.connect(g).connect(master);
      osc.start(t0 + at);
      osc.stop(t0 + at + 2.8);
      osc.onended = () => { osc.disconnect(); g.disconnect(); };
    }
  }

  // "It shall blossom abundantly, and rejoice even with joy and singing"
  // (Isaiah 35:2): one soft music-box note as flowers open round the walker.
  // The scale is E major pentatonic from E4 — the reverence chime's own key —
  // and blossom.js chooses the step, wandering a step or two at a time, so
  // the notes make a slow tune rather than a scatter.
  const BLOOM_STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  let lastBloom = 0;
  function bloom(step = 4) {
    if (!ctx || ctx.state !== 'running' || muted || !master) return;
    if (ctx.currentTime - lastBloom < 0.2) return;   // never a clatter
    lastBloom = ctx.currentTime;
    const semis = BLOOM_STEPS[Math.max(0, Math.min(BLOOM_STEPS.length - 1, step | 0))];
    const f = 329.63 * Math.pow(2, semis / 12);
    const t0 = ctx.currentTime + 0.02;
    for (const [mul, type, amp, len] of [[1, 'sine', 0.017, 1.7], [2, 'triangle', 0.004, 0.7]]) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = f * mul;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amp, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0002, t0 + len);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + len + 0.05);
      osc.onended = () => { osc.disconnect(); g.disconnect(); };
    }
  }

  // "When the morning stars sang together" (Job 38:7): lying back at night
  // to look up (v34), now and then a star in sight brightens and sings — a
  // single glassy bell, high and far off, in the same pentatonic as the
  // blossom's notes and two octaves above them. host.js picks the step, a
  // step or two from the last. The overtones are a bell's, not a string's
  // (2.76 and 5.4 times the note), and a fainter second strike just after
  // the first, a hair sharp, makes it shimmer.
  let lastStar = 0;
  function star(step = 4) {
    if (!ctx || ctx.state !== 'running' || muted || !master) return;
    if (ctx.currentTime - lastStar < 0.5) return;   // one at a time
    lastStar = ctx.currentTime;
    const semis = BLOOM_STEPS[Math.max(0, Math.min(BLOOM_STEPS.length - 1, step | 0))];
    const f = 659.25 * Math.pow(2, semis / 12);
    for (const [at, detune, k] of [[0, 0, 1], [0.13, 4, 0.45]]) {
      const t0 = ctx.currentTime + 0.02 + at;
      for (const [mul, amp, len] of [[1, 0.012, 3.6], [2.76, 0.0035, 1.6], [5.4, 0.0012, 0.7]]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f * mul;
        osc.detune.value = detune;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(amp * k, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.00002, t0 + len);
        osc.connect(g).connect(master);
        osc.start(t0);
        osc.stop(t0 + len + 0.05);
        osc.onended = () => { osc.disconnect(); g.disconnect(); };
      }
    }
  }

  // "The sheep follow him: for they know his voice" (John 10:4): a
  // shepherd's pipe, one breathy note at a time, as the flock falls in behind
  // the walker and goes after him. flock.js picks the tune — semitones above
  // E4 in the same pentatonic as the chime and the blossom — and the pipe
  // plays it an octave up, with a little breath in it and a slow vibrato
  // that only comes in once the note is held.
  let lastPipe = 0;
  function pipe(semis = 7) {
    if (!ctx || ctx.state !== 'running' || muted || !master || !refs) return;
    if (ctx.currentTime - lastPipe < 0.25) return;   // never a clatter
    lastPipe = ctx.currentTime;
    const f = 659.25 * Math.pow(2, (semis | 0) / 12);
    const t0 = ctx.currentTime + 0.02;
    const len = 1.3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.014, t0 + 0.09);
    g.gain.setValueAtTime(0.014, t0 + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0003, t0 + len);
    g.connect(master);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f;
    const over = ctx.createOscillator();
    over.type = 'sine';
    over.frequency.value = f * 2;
    const overG = ctx.createGain();
    overG.gain.value = 0.18;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.2;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, t0);
    depth.gain.linearRampToValueAtTime(f * 0.006, t0 + 0.45);
    lfo.connect(depth);
    depth.connect(osc.frequency);
    depth.connect(over.frequency);
    osc.connect(g);
    over.connect(overG).connect(g);
    // The breath: a wisp of noise tuned to the note, loudest at the onset.
    const breath = ctx.createBufferSource();
    breath.buffer = refs.rustleBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f;
    bp.Q.value = 6;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, t0);
    bg.gain.linearRampToValueAtTime(0.05, t0 + 0.05);
    bg.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.6);
    breath.connect(bp).connect(bg).connect(master);
    for (const node of [osc, over, lfo]) { node.start(t0); node.stop(t0 + len + 0.05); }
    breath.start(t0, Math.random() * 1.5);
    breath.stop(t0 + 0.65);
    osc.onended = () => {
      for (const n of [osc, over, overG, lfo, depth, g]) n.disconnect();
    };
    breath.onended = () => { breath.disconnect(); bp.disconnect(); bg.disconnect(); };
  }

  // The lamb carried in his arms, and its mother calling up to it (v36,
  // Isaiah 40:11): a sheep's soft "baa" — a reedy tone with the quaver of a
  // bleat in it, through a nasal formant, the lamb's high and short, the
  // ewe's lower and longer. Both kept quiet, under the pipe.
  let lastBleat = 0;
  // (`k`, v44: how loud, 1 as it always was — softer when it is far off.)
  function bleat(young = true, k = 1) {
    if (!ctx || ctx.state !== 'running' || muted || !master) return;
    if (ctx.currentTime - lastBleat < 0.3) return;
    lastBleat = ctx.currentTime;
    const t0 = ctx.currentTime + 0.02;
    const len = young ? 0.55 : 0.85;
    const f = (young ? 470 : 255) * (0.96 + Math.random() * 0.08);
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f * 0.94, t0);
    osc.frequency.linearRampToValueAtTime(f, t0 + 0.08);
    osc.frequency.linearRampToValueAtTime(f * 0.9, t0 + len);
    // The quaver: the voice wavers in loudness and a little in pitch.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = young ? 8.5 : 6.5;
    const shake = ctx.createGain();
    shake.gain.value = 0.45;
    const wobble = ctx.createGain();
    wobble.gain.value = f * 0.012;
    const amp = ctx.createGain();
    amp.gain.value = 0.55;
    lfo.connect(shake).connect(amp.gain);
    lfo.connect(wobble).connect(osc.frequency);
    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.value = young ? 1500 : 1000;
    formant.Q.value = 2.2;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime((young ? 0.07 : 0.06) * k, t0 + 0.06);
    g.gain.setValueAtTime((young ? 0.063 : 0.054) * k, t0 + len * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0004, t0 + len);
    osc.connect(amp).connect(formant).connect(lp).connect(g).connect(master);
    for (const n of [osc, lfo]) { n.start(t0); n.stop(t0 + len + 0.05); }
    osc.onended = () => {
      for (const n of [osc, lfo, shake, wobble, amp, formant, lp, g]) n.disconnect();
    };
  }

  // "I heard the voice of harpers harping with their harps" (Revelation
  // 14:2): in heaven each step on the sea of glass plucks a harp string
  // (v33). The scale is the garden's own E major pentatonic, here from E4 up
  // two octaves, and heaven/song.js chooses the step — climbing as he walks
  // toward the glory, falling as he comes away. A plucked string is a bright
  // tick and a tone whose higher partials die away first, so each partial
  // has its own decay and the brightness closes down under a low-pass.
  const HARP_STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  let lastHarp = 0;
  let harpsNow = 0;         // notes still ringing
  // `gap`: the least time since the last note (v52: under a finger drawn
  // across the strings they come thick and fast, but never more than
  // sixteen ringing at once, for the phone's sake). `k`: how loud.
  function harp(step = 4, gap = 0.11, k = 1) {
    if (!ctx || ctx.state !== 'running' || muted || !master || !refs) return;
    if (ctx.currentTime - lastHarp < gap) return;   // never a clatter
    if (gap < 0.11 && harpsNow >= 16) return;
    lastHarp = ctx.currentTime;
    harpsNow++;
    const semis = HARP_STEPS[Math.max(0, Math.min(HARP_STEPS.length - 1, step | 0))];
    const f = 329.63 * Math.pow(2, semis / 12);
    const t0 = ctx.currentTime + 0.015;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.Q.value = 0.3;
    tone.frequency.setValueAtTime(Math.min(5200, f * 7), t0);
    tone.frequency.exponentialRampToValueAtTime(Math.max(500, f * 1.8), t0 + 1.4);
    tone.connect(master);
    const nodes = [tone];
    let longest = null;
    for (const [mul, amp, decay] of [[1, 0.02 * k, 3.2], [2, 0.008 * k, 1.7], [3, 0.0035 * k, 0.9], [4.02, 0.0015 * k, 0.5]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f * mul;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amp, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.00004, t0 + decay);
      osc.connect(g).connect(tone);
      osc.start(t0);
      osc.stop(t0 + decay + 0.05);
      nodes.push(osc, g);
      if (!longest) longest = osc;
    }
    // The pluck itself: a tick of noise tuned up above the note.
    const tick = ctx.createBufferSource();
    tick.buffer = refs.rustleBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = Math.min(6000, f * 3);
    bp.Q.value = 1.4;
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.01, t0);
    tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
    tick.connect(bp).connect(tg).connect(tone);
    tick.start(t0, Math.random() * 1.5);
    tick.stop(t0 + 0.06);
    nodes.push(tick, bp, tg);
    longest.onended = () => { harpsNow--; for (const n of nodes) n.disconnect(); };
  }

  // v52 (Psalm 65:13; Job 38:7): the garden's answer to his tune on the
  // harp — the same notes, two octaves up. By day a bird's: a clear whistle
  // that slips up onto its note and trembles a little; by night a star's: a
  // small glass bell that rings on.
  function answer(step = 4, skyNight = 0) {
    if (!ctx || ctx.state !== 'running' || muted || !master) return;
    const semis = HARP_STEPS[Math.max(0, Math.min(HARP_STEPS.length - 1, step | 0))];
    const f = 659.25 * Math.pow(2, semis / 12);
    const t0 = ctx.currentTime + 0.02;
    const bell = skyNight > 0.5;
    for (const [mul, amp, len] of bell ? [[1, 0.014, 2.6], [2.76, 0.004, 1.1]] : [[1, 0.016, 0.42], [2, 0.003, 0.3]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const g = ctx.createGain();
      if (bell) osc.frequency.value = f * mul;
      else {
        osc.frequency.setValueAtTime(f * mul * 0.86, t0);
        osc.frequency.exponentialRampToValueAtTime(f * mul, t0 + 0.07);
        osc.frequency.setValueAtTime(f * mul, t0 + 0.16);
        osc.frequency.linearRampToValueAtTime(f * mul * 1.018, t0 + 0.22);
        osc.frequency.linearRampToValueAtTime(f * mul, t0 + 0.29);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amp, t0 + (bell ? 0.01 : 0.05));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + len + 0.05);
      osc.onended = () => { osc.disconnect(); g.disconnect(); };
    }
  }

  // "Let them praise his name in the dance: let them sing praises unto him
  // with the timbrel and harp" (Psalm 149:3): while he dances (v38), a
  // hand drum under each skipping step — a soft low thump and the brief
  // shiver of its jingles — the off-beats lighter than the on. The harp's
  // tune over it is harp() above.
  function timbrel(accent = false) {
    if (!ctx || ctx.state !== 'running' || muted || !master || !refs) return;
    const t0 = ctx.currentTime + 0.015;
    const k = accent ? 1 : 0.6;
    const skin = ctx.createOscillator();
    skin.type = 'sine';
    skin.frequency.setValueAtTime(150, t0);
    skin.frequency.exponentialRampToValueAtTime(72, t0 + 0.16);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t0);
    sg.gain.linearRampToValueAtTime(0.06 * k, t0 + 0.006);
    sg.gain.exponentialRampToValueAtTime(0.0002, t0 + 0.24);
    skin.connect(sg).connect(master);
    skin.start(t0);
    skin.stop(t0 + 0.26);
    // The jingles: three quick strikes of bright noise, close together.
    const jingle = ctx.createBufferSource();
    jingle.buffer = refs.rustleBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 4800;
    bp.Q.value = 1.6;
    const jg = ctx.createGain();
    jg.gain.setValueAtTime(0.0001, t0);
    for (let i = 0; i < 3; i++) {
      const at = t0 + i * 0.022;
      jg.gain.linearRampToValueAtTime(0.022 * k * (1 - i * 0.25), at + 0.004);
      jg.gain.exponentialRampToValueAtTime(0.0008, at + 0.02);
    }
    jg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
    jingle.connect(bp).connect(jg).connect(master);
    jingle.start(t0, Math.random() * 1.5);
    jingle.stop(t0 + 0.18);
    skin.onended = () => { skin.disconnect(); sg.disconnect(); };
    jingle.onended = () => { jingle.disconnect(); bp.disconnect(); jg.disconnect(); };
  }

  // "And I heard as it were the voice of a great multitude, and as the voice
  // of many waters, and as the voice of mighty thunderings, saying,
  // Alleluia" (Revelation 19:6): when his prayer has risen, heaven answers
  // (v33). Five voices sing the word's five syllables — Al-le-lu-i-a — on
  // the garden's own chords (E, A, E, B, and home to E), the vowels shaped by
  // two formant filters that move from syllable to syllable, a slow vibrato
  // in every voice, and under them the rush of many waters, swelling and
  // falling with the song.
  const ALLELUIA = [
    { chord: [0, 7, 12, 16, 19], f1: 780, f2: 1150, len: 0.6 },    // Al (ah)
    { chord: [-7, 9, 12, 17, 21], f1: 520, f2: 1700, len: 0.55 },  // le (eh)
    { chord: [0, 7, 12, 16, 19], f1: 360, f2: 900, len: 0.6 },     // lu (oo)
    { chord: [-5, 7, 11, 14, 19], f1: 300, f2: 2050, len: 0.7 },   // i  (ee)
    { chord: [0, 7, 12, 16, 24], f1: 780, f2: 1150, len: 2.6 },    // a  (ah), held
  ];
  let lastAlleluia = -1e6;
  // Returns whether it sounded (v45): it never sounds over itself, so for
  // 8 s after one it is quiet.
  function alleluia() {
    if (!ctx || ctx.state !== 'running' || muted || !master || !refs) return false;
    if (ctx.currentTime - lastAlleluia < 8) return false;
    lastAlleluia = ctx.currentTime;
    const t0 = ctx.currentTime + 0.05;
    let total = 0;
    for (const syl of ALLELUIA) total += syl.len;
    const end = t0 + total + 2.8;

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.linearRampToValueAtTime(0.5, t0 + 0.4);
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 2800;
    soft.Q.value = 0.3;
    out.connect(soft).connect(master);
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.Q.value = 5;
    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.Q.value = 7;
    const f2g = ctx.createGain();
    f2g.gain.value = 0.55;
    const body = ctx.createBiquadFilter();   // a little of the voices unshaped, for warmth
    body.type = 'lowpass';
    body.frequency.value = 520;
    const bodyG = ctx.createGain();
    bodyG.gain.value = 0.18;
    const voices = ctx.createGain();
    voices.gain.value = 0.05;
    voices.connect(f1).connect(out);
    voices.connect(f2).connect(f2g).connect(out);
    voices.connect(body).connect(bodyG).connect(out);
    const nodes = [out, soft, f1, f2, f2g, body, bodyG, voices];

    // The vibrato, shared by every voice (in cents).
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.1;
    const vibAmt = ctx.createGain();
    vibAmt.gain.value = 9;
    vib.connect(vibAmt);
    nodes.push(vib, vibAmt);

    // Each part: two slightly unlike saw voices, gliding from chord to chord.
    const oscs = [];
    for (let part = 0; part < 5; part++) {
      for (const cents of [-6, 6]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.detune.value = cents;
        vibAmt.connect(osc.detune);
        osc.connect(voices);
        oscs.push({ osc, part });
        nodes.push(osc);
      }
    }
    let at = t0;
    ALLELUIA.forEach((syl, k) => {
      for (const { osc, part } of oscs) {
        const f = 164.81 * Math.pow(2, syl.chord[part] / 12);
        if (k === 0) osc.frequency.setValueAtTime(f, at);
        else osc.frequency.setTargetAtTime(f, at, 0.035);
      }
      if (k === 0) {
        f1.frequency.setValueAtTime(syl.f1, at);
        f2.frequency.setValueAtTime(syl.f2, at);
      } else {
        f1.frequency.setTargetAtTime(syl.f1, at, 0.05);
        f2.frequency.setTargetAtTime(syl.f2, at, 0.05);
        // A breath of a consonant between syllables: the voices dip and return.
        voices.gain.setTargetAtTime(0.03, at - 0.06, 0.025);
        voices.gain.setTargetAtTime(0.05, at + 0.02, 0.04);
      }
      at += syl.len;
    });
    // The last "a" held, then let go.
    out.gain.setValueAtTime(0.5, at - 1.2);
    out.gain.exponentialRampToValueAtTime(0.0004, end - 0.1);

    // The many waters: deep noise swelling under the song.
    const waters = ctx.createBufferSource();
    waters.buffer = refs.rollBuf;
    waters.loop = true;
    const wLP = ctx.createBiquadFilter();
    wLP.type = 'lowpass';
    wLP.frequency.value = 520;
    const wG = ctx.createGain();
    wG.gain.setValueAtTime(0.0001, t0);
    wG.gain.linearRampToValueAtTime(0.05, t0 + 1.2);
    wG.gain.exponentialRampToValueAtTime(0.0003, end - 0.1);
    waters.connect(wLP).connect(wG).connect(master);
    nodes.push(waters, wLP, wG);

    for (const { osc } of oscs) { osc.start(t0); osc.stop(end); }
    vib.start(t0);
    vib.stop(end);
    waters.start(t0, Math.random() * 1.5);
    waters.stop(end);
    vib.onended = () => { for (const n of nodes) n.disconnect(); };
    return true;
  }

  // "Let every thing that hath breath praise the LORD" (Psalm 150:6): as the
  // garden's praise goes out from the Tree of Life (v44, praise.js), a swell
  // of breath held on the garden's own chord, E major — each voice a breath
  // of wind tuned to its note, with a soft pure tone inside it, coming in
  // from the lowest up as the ring goes farther out, held, and let go as it
  // reaches the rim. No words; the breath itself is the praise.
  const PRAISE_CHORD = [
    { f: 164.81, at: 0.0 }, { f: 246.94, at: 0.6 }, { f: 329.63, at: 1.3 },
    { f: 415.3, at: 2.1 }, { f: 493.88, at: 2.9 }, { f: 659.25, at: 3.8 },
  ];
  let lastPraise = -1e6;
  function praise() {
    if (!ctx || ctx.state !== 'running' || muted || !master || !refs) return;
    if (ctx.currentTime - lastPraise < 10) return;
    lastPraise = ctx.currentTime;
    const t0 = ctx.currentTime + 0.05;
    const hold = t0 + 6.4, end = t0 + 10.5;
    const out = ctx.createGain();
    out.gain.value = 1;
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 3200;
    soft.Q.value = 0.3;
    out.connect(soft).connect(master);
    const nodes = [out, soft];
    let first = null;
    PRAISE_CHORD.forEach(({ f, at }, i) => {
      const v = ctx.createGain();
      v.gain.setValueAtTime(0.0001, t0 + at);
      v.gain.linearRampToValueAtTime(1, t0 + at + 1.6);
      v.gain.setValueAtTime(1, hold);
      v.gain.exponentialRampToValueAtTime(0.0004, end);
      v.connect(out);
      // The breath: noise drawn through a narrow band at the note.
      const breath = ctx.createBufferSource();
      breath.buffer = refs.rustleBuf;
      breath.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f;
      bp.Q.value = 22;
      // (The noise is thinner the higher the band, so the higher breaths
      // are given more of it, to stand level with the low.)
      const bg = ctx.createGain();
      bg.gain.value = 0.12 * Math.pow(f / 164.81, 1.2) / (1 + i * 0.1);
      breath.connect(bp).connect(bg).connect(v);
      // The tone inside it, with a slow waver of its own.
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const og = ctx.createGain();
      og.gain.value = 0.006 / (1 + i * 0.25);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.21 + i * 0.07;
      const depth = ctx.createGain();
      depth.gain.value = f * 0.003;
      lfo.connect(depth).connect(osc.frequency);
      osc.connect(og).connect(v);
      breath.start(t0 + at, Math.random() * 1.5);
      for (const n of [osc, lfo]) n.start(t0 + at);
      for (const n of [breath, osc, lfo]) n.stop(end + 0.05);
      nodes.push(v, breath, bp, bg, osc, og, lfo, depth);
      if (!first) first = osc;
    });
    first.onended = () => { for (const n of nodes) n.disconnect(); };
  }

  // v49 (Exodus 15:8; Revelation 14:2, "as the voice of many waters"): the
  // river parting and standing up — a deep rushing that swells and opens
  // out, with the hiss of spray over it — or, when he has gone over, coming
  // together again: the same, falling away.
  function waters(parting = true) {
    if (!ctx || ctx.state !== 'running' || muted || !master || !refs) return;
    const t0 = ctx.currentTime + 0.02;
    const swell = parting ? 1.7 : 1.2, long = parting ? 4.4 : 4.8, k = parting ? 1 : 0.7;
    const rush = (buf, type, from, to, after, Q, loud) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.Q.value = Q;
      f.frequency.setValueAtTime(from, t0);
      f.frequency.exponentialRampToValueAtTime(to, t0 + swell);
      f.frequency.exponentialRampToValueAtTime(after, t0 + long);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(loud * k, t0 + swell);
      g.gain.exponentialRampToValueAtTime(0.0004, t0 + long);
      src.connect(f);
      f.connect(g).connect(master);
      src.start(t0, Math.random() * 1.5);
      src.stop(t0 + long + 0.1);
      src.onended = () => { src.disconnect(); f.disconnect(); g.disconnect(); };
    };
    rush(refs.rollBuf, 'lowpass', parting ? 120 : 700, parting ? 760 : 420, 160, 0.6, 0.24);
    rush(refs.rustleBuf, 'bandpass', parting ? 420 : 1500, parting ? 1500 : 900, 600, 0.6, 0.055);
  }

  // "There is that leviathan, whom thou hast made to play therein" (v49,
  // Psalm 104:26): the great one leaping over the road — a long glad call,
  // rising and falling, and the splash as it goes in again.
  function leviathan() {
    if (!ctx || ctx.state !== 'running' || muted || !master || !refs) return;
    const t0 = ctx.currentTime + 0.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.07, t0 + 0.35);
    g.gain.linearRampToValueAtTime(0.05, t0 + 1.1);
    g.gain.exponentialRampToValueAtTime(0.0004, t0 + 2.1);
    g.connect(master);
    const nodes = [g];
    for (const [k, level] of [[1, 1], [2, 0.3]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(123.47 * k, t0);
      osc.frequency.exponentialRampToValueAtTime(329.63 * k, t0 + 0.8);
      osc.frequency.exponentialRampToValueAtTime(246.94 * k, t0 + 1.3);
      osc.frequency.exponentialRampToValueAtTime(164.81 * k, t0 + 2.1);
      const og = ctx.createGain();
      og.gain.value = level;
      osc.connect(og).connect(g);
      osc.start(t0);
      osc.stop(t0 + 2.2);
      nodes.push(osc, og);
    }
    const splash = ctx.createBufferSource();
    splash.buffer = refs.rustleBuf;
    splash.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.5;
    f.frequency.value = 1100;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t0);
    sg.gain.linearRampToValueAtTime(0.03, t0 + 0.4);     // out of the one wall…
    sg.gain.linearRampToValueAtTime(0.008, t0 + 1.0);
    sg.gain.linearRampToValueAtTime(0.05, t0 + 1.6);     // …and into the other
    sg.gain.exponentialRampToValueAtTime(0.0004, t0 + 2.9);
    splash.connect(f);
    f.connect(sg).connect(master);
    splash.start(t0, Math.random() * 1.5);
    splash.stop(t0 + 3);
    nodes.push(splash, f, sg);
    splash.onended = () => { for (const n of nodes) n.disconnect(); };
  }

  // How far he is in between the walls of water (v49), 0..1: the garden's
  // wind and the river's run fall quiet there.
  let between = 0;
  function hush(k) { between = k; }

  // The garden's voices as the praise goes out (v44), each its own: the
  // lamb's and the ewe's bleat, a bird's call, the dove's coo, the cattle
  // lowing, and the trees clapping their hands — `k` softer the farther out
  // the ring has gone when it is given (praise.js voiceLevel).
  function voice(kind, k = 1) {
    if (!ctx || ctx.state !== 'running' || muted || !master || !refs) return;
    const level = clamp(k, 0, 1);
    if (kind === 'lamb' || kind === 'ewe') bleat(kind === 'lamb', level);
    else if (kind === 'dove') coo(level);
    else if (kind === 'ox') low(level);
    else if (kind === 'clap') clap(0.8 * level);
    else chirp(level);
  }

  function ensureStarted() {
    if (!supported || muted) return;
    if (!ctx) {
      try {
        ctx = new AC();
        buildGraph();
      } catch (_) {
        supported = false;
        return;
      }
    }
    // iOS also parks audio as 'interrupted' (call, lock screen, app switch):
    // anything not running needs a resume, which only a tap / key will win.
    if (ctx.state !== 'running') {
      ctx.resume().then(syncButton, () => { /* not yet allowed — a later gesture will */ });
    }
    if (master) master.gain.setTargetAtTime(1, ctx.currentTime, 0.8);
    syncButton();
  }

  // Waking the sound is itself a click on the toggle (already a gesture);
  // these cover the case of a persisted "on" from an earlier visit.
  // Phones only honour audio from a completed tap (touchend / click) or a key
  // press — not pointerdown or touchstart, and not the end of a drag — so
  // listen for those, and stop bothering once the sound is really running.
  function wake() { if (!muted && !resting && !running()) ensureStarted(); }
  for (const ev of ['touchend', 'pointerup', 'click', 'keydown']) {
    window.addEventListener(ev, wake, { capture: true, passive: true });
  }
  ensureStarted();
  syncButton();

  // Sleep with the tab: no ambience from a background tab, and the clock
  // of gusts and crickets simply resumes where it left off.
  // Waking again after a suspend that was still in flight would otherwise be
  // swallowed (resume() on a still-'running' context is a no-op), so re-check.
  function sleep() {
    if (!ctx || ctx.state !== 'running') return;
    const again = () => { if (!muted && !resting && !document.hidden) ensureStarted(); else syncButton(); };
    ctx.suspend().then(again, again);
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) sleep();
    else if (!muted && !resting) ensureStarted();
  });

  // A station's game is open over the garden (AB#165, stations.js): the
  // ambience rests under it, and wakes when he comes back. The game shares
  // the sound setting, so it is read again on the way back — sound switched
  // off (or on) in the game stays so in the garden.
  let resting = false;
  function rest(on) {
    resting = !!on;
    if (resting) {
      if (ctx && ctx.state === 'running') ctx.suspend().then(syncButton, syncButton);
      return;
    }
    let off = muted;
    try { off = localStorage.getItem(PREF_KEY) === 'off'; } catch (_) { /* private mode etc. */ }
    if (off !== muted) setMuted(off);
    else if (!muted) ensureStarted();
  }

  function setMuted(next) {
    muted = !!next;
    try { localStorage.setItem(PREF_KEY, muted ? 'off' : 'on'); } catch (_) { /* fine */ }
    btn.classList.toggle('sound--off', muted);
    btn.setAttribute('aria-pressed', String(!muted));
    if (muted) {
      if (ctx && master) {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
        setTimeout(() => { if (muted && ctx) sleep(); }, 900);
      }
    } else {
      ensureStarted();
    }
  }

  // Heaven's own sound (AB#106): a held chord in the garden's key, E major,
  // its voices swelling and falling each in its own slow time — no beat, no
  // tune, nothing to listen for. Built the first time he comes up, never
  // before.
  let pad = null;
  const PAD_LEVEL = 0.045;
  function heavenPad() {
    if (pad) return pad;
    pad = ctx.createGain();
    pad.gain.value = 0;
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 1600;
    soft.Q.value = 0.3;
    soft.connect(pad).connect(master);
    [164.81, 246.94, 329.63, 415.3, 493.88].forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      const voice = ctx.createGain();
      voice.gain.value = 0.12;
      const swell = ctx.createOscillator();
      swell.frequency.value = 0.045 + i * 0.017;
      const depth = ctx.createGain();
      depth.gain.value = 0.09;
      swell.connect(depth).connect(voice.gain);
      osc.connect(voice).connect(soft);
      osc.start();
      swell.start();
    });
    return pad;
  }

  // realm: 'eden', or 'heaven' while he is up the ladder (AB#106).
  function update(dt, skyNight, pos, rain = 0, wind = 0, rush = 0, realm = 'eden') {
    night = skyNight;
    if (!refs || !ctx || ctx.state !== 'running' || muted) return;
    acc += dt;
    if (acc < 0.22) return;
    const step = acc;
    acc = 0;
    const tc = ctx.currentTime;

    // In heaven the garden's sounds fall away and the chord comes in.
    if (realm === 'heaven') {
      for (const g of [refs.windGain, refs.waterGain, refs.rainGain, refs.beeGain, refs.springGain, refs.rushGain]) {
        g.gain.setTargetAtTime(0, tc, 0.7);
      }
      heavenPad().gain.setTargetAtTime(PAD_LEVEL, tc, 1.6);
      return;
    }
    if (pad) pad.gain.setTargetAtTime(0, tc, 0.8);

    // The cool of the day (Genesis 3:8, foreshadowed): the wind bed swells
    // and brightens as the evening gust passes over — heard moving through
    // the garden, not just present in it.
    refs.windGain.gain.setTargetAtTime((0.045 + 0.1 * wind) * (1 - 0.6 * between), tc, 0.6);
    refs.windFilter.frequency.setTargetAtTime(340 + 260 * wind, tc, 0.6);

    // The river grows on the ear as the walker nears the water — and now it
    // carries from farther off, so it is heard before it is seen: a faint
    // brook still murmurs a good stretch of meadow away, swelling as the bank
    // (and the swaying reeds along it) come into view.
    const d = riverEdgeDist(pos.x, pos.z);
    const nearness = 1 - clamp(d / 26, 0, 1);
    refs.waterGain.gain.setTargetAtTime((0.006 + 0.062 * Math.pow(nearness, 1.35)) * (1 - 0.65 * between), tc, 0.5);

    // The spring's murmur is a small discovery: heard only right at the
    // place where the river rises, west of everything else in the garden.
    const dSpring = Math.hypot(pos.x - SPRING_POS.x, pos.z - SPRING_POS.z);
    const springNear = 1 - clamp((dSpring - 2) / 9, 0, 1);
    refs.springGain.gain.setTargetAtTime(0.05 * Math.pow(springNear, 1.5), tc, 0.4);

    // The patter follows the shower; the bees are heard near their beds of
    // blossom, by day and in dry air.
    refs.rainGain.gain.setTargetAtTime(0.034 * rain, tc, 0.6);
    refs.rushGain.gain.setTargetAtTime(0.045 * rush * (1 - 0.6 * rain), tc, 0.35);
    refs.rushBP.frequency.setTargetAtTime(800 + 450 * rush, tc, 0.35);
    let dBee = Infinity;
    for (const b of BEE_PATCHES) dBee = Math.min(dBee, Math.hypot(pos.x - b.x, pos.z - b.z));
    const beeNear = 1 - clamp((dBee - 1) / 8, 0, 1);
    const beeDay = 1 - smoothstep(0.3, 0.5, night);
    refs.beeGain.gain.setTargetAtTime(0.012 * Math.pow(beeNear, 1.5) * beeDay * (1 - 0.7 * rain), tc, 0.4);

    // Crickets keep the night watch in phrases; birds keep the day, and
    // hold their peace while the rain falls.
    cricketIn -= step;
    if (cricketIn <= 0) {
      cricketIn = 1.2 + Math.random() * 2.8;
      if (night > 0.5) cricketPhrase();
    }
    birdIn -= step;
    if (birdIn <= 0) {
      birdIn = 2.5 + Math.random() * 5.5;
      if (night < 0.45 && rain < 0.35) chirp();
    }

    // The cattle keep to dusk, the same watch the crickets take up after.
    lowIn -= step;
    if (lowIn <= 0) {
      lowIn = 22 + Math.random() * 38;
      if (night > 0.15 && night < 0.75 && rain < 0.35) low();
    }

    // The turtledove answers the wind: it only has cause to call while the
    // evening gust is really moving through the garden (v10's own wind bed).
    doveIn -= step;
    if (doveIn <= 0) {
      doveIn = 9 + Math.random() * 16;
      if (wind > 0.3 && night < 0.4 && rain < 0.2) coo();
    }

    // The trees clap their hands while the gust is really going through
    // them — quicker the stronger it blows (Isaiah 55:12).
    clapIn -= step;
    if (clapIn <= 0) {
      clapIn = 0.25 + Math.random() * (1.4 - wind);
      if (wind > 0.25 && rain < 0.5) clap(wind);
    }
  }

  function state() {
    return {
      supported,
      muted,
      resting,
      running: running(),
      ctxState: ctx ? ctx.state : 'none',
    };
  }

  return { update, setMuted, rest, chime, thunder, call, cry, bloom, star, pipe, bleat, harp, answer, timbrel, alleluia, praise, waters, leviathan, hush, voice, state };
}
