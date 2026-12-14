// Choir practice: the video player (choir/index.html).
//
//   window.mcChoirPlayer.open(host, videoId, title) → put a player in `host`
//   window.mcChoirPlayer.close()                     → take the player away
//
// Nothing is asked of YouTube until a video is tapped: the page shows its own
// play button, and only then loads YouTube's player script (the IFrame API)
// and the video, from the privacy-enhanced address (youtube-nocookie.com).
// One player at a time: opening another closes the one before.
//
// Under the video: speed (0.5×, 0.75×, 1×), an A–B loop for drilling one
// phrase, and restart. If YouTube won't play the video inside the page
// (errors 101/150: the owner turned embedding off; 100: gone or private;
// 153: no referrer), the player gives way to an "Open in YouTube" button.
//
// Why the page makes the <iframe> itself: the site's front door (Cloudflare)
// tells browsers to keep the referrer (the page a visit came from) within
// machinachristi.com, and YouTube's player refuses to play without one
// ("Error 153"). The frame's own referrerpolicy lets this one frame say
// "machinachristi.com", and nothing more: never the page's address.
(() => {
  'use strict';

  const API = 'https://www.youtube.com/iframe_api';
  const EMBED = 'https://www.youtube-nocookie.com/embed/';
  const watchUrl = id => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
  const SPEEDS = [0.5, 0.75, 1];
  const ERRORS = {
    100: 'This video is gone or private.',
    101: 'This video can only be played on YouTube.',
    150: 'This video can only be played on YouTube.',
    153: 'YouTube didn’t accept the player here.',
  };

  let apiPromise = null;
  function loadApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (apiPromise) return apiPromise;
    apiPromise = new Promise((resolve, reject) => {
      const before = window.onYouTubeIframeAPIReady;
      const timer = setTimeout(() => reject(new Error('timeout')), 15000);
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer);
        if (typeof before === 'function') { try { before(); } catch (e) { /* not ours */ } }
        resolve(window.YT);
      };
      const s = document.createElement('script');
      s.src = API;
      s.async = true;
      s.onerror = () => { clearTimeout(timer); reject(new Error('blocked')); };
      document.head.appendChild(s);
    });
    apiPromise.catch(() => { apiPromise = null; }); // a failed load is tried again next tap
    return apiPromise;
  }

  const mmss = t => {
    const s = Math.max(0, Math.floor(t));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let current = null; // { host, player, timer, ... }

  function close() {
    if (!current) return;
    const c = current;
    current = null;
    clearInterval(c.timer);
    try { c.player && c.player.destroy && c.player.destroy(); } catch (e) { /* already gone */ }
    c.host.innerHTML = c.restore;
    c.host.classList.remove('is-open');
  }

  function fallback(c, message) {
    clearInterval(c.timer);
    try { c.player && c.player.destroy && c.player.destroy(); } catch (e) { /* already gone */ }
    c.player = null;
    c.host.querySelector('.pl-frame').outerHTML =
      `<div class="pl-fallback" role="status"><p>${esc(message)}</p>` +
      `<a class="btn wide" href="${watchUrl(c.id)}" target="_blank" rel="noopener">Open in YouTube</a></div>`;
    c.host.querySelector('.pl-controls').hidden = true;
  }

  function open(host, id, title) {
    if (current && current.host === host && current.id === id) return current;
    close();
    const c = {
      host, id, player: null, timer: null, ready: false,
      a: null, b: null, loop: false, rate: 1,
      restore: host.innerHTML,
    };
    current = c;
    host.classList.add('is-open');
    host.innerHTML = `
      <div class="pl-frame"><div class="pl-wait" role="status">Loading the video&hellip;</div></div>
      <div class="pl-controls" hidden>
        <div class="pl-row" role="group" aria-label="Speed">
          ${SPEEDS.map(r => `<button type="button" class="chip" data-pl="rate" data-rate="${r}" aria-pressed="${r === 1}">${r}&times;</button>`).join('')}
          <button type="button" class="chip" data-pl="restart">Restart</button>
        </div>
        <div class="pl-row" role="group" aria-label="A–B loop">
          <button type="button" class="chip" data-pl="a">Set A</button>
          <button type="button" class="chip" data-pl="b">Set B</button>
          <button type="button" class="chip" data-pl="loop" aria-pressed="false" disabled>Loop</button>
        </div>
        <p class="pl-ab" aria-live="polite">Tap <b>Set A</b> where the hard phrase starts and <b>Set B</b> where it ends, then <b>Loop</b>.</p>
      </div>`;

    // The video's frame and YouTube's player script load side by side, not
    // one after the other: the frame (the heavy part) starts at the tap, and
    // the script takes hold of it whenever it arrives. About 0.15–0.25 s
    // sooner to YouTube's play button (measured on the live page, AB#190).
    const frame = document.createElement('iframe');
    const q = new URLSearchParams({ enablejsapi: '1', playsinline: '1', rel: '0', origin: location.origin });
    frame.src = `${EMBED}${encodeURIComponent(id)}?${q}`;
    frame.title = `Video: ${title}`;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    const box = host.querySelector('.pl-frame');
    box.innerHTML = '';
    box.appendChild(frame);

    loadApi().then(YT => {
      if (current !== c) return;
      c.player = new YT.Player(frame, {
        events: {
          onReady: () => {
            if (current !== c) return;
            c.ready = true;
            host.querySelector('.pl-controls').hidden = false;
            try { c.player.playVideo(); } catch (e) { /* an iPhone may want its own tap on the video */ }
          },
          onError: e => { if (current === c) fallback(c, ERRORS[e && e.data] || 'YouTube couldn’t play this video here.'); },
        },
      });
    }).catch(() => {
      if (current === c) fallback(c, 'YouTube couldn’t be reached just now.');
    });
    return c;
  }

  function showAb(c) {
    const p = c.host.querySelector('.pl-ab');
    if (!p) return;
    if (c.a === null && c.b === null) return;
    const a = c.a === null ? '–' : mmss(c.a);
    const b = c.b === null ? '–' : mmss(c.b);
    p.innerHTML = `A <b>${a}</b> &middot; B <b>${b}</b>${c.loop ? ' &middot; looping' : ''}`;
    const loopBtn = c.host.querySelector('[data-pl="loop"]');
    loopBtn.disabled = !(c.a !== null && c.b !== null);
    loopBtn.setAttribute('aria-pressed', String(c.loop));
  }

  function watchLoop(c) {
    clearInterval(c.timer);
    if (!c.loop) return;
    c.timer = setInterval(() => {
      if (current !== c || !c.player || !c.loop) return;
      let t;
      try { t = c.player.getCurrentTime(); } catch (e) { return; }
      if (t >= c.b || t < c.a - 0.75) c.player.seekTo(c.a, true);
    }, 100);
  }

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-pl]');
    if (!btn || !current || !current.host.contains(btn) || !current.ready || !current.player) return;
    const c = current;
    const p = c.player;
    const now = () => { try { return p.getCurrentTime() || 0; } catch (err) { return 0; } };
    switch (btn.dataset.pl) {
      case 'rate':
        c.rate = Number(btn.dataset.rate);
        p.setPlaybackRate(c.rate);
        for (const b of c.host.querySelectorAll('[data-pl="rate"]')) b.setAttribute('aria-pressed', String(b === btn));
        break;
      case 'restart':
        p.seekTo(c.loop ? c.a : 0, true);
        p.playVideo();
        break;
      case 'a':
        c.a = now();
        if (c.b !== null && c.b <= c.a) c.b = null;
        if (c.b === null) c.loop = false;
        watchLoop(c);
        showAb(c);
        break;
      case 'b': {
        const t = now();
        if (c.a === null || t <= c.a + 0.3) {
          const msg = c.host.querySelector('.pl-ab');
          msg.textContent = c.a === null ? 'Set A first, where the phrase starts.' : 'B has to come after A: let the video play past the phrase, then tap Set B.';
          break;
        }
        c.b = t;
        c.loop = true;
        p.seekTo(c.a, true);
        p.playVideo();
        watchLoop(c);
        showAb(c);
        break;
      }
      case 'loop':
        if (c.a === null || c.b === null) break;
        c.loop = !c.loop;
        if (c.loop) { p.seekTo(c.a, true); p.playVideo(); }
        watchLoop(c);
        showAb(c);
        break;
      default:
    }
  });

  window.addEventListener('pagehide', () => { try { current && current.player && current.player.pauseVideo(); } catch (e) { /* gone */ } });

  window.mcChoirPlayer = { open, close, watchUrl, get current() { return current; } };
})();
