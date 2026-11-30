// Logos: the shared engine behind the Logos page (logos.html).
//
//   window.mcLogos.load()            → the Thai cards (logos/thai.json)
//   window.mcLogos.prepare(files)    → get these sounds ready, so a tap plays them at once
//   window.mcLogos.play(sound, btn)  → play { audio, say } aloud; btn shows it playing
//   window.mcLogos.stop()            → stop whatever is playing
//   window.mcLogos.audioUrl(file)    → where a sound is kept in the site
//   window.mcLogos.vowelShown(form)  → a vowel as the cards show it
//   window.mcLogos.store             → this browser's notebook, guarded
//   window.mcLogos.shuffle(list)     → a shuffled copy
//
// The cards are one small file in the site, not a database: 44 consonants,
// 32 vowels, which never change while someone studies them.
// Practice marks stay in this browser only (localStorage); nothing is sent
// anywhere.
(() => {
  'use strict';

  let loaded = null;
  function load() {
    loaded ??= fetch('/logos/thai.json').then(r => (r.ok ? r.json() : Promise.reject(new Error(`thai.json ${r.status}`))));
    loaded.catch(() => { loaded = null; }); // a failed read is tried again next time
    return loaded;
  }

  // A vowel is written with a dash where the consonant goes (-ะ, เ-าะ). Where
  // its mark sits on the consonant itself (ิ ี ึ ื ุ ู ั ำ) the dash is left
  // out: Thai fonts draw their own dotted circle there, while a mark written
  // on a dash gets a stray circle after it.
  const ON_CONSONANT = /-(?=[ัำ-ฺ็-๎])/g;
  const vowelShown = form => form.replace(ON_CONSONANT, '');

  // Storage can be missing or refused (private mode, blocked site data):
  // every touch is guarded, and the cards still work, just without memory.
  const store = {
    get(key, fallback = null) { try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } },
    remove(key) { try { localStorage.removeItem(key); } catch (e) { /* nothing to clear */ } },
  };

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // ── Sounds ──────────────────────────────────────────────────────────────────
  // Every sound is a recording of a synthetic Thai voice (Azure AI Speech),
  // kept with the site (logos/audio/). One sound plays at a time, started
  // inside a tap: phones only let sound start from a tap.
  //
  // A sound is made ready before it is wanted. When a card is turned over,
  // its recordings are downloaded and unpacked for the browser's own sound
  // engine (Web Audio), so the tap that follows plays at once, starting just
  // before the voice: every recording opens with about 0.19 s of quiet.
  // Fetched only at the tap, a sound took 0.6–1.2 s to be heard on a phone
  // far from the site's computers (docs/explained/logos-instant-sound.md).
  //
  // Where the engine can't be used, a sound plays as it always has, through
  // one <audio> player; if a recording can't play at all, the device's own
  // Thai voice reads the same words.
  let audio = null;  // the <audio> player
  let button = null; // the play button showing the sound now playing
  let turn = 0;      // which play() is the latest
  const synth = ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) ? window.speechSynthesis : null;
  const audioUrl = file => `/logos/audio/${file.split('/').map(encodeURIComponent).join('/')}`;

  // On an iPhone or iPad the engine falls quiet when the ring/silent switch
  // is on silent, unless the page asks for "playback" sound, which iOS 16.4
  // and later allow; <audio> ignores the switch. So an older iPhone keeps
  // the <audio> player. (An iPad says it is a Mac; its touch screen gives
  // it away.)
  const ua = navigator.userAgent;
  const iOS = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  let engine = 'AudioContext' in window && 'fetch' in window && (!iOS || 'audioSession' in navigator);
  let ctx = null;    // the engine, made in the first tap that needs it
  let source = null; // what it is playing now

  // Inside a tap, or just after one? (Where a browser can't say, it is taken
  // as yes: the page asks only from its taps, but for one case on opening.)
  const inTap = () => !navigator.userActivation || navigator.userActivation.isActive;

  // The engine is made, and woken, inside a tap: a phone keeps sound asleep
  // until then. It can be put back to sleep from outside (a phone call, the
  // lock screen, another app's sound); the next tap wakes it again.
  function wake() {
    if (!engine) return null;
    if (ctx && ctx.state === 'closed') ctx = null;
    if (!ctx) {
      // Sound that plays with the switch on silent, as <audio> does.
      try { if ('audioSession' in navigator) navigator.audioSession.type = 'playback'; } catch (e) { /* the default stays */ }
      let c;
      try { c = new AudioContext(); } catch (e) { engine = false; return null; }
      // Put to sleep while a sound plays: that sound is over, as when the
      // <audio> player is paused from outside.
      c.addEventListener('statechange', () => {
        if (c.state === 'running' || !source || source.context !== c) return;
        const s = source;
        source = null;
        try { s.stop(); } catch (e) { /* already over */ }
        settle(turn);
      });
      ctx = c;
    }
    if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    return ctx;
  }

  // Every recording asked for, by address: its download, kept (6–13 KB each,
  // about 1.2 MB for every sound on the page), and, while recently used, the
  // sound unpacked from it, about 35 times as big. Only the last KEEP are
  // kept unpacked; an older one is unpacked again from its download.
  const KEEP = 20;
  const clips = new Map();
  const unpacked = new Set(); // clips holding an unpacked sound, the most recently used last

  function clip(file) {
    const url = audioUrl(file);
    let c = clips.get(url);
    if (!c) {
      c = { url, buffer: null, offset: 0, unpacking: null, broken: false };
      c.download = fetch(url).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${url} ${r.status}`))));
      // A download that failed is tried again the next time it is wanted.
      c.download.catch(() => { if (clips.get(url) === c) clips.delete(url); });
      clips.set(url, c);
    }
    return c;
  }

  function used(c) {
    unpacked.delete(c);
    unpacked.add(c);
    for (const old of unpacked) {
      if (unpacked.size <= KEEP) break;
      unpacked.delete(old);
      old.buffer = null; // a sound still playing keeps hold of its own
    }
  }

  // Where the voice begins: the first 10 ms louder than -50 dB on average,
  // less 20 ms, so its first breath isn't cut. Averaged, because most of the
  // recordings carry a faint click about 0.1 s before the voice: a single
  // sample over the line would start at the click.
  function onset(buffer) {
    const d = buffer.getChannelData(0);
    const w = Math.max(1, Math.round(buffer.sampleRate / 100));
    const line = w * 1e-5; // (-50 dB)², summed over the 10 ms
    let sum = 0;
    for (let i = 0; i < d.length; i++) {
      sum += d[i] * d[i];
      if (i >= w) sum -= d[i - w] * d[i - w];
      if (sum > line) return Math.max(0, (i + 1 - w) / buffer.sampleRate - 0.02);
    }
    return 0;
  }

  // Resolves with the clip's unpacked sound, or null if it can't be had: not
  // downloaded (tried again next time), or not a sound this browser can
  // unpack (then the <audio> player tries it). Each clip is downloaded
  // once and unpacked once at a time, however often it is asked for.
  function unpack(c) {
    if (c.buffer) { used(c); return Promise.resolve(c.buffer); }
    if (c.broken || !ctx) return Promise.resolve(null);
    const engineNow = ctx;
    c.unpacking ??= c.download
      .then(bytes => engineNow.decodeAudioData(bytes.slice(0)) // unpacking uses up what it is given: the download is kept
        .then(buffer => { c.buffer = buffer; c.offset = onset(buffer); used(c); return buffer; },
          () => { c.broken = true; return null; }),
      () => null)
      .then(buffer => { c.unpacking = null; return buffer; });
    return c.unpacking;
  }

  // Get these sounds ready: each is downloaded once, and unpacked as soon as
  // the engine is there (a tap makes it).
  function prepare(files) {
    const wanted = (files || []).filter(Boolean);
    if (!engine || !wanted.length) return;
    if (inTap()) wake();
    for (const f of wanted) unpack(clip(f));
  }

  function settle(t) {
    if (t !== turn || !button) return;
    button.classList.remove('is-playing');
    button = null;
  }

  function stop() {
    turn++;
    if (source) { const s = source; source = null; try { s.stop(); } catch (e) { /* already over */ } }
    if (audio && !audio.paused) audio.pause();
    if (synth && (synth.speaking || synth.pending)) synth.cancel();
    if (button) { button.classList.remove('is-playing'); button = null; }
  }

  function deviceVoice(say, t) {
    if (!synth || !say) { settle(t); return false; }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(say);
    u.lang = 'th-TH';
    const thai = synth.getVoices().find(v => /^th(-|_|$)/i.test(v.lang));
    if (thai) u.voice = thai;
    u.onend = u.onerror = () => settle(t);
    synth.speak(u);
    return true;
  }

  // The engine plays an unpacked sound from just before its voice.
  function start(c, buffer, t) {
    const s = ctx.createBufferSource();
    s.buffer = buffer;
    s.connect(ctx.destination);
    s.onended = () => { if (source === s) { source = null; settle(t); } };
    s.start(0, c.offset);
    source = s;
    return true;
  }

  // The <audio> player, as before the engine: the sound is fetched as it plays.
  function player(sound, t) {
    if (!audio) {
      audio = new Audio();
      audio.preload = 'none';
      audio.addEventListener('ended', () => settle(turn));
      // Paused from outside (a phone call, the lock screen): not a new sound.
      audio.addEventListener('pause', () => { if (audio.paused && !audio.ended) settle(turn); });
    }
    const url = audioUrl(sound.audio);
    if (audio.dataset.src !== url) { audio.src = url; audio.dataset.src = url; }
    try { audio.currentTime = 0; } catch (e) { /* not loaded yet: it starts at 0 anyway */ }
    const playing = audio.play();
    return (playing && playing.then ? playing : Promise.resolve())
      .then(() => true)
      .catch(err => (err && err.name === 'AbortError' ? true : t === turn && deviceVoice(sound.say, t)));
  }

  // Resolves true once sound has started (or been handed to the device voice),
  // false if a newer tap came first.
  function play(sound, btn = null) {
    stop();
    const t = turn;
    if (btn) { button = btn; btn.classList.add('is-playing'); }
    if (!sound.audio) return Promise.resolve(deviceVoice(sound.say, t));
    if (!wake()) return player(sound, t);
    const c = clip(sound.audio);
    if (c.broken) return player(sound, t);
    if (c.buffer) { used(c); return Promise.resolve(start(c, c.buffer, t)); }
    // Still on its way: wait for it, unless another tap (or a stop) comes first.
    return unpack(c).then(buffer => {
      if (t !== turn) return false;
      return buffer ? start(c, buffer, t) : player(sound, t);
    });
  }

  window.addEventListener('pagehide', stop);

  window.mcLogos = { load, prepare, play, stop, audioUrl, vowelShown, store, shuffle };
})();
