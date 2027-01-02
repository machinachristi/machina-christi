const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Procedural chant (camino-music.js). If that script ever fails to load the
// game still runs: every call below becomes a no-op.
const Music = window.CaminoMusic || {
  unlock() {}, start() {}, stop() {}, toggle() {}, isMuted() { return false; },
  blocked() { return false; }, state() { return 'none'; },
  setIntensity() {}, hit() {}, chime() {}, swell() {},
};

// ── Colors ─────────────────────────────────────────────────
const C = {
  grass:      '#3D5C32',
  pathLight:  '#C8A87A',
  pathMid:    '#B89860',
  pathDark:   '#987840',
  pathLine:   'rgba(152,120,64,0.4)',
  pathEdge:   '#7A6040',
  rock:       '#8A7A6A',
  rockHi:     '#A09080',
  puddle:     'rgba(55,95,155,0.8)',
  puddleHi:   'rgba(110,160,210,0.45)',
  crossGold:  '#C9A227',
  crossFaint: 'rgba(201,162,39,0.3)',
  churchWall: '#8A7256',
  churchWall2:'#9A8266',
  churchRoof: '#5A4632',
  churchDoor: '#3A2C1E',
  churchCross:'#6A5238',
  shellBody:  '#E8D5A3',
  shellLine:  '#B8986A',
  robe:       '#7A5C18',
  skin:       '#D4A574',
  hat:        '#4A3A10',
  staff:      '#5C4020',
  uiGold:     '#FFD700',
  uiCream:    '#E8D5A3',
  overlay:    'rgba(11,10,8,0.86)',
};

// Serif stack for the start / game-over screens, matching the site's pages.
const UI_SERIF = '"Iowan Old Style", Palatino, "Palatino Linotype", Georgia, serif';

// ── Layout ─────────────────────────────────────────────────
let W, H, pL, pR, pW;

function recalcLayout() {
  W = window.innerWidth;
  H = window.innerHeight;

  // Render at the device's true pixel density so it's crisp on Retina/mobile,
  // but keep drawing in CSS-pixel coordinates (W, H) via a scaled transform.
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width  = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  pW = Math.min(W * 0.72, 440);
  pL = (W - pW) / 2;
  pR = pL + pW;
}

window.addEventListener('resize', () => {
  recalcLayout();
  if (player) clampPlayer();
});
recalcLayout();

// ── State ──────────────────────────────────────────────────
let gameState = 'start';
let player, obstacles, collectibles, decorations, particles, floats, motes;
let score, speed, frame, scrollY;
let spawnTimer, collectTimer, decoTimer, moteTimer;
let nextVerse, verse;

// Scripture shown at distance milestones
const VERSES = [
  { t: 'I am the way, the truth, and the life.',        r: 'John 14:6' },
  { t: 'Your word is a lamp to my feet.',               r: 'Psalm 119:105' },
  { t: 'The Lord is my shepherd; I shall not want.',    r: 'Psalm 23:1' },
  { t: 'Walk by faith, not by sight.',                  r: '2 Cor 5:7' },
  { t: 'Be strong and courageous. Do not be afraid.',   r: 'Joshua 1:9' },
  { t: 'I can do all things through Christ.',            r: 'Phil 4:13' },
  { t: 'Come to me, all who are weary, and I will give you rest.', r: 'Matthew 11:28' },
  { t: 'The light shines in the darkness.',             r: 'John 1:5' },
];
const VERSE_EVERY = 100; // km between verses
let shake = 0;     // remaining shake frames
let flash = 0;     // remaining hit-flash frames
let lifeFlash = 0; // animates the life-lost indicator in the HUD
// Storage can throw when a browser blocks site data; the game must still run.
let bestScore = 0;
try { bestScore = Number(localStorage.getItem('camino_best') || 0); } catch (e) { /* storage blocked */ }

// First-play guide: walk the player through the four moves once, ever.
let tutorial = null;
const TUT_KEY = 'camino_tutorial_done';

const MAX_LIVES = 3;

// After dying, ignore restart input briefly so leftover swipes/keys don't
// skip past the score screen.
const RESTART_LOCK_FRAMES = 50; // ~0.8s at 60fps
let restartReadyAt = 0;
let gameOverAt = 0;             // frameCount when the player died

function canRestart() {
  return gameState !== 'playing' && frameCount >= restartReadyAt;
}

// Start / game-over buttons: sized so they can never run into the sound button
// (bottom-right) on a narrow phone.
function buttonW() {
  return Math.min(W * 0.62, 280, W - 2 * (MUTE_SIZE + muteMargin() + 10));
}

// Tap targets on the game-over screen, in CSS-pixel (viewport) coordinates.
// The canvas fills the whole viewport, so pointer coords map straight to these.
let gameOverButtons = null;
let startButton = null;   // the Start button on the first screen

function pointInRect(x, y, r) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// Opened from the Garden of Eden (AB#165): the garden lays this page over
// itself in a frame, at game.html?from=eden. Then the way home leads back to
// the garden — the game tells the garden's page it is over, and the garden
// takes the frame away. Opened by itself, everything is as it always was.
const FROM_EDEN = /[?&]from=eden\b/.test(location.search) && window.parent !== window;
const HOME_LABEL = FROM_EDEN ? 'Return to the garden' : 'Return home';

function goHome() {
  if (FROM_EDEN) {
    try {
      window.parent.postMessage({ type: 'station:close' }, location.origin);
      return;
    } catch (e) { /* no garden to tell — go home the usual way */ }
  }
  window.location.href = 'index.html';
}

// The first screen offers the way back (top-left). From the garden, it leads
// back into the garden, so walking into the waymarker by mistake is one tap
// to undo. Opened by itself (AB#176), it leads back to the page you came
// from, named (assets/back.js), or to Build, where Camino lives.
const BACK_ROOM = 'build.html';
function backLabel() {
  if (FROM_EDEN) return '‹ the garden';
  const name = window.siteBack && window.siteBack.name;
  return '‹ ' + (name || 'build');
}
function goBack() {
  if (FROM_EDEN) { goHome(); return; }
  if (window.siteBack) window.siteBack.go(BACK_ROOM);
  else window.location.href = BACK_ROOM;
}

let backButton = null;
function drawBackButton() {
  backButton = null;
  const size = Math.max(14, Math.min(W * 0.038, 16));
  const label = backLabel();
  ctx.save();
  ctx.font = `${size}px ${UI_SERIF}`;
  ctx.letterSpacing = `${size * 0.16}px`;
  const w = ctx.measureText(label).width + 30;
  const h = 44;
  const r = { x: Math.max(14, W * 0.035), y: Math.max(16, H * 0.022), w, h };
  roundRectPath(r.x, r.y, r.w, r.h, r.h / 2);
  ctx.fillStyle = 'rgba(11,10,8,0.4)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,213,163,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(232,213,163,0.85)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, r.x + 15, r.y + h / 2 + 1);
  ctx.restore();
  backButton = r;
}

const BASE_SPEED = 2.4;
const SPEED_INC  = 0.00045;

function startGame() {
  gameState    = 'playing';
  score        = 0;
  speed        = BASE_SPEED;
  frame        = 0;
  scrollY      = 0;
  spawnTimer   = 0;
  collectTimer = 50;
  decoTimer    = 0;
  moteTimer    = 0;
  obstacles    = [];
  collectibles = [];
  decorations  = [];
  particles    = [];
  floats       = [];
  motes        = [];
  shake        = 0;
  flash        = 0;
  nextVerse    = VERSE_EVERY;
  verse        = null;

  player = {
    x:        W / 2,
    y:        H * 0.74,
    targetX:  W / 2,
    targetY:  H * 0.74,
    size:     pW * 0.15,
    lives:    MAX_LIVES,
    hitTimer: 0,
  };
  lifeFlash = 0;

  // Only guide the very first journey; retries start straight away.
  let tutDone = false;
  try { tutDone = !!localStorage.getItem(TUT_KEY); } catch (e) { /* storage blocked */ }
  tutorial = tutDone
    ? null
    : { steps: ['left', 'right', 'up', 'down'], idx: 0 };

  Music.start();
}

function endGame() {
  Music.stop();
  gameState = 'gameover';
  gameOverAt = frameCount;
  restartReadyAt = frameCount + RESTART_LOCK_FRAMES;
  if (Math.floor(score) > bestScore) {
    bestScore = Math.floor(score);
    try { localStorage.setItem('camino_best', bestScore); } catch (e) { /* storage blocked */ }
  }
}

function clampPlayer() {
  const m = player.size * 0.55;
  player.targetX = Math.max(pL + m, Math.min(pR - m, player.targetX));
  player.targetY = Math.max(H * 0.12, Math.min(H * 0.88, player.targetY));
}

// ── Input ──────────────────────────────────────────────────
const SWIPE_MIN = 22;
let touch0 = null;

canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  touch0 = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}, { passive: false });

canvas.addEventListener('touchend', e => {
  e.preventDefault();
  if (!touch0) return;
  const end = e.changedTouches[0];
  const dx = end.clientX - touch0.x;
  const dy = end.clientY - touch0.y;
  touch0 = null;

  // Audio may only start from a *tap* (phones don't count a swipe as a
  // gesture), so every tap tries to unlock it. The sound button works on any
  // screen — but if sound is wanted and merely blocked, tapping it should turn
  // sound on, not mute it.
  const isTap = Math.abs(dx) < SWIPE_MIN && Math.abs(dy) < SWIPE_MIN;
  const wasBlocked = Music.blocked();
  Music.unlock();
  if (isTap && pointInRect(end.clientX, end.clientY, muteRect())) {
    if (!wasBlocked) Music.toggle();
    return;
  }
  // The first journey begins by tapping Start — a real tap, which is also what
  // lets the music start.
  if (gameState === 'start') {
    if (isTap && pointInRect(end.clientX, end.clientY, backButton)) goBack();
    else if (isTap && pointInRect(end.clientX, end.clientY, startButton)) startGame();
    return;
  }

  // On the game-over screen, only a tap on "Walk again" or "Return home"
  // does anything — swipes and taps elsewhere no longer restart by accident.
  if (gameState === 'gameover') {
    if (!canRestart()) return;
    const tap = Math.abs(dx) < SWIPE_MIN && Math.abs(dy) < SWIPE_MIN;
    if (tap && pointInRect(end.clientX, end.clientY, gameOverButtons && gameOverButtons.home)) {
      goHome();
    } else if (tap && pointInRect(end.clientX, end.clientY, gameOverButtons && gameOverButtons.again)) {
      startGame();
    }
    return;
  }
  handleInput(dx, dy);
}, { passive: false });

canvas.addEventListener('click', e => {
  const wasBlocked = Music.blocked();
  Music.unlock();
  if (pointInRect(e.clientX, e.clientY, muteRect())) { if (!wasBlocked) Music.toggle(); return; }
  if (!canRestart()) return;
  // Before the first game, only the Start button begins it.
  if (gameState === 'start') {
    if (pointInRect(e.clientX, e.clientY, backButton)) goBack();
    else if (pointInRect(e.clientX, e.clientY, startButton)) startGame();
    return;
  }
  if (gameState !== 'gameover') return;
  if (pointInRect(e.clientX, e.clientY, gameOverButtons && gameOverButtons.home)) {
    goHome();
  } else if (pointInRect(e.clientX, e.clientY, gameOverButtons && gameOverButtons.again)) {
    startGame();
  }
});

document.addEventListener('keydown', e => {
  Music.unlock();
  if (e.key === 'm' || e.key === 'M') { Music.toggle(); return; }
  if (e.altKey || e.ctrlKey || e.metaKey) return;   // the browser's own keys: Alt or Cmd with an arrow is its back
  const dirs = { ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0] };
  if (dirs[e.key]) {
    e.preventDefault();
    // handleInput()'s catch-all ("any input begins the game") is meant for
    // the start screen, not game-over — there, only the buttons restart.
    if (gameState === 'gameover') return;
    const [dx, dy] = dirs[e.key];
    handleInput(dx * 80, dy * 80);
  }
  if (e.key === ' ' && canRestart()) { e.preventDefault(); startGame(); }
  if ((e.key === 'Escape' || e.key === 'h' || e.key === 'H') && canRestart()) {
    e.preventDefault();
    // Escape on the first screen is the way back; H, and Escape at the
    // journey's end, lead home.
    if (e.key === 'Escape' && gameState === 'start') goBack();
    else goHome();
  }
});

function handleInput(dx, dy) {
  if (gameState !== 'playing') { if (canRestart()) startGame(); return; }
  if (Math.abs(dx) < SWIPE_MIN && Math.abs(dy) < SWIPE_MIN) return;

  const stepH = pW * 0.22;   // ~1.5 pilgrim widths — clears one obstacle per swipe
  const stepV = H  * 0.085;

  let action;
  if (Math.abs(dx) >= Math.abs(dy)) {
    action = dx > 0 ? 'right' : 'left';
    player.targetX += dx > 0 ? stepH : -stepH;
  } else {
    action = dy > 0 ? 'down' : 'up';
    player.targetY += dy > 0 ? stepV : -stepV;
  }
  clampPlayer();

  // Advance the first-play tutorial when the prompted move is performed.
  if (tutorial && action === tutorial.steps[tutorial.idx]) {
    tutorial.idx++;
    if (tutorial.idx >= tutorial.steps.length) {
      tutorial = null;
      try { localStorage.setItem(TUT_KEY, '1'); } catch (e) { /* storage blocked */ }
    }
  }
}

// ── Spawn ──────────────────────────────────────────────────
function spawnObstacle() {
  const isPuddle = Math.random() < 0.38;
  const w = isPuddle ? pW * 0.26 : pW * 0.14;
  const h = isPuddle ? pW * 0.12 : pW * 0.14;
  const margin = w * 0.5 + 4;

  let x = pL + margin + Math.random() * (pW - margin * 2);

  // Guarantee a navigable lane: if a recent obstacle is still near the top,
  // keep this one far enough away that the pilgrim can always slip between.
  const lane = player.size * 1.5 + w * 0.5;
  for (const o of obstacles) {
    if (o.y < H * 0.22 && Math.abs(o.x - x) < lane) {
      // shove to the side of the existing obstacle that has more room
      x = (o.x - pL) > pW / 2 ? o.x - lane : o.x + lane;
      x = Math.max(pL + margin, Math.min(pR - margin, x));
      break;
    }
  }

  obstacles.push({ type: isPuddle ? 'puddle' : 'rock', x, y: -h, w, h });
}

function spawnCollectible() {
  const isCross = Math.random() < 0.3;
  const size = pW * 0.11;
  const margin = size + 4;
  collectibles.push({
    type: isCross ? 'cross' : 'shell',
    x: pL + margin + Math.random() * (pW - margin * 2),
    y: -size,
    size,
    done: false,
  });
}

function spawnDecoration() {
  // Scatter churches randomly in the grass on either side.
  const grassL = pL;            // left grass width: 0..pL
  const grassR = W - pR;        // right grass width: pR..W
  const place = (gw, base) => {
    if (gw < W * 0.06) return;  // skip if grass strip too thin
    const size = W * (0.05 + Math.random() * 0.035);
    const x = base + size * 0.7 + Math.random() * Math.max(0, gw - size * 1.4);
    decorations.push({ x, y: -size, size });
  };
  if (Math.random() < 0.7) place(grassL, 0);
  if (Math.random() < 0.7) place(grassR, pR);
}

function drawChurch(x, y, size) {
  const w = size;
  const h = size * 1.1;
  ctx.save();

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.ellipse(x, y + h*0.52, w*0.6, h*0.1, 0, 0, Math.PI*2);
  ctx.fill();

  // Wall (base)
  const top = y - h*0.1;
  ctx.fillStyle = C.churchWall;
  ctx.fillRect(x - w*0.5, top, w, h*0.6);
  // shaded right face for depth
  ctx.fillStyle = C.churchWall2;
  ctx.fillRect(x - w*0.5, top, w*0.5, h*0.6);

  // Peaked roof
  ctx.fillStyle = C.churchRoof;
  ctx.beginPath();
  ctx.moveTo(x - w*0.58, top);
  ctx.lineTo(x,          top - h*0.34);
  ctx.lineTo(x + w*0.58, top);
  ctx.closePath();
  ctx.fill();

  // Door
  ctx.fillStyle = C.churchDoor;
  ctx.fillRect(x - w*0.13, top + h*0.28, w*0.26, h*0.32);

  // Steeple cross
  drawCross(x, top - h*0.46, h*0.26, C.churchCross, Math.max(1.5, size*0.05));

  ctx.restore();
}

// ── Particles ──────────────────────────────────────────────
function spawnParticles(x, y, color = '#D8C8A0', count = 14) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1.5 + Math.random() * 3.5;
    particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 22 + Math.random() * 10,
      max:  32,
      r:    2 + Math.random() * 2.5,
      color,
    });
  }
}

// ── Collision ──────────────────────────────────────────────
function hits(p, obj, shrink = 0.38) {
  const pw = p.size * shrink;
  const ow = (obj.w || obj.size) * 0.5;
  const oh = (obj.h || obj.size) * 0.5;
  return Math.abs(p.x - obj.x) < pw + ow
      && Math.abs(p.y - obj.y) < pw + oh;
}

// ── Update ─────────────────────────────────────────────────
// dt is a frame-rate-independent factor: 1.0 at 60fps, 0.5 at 120fps, etc.
// Every continuous motion is multiplied by dt so the game runs at the same
// real-world speed and stays smooth on any refresh rate or through frame drops.
function update(dt) {
  if (gameState !== 'playing') return;

  frame  += dt;
  speed   = BASE_SPEED + frame * SPEED_INC;
  Music.setIntensity((speed - BASE_SPEED) / 3);
  score  += speed * 0.011 * dt;
  scrollY = (scrollY + speed * dt) % (H * 0.13);

  if (player.hitTimer > 0) player.hitTimer -= dt;
  if (shake > 0) shake -= dt;
  if (flash > 0) flash -= dt;
  if (lifeFlash > 0) lifeFlash -= dt;

  // Glide pilgrim toward target (exponential smoothing, dt-corrected)
  const glide = 1 - Math.pow(1 - 0.22, dt);
  player.x += (player.targetX - player.x) * glide;
  player.y += (player.targetY - player.y) * glide;

  // Particles
  const damp = Math.pow(0.92, dt);
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= damp;
    p.vy *= damp;
    p.life -= dt;
  }
  particles = particles.filter(p => p.life > 0);

  // Floating score text drifts up and fades
  for (const f of floats) { f.y -= 1.1 * dt; f.life -= dt; }
  floats = floats.filter(f => f.life > 0);

  // Drifting light motes (grace in the air)
  moteTimer += dt;
  if (moteTimer >= 18) {
    moteTimer = 0;
    motes.push({
      x: pL + Math.random() * pW,
      y: -10,
      r: 1 + Math.random() * 2.5,
      vy: 0.4 + Math.random() * 0.6,
      sway: Math.random() * Math.PI * 2,
      a: 0.15 + Math.random() * 0.35,
    });
  }
  for (const m of motes) {
    m.y += m.vy * dt;
    m.sway += 0.03 * dt;
    m.x += Math.sin(m.sway) * 0.4 * dt;
  }
  motes = motes.filter(m => m.y < H + 10);

  // Scripture milestone
  if (score >= nextVerse) {
    const v = VERSES[Math.floor(nextVerse / VERSE_EVERY - 1) % VERSES.length];
    verse = { ...v, life: 220, max: 220 };
    Music.swell();
    nextVerse += VERSE_EVERY;
  }
  if (verse) { verse.life -= dt; if (verse.life <= 0) verse = null; }

  // Spawn timers
  spawnTimer += dt;
  const spawnInterval = Math.max(36, 88 - frame * 0.042);
  // Hold obstacles back while the first-play tutorial teaches the moves.
  if (!tutorial && spawnTimer >= spawnInterval) { spawnObstacle();  spawnTimer  = 0; }

  collectTimer += dt;
  if (collectTimer >= 105) { spawnCollectible(); collectTimer = 0; }

  decoTimer += dt;
  if (decoTimer >= 52) { spawnDecoration();  decoTimer  = 0; }

  // Scroll everything toward player
  for (const obj of obstacles)    obj.y += speed * dt;
  for (const obj of collectibles) obj.y += speed * dt;
  for (const obj of decorations)  obj.y += speed * dt;

  // Obstacle collision
  if (player.hitTimer <= 0) {
    for (const obs of obstacles) {
      if (hits(player, obs)) {
        player.lives--;
        player.hitTimer = 90;
        shake = 16;
        flash = 18;
        lifeFlash = 40;
        spawnParticles(player.x, player.y);
        Music.hit();
        obs.y = H + 200;
        if (player.lives <= 0) { endGame(); return; }
        break;
      }
    }
  }

  // Collectible collision (more forgiving hitbox)
  for (const col of collectibles) {
    if (!col.done && hits(player, col, 0.65)) {
      col.done   = true;
      const pts  = col.type === 'cross' ? 20 : 8;
      score     += pts;
      floats.push({ x: col.x, y: col.y, text: `+${pts}`, life: 45, max: 45 });
      Music.chime(col.type === 'cross');
      spawnParticles(col.x, col.y, '#FFE9A0', 8);
    }
  }

  // Cleanup
  const edge = H + 160;
  obstacles    = obstacles.filter(o => o.y < edge);
  collectibles = collectibles.filter(c => c.y < edge);
  decorations  = decorations.filter(d => d.y < edge);
}

// ── Draw helpers ───────────────────────────────────────────
function drawCross(x, y, size, color, lw) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth   = lw;
  ctx.lineCap     = 'square';
  ctx.beginPath();
  ctx.moveTo(x,             y - size * 0.5);
  ctx.lineTo(x,             y + size * 0.5);
  ctx.moveTo(x - size*0.34, y - size * 0.13);
  ctx.lineTo(x + size*0.34, y - size * 0.13);
  ctx.stroke();
  ctx.restore();
}

function drawCollectibleCross(x, y, size) {
  ctx.save();

  // Soft cream halo so the cross pops against the sandy path
  const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 1.1);
  glow.addColorStop(0,   'rgba(255,250,225,0.85)');
  glow.addColorStop(0.5, 'rgba(255,245,200,0.4)');
  glow.addColorStop(1,   'rgba(255,245,200,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, size * 1.1, 0, Math.PI * 2);
  ctx.fill();

  const lw = Math.max(3, size * 0.26);

  // Dark backing outline for contrast
  drawCross(x, y, size * 1.15, 'rgba(60,40,10,0.55)', lw + Math.max(2, size*0.1));
  // Gold cross on top
  drawCross(x, y, size * 1.15, C.crossGold, lw);

  ctx.restore();
}

function drawShell(x, y, size) {
  const r = size * 0.52;
  ctx.save();
  ctx.fillStyle   = C.shellBody;
  ctx.strokeStyle = C.shellLine;
  ctx.lineWidth   = 1;
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  for (let i = -2; i <= 2; i++) {
    const a = (i / 2.5) * (Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRock(x, y, w, h) {
  ctx.save();
  ctx.fillStyle = C.rock;
  ctx.beginPath();
  ctx.ellipse(x, y, w*0.5, h*0.5, 0.25, 0, Math.PI*2);
  ctx.fill();
  ctx.fillStyle = C.rockHi;
  ctx.beginPath();
  ctx.ellipse(x - w*0.13, y - h*0.18, w*0.22, h*0.17, -0.3, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();
}

function drawPuddle(x, y, w, h) {
  ctx.save();
  ctx.fillStyle = C.puddle;
  ctx.beginPath();
  ctx.ellipse(x, y, w*0.5, h*0.5, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.fillStyle = C.puddleHi;
  ctx.beginPath();
  ctx.ellipse(x - w*0.14, y - h*0.12, w*0.19, h*0.17, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();
}

function drawPilgrim(x, y, size, hitTimer) {
  const blink = hitTimer > 0 && Math.floor(hitTimer / 5) % 2 === 0;
  if (blink) return;

  ctx.save();

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x + size*0.07, y + size*0.38, size*0.3, size*0.09, 0, 0, Math.PI*2);
  ctx.fill();

  // Robe
  ctx.fillStyle = C.robe;
  ctx.beginPath();
  ctx.ellipse(x, y, size*0.3, size*0.4, 0, 0, Math.PI*2);
  ctx.fill();

  // Cross emblem on robe
  drawCross(x, y + size*0.04, size*0.3, C.crossGold, Math.max(1.5, size*0.065));

  // Head
  ctx.fillStyle = C.skin;
  ctx.beginPath();
  ctx.arc(x, y - size*0.36, size*0.17, 0, Math.PI*2);
  ctx.fill();

  // Hat brim
  ctx.fillStyle = C.hat;
  ctx.beginPath();
  ctx.ellipse(x, y - size*0.47, size*0.23, size*0.057, 0, 0, Math.PI*2);
  ctx.fill();

  // Hat crown
  ctx.fillRect(x - size*0.12, y - size*0.64, size*0.24, size*0.18);

  // Shell badge on hat
  ctx.fillStyle = C.shellBody;
  ctx.beginPath();
  ctx.arc(x, y - size*0.55, size*0.055, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Staff
  ctx.strokeStyle = C.staff;
  ctx.lineWidth   = Math.max(1.5, size * 0.048);
  ctx.lineCap     = 'round';
  ctx.beginPath();
  ctx.moveTo(x + size*0.27, y - size*0.28);
  ctx.lineTo(x + size*0.34, y + size*0.5);
  ctx.stroke();

  ctx.restore();
}

// ── Background ─────────────────────────────────────────────
function drawBackground() {
  // Grass
  ctx.fillStyle = C.grass;
  ctx.fillRect(0, 0, W, H);

  // Path gradient
  const pg = ctx.createLinearGradient(pL, 0, pR, 0);
  pg.addColorStop(0,   C.pathDark);
  pg.addColorStop(0.5, C.pathLight);
  pg.addColorStop(1,   C.pathDark);
  ctx.fillStyle = pg;
  ctx.fillRect(pL, 0, pW, H);

  // Scrolling lane lines
  ctx.strokeStyle = C.pathLine;
  ctx.lineWidth   = 1;
  const gap = H * 0.13;
  for (let i = -1; i < 10; i++) {
    const y = (i * gap + scrollY) % (H + gap * 2) - gap;
    ctx.beginPath();
    ctx.moveTo(pL + 5, y);
    ctx.lineTo(pR - 5, y);
    ctx.stroke();
  }

  // Path edges
  ctx.strokeStyle = C.pathEdge;
  ctx.lineWidth   = 2.5;
  ctx.beginPath(); ctx.moveTo(pL, 0); ctx.lineTo(pL, H); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(pR, 0); ctx.lineTo(pR, H); ctx.stroke();

  // Divine light from above — heaven drawing the pilgrim forward
  const glow = ctx.createRadialGradient(W/2, -H*0.05, 0, W/2, -H*0.05, H*0.6);
  glow.addColorStop(0,   'rgba(255,244,200,0.55)');
  glow.addColorStop(0.4, 'rgba(255,240,190,0.22)');
  glow.addColorStop(1,   'rgba(255,240,190,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H * 0.6);
}

// ── HUD ────────────────────────────────────────────────────
function drawHUD() {
  ctx.fillStyle = C.uiGold;
  ctx.font      = `bold ${Math.max(14, W*0.048)}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText(`${Math.floor(score)} km`, W*0.04, H*0.068);

  const lw      = Math.max(2, W * 0.009);
  const size    = W * 0.05;
  const spacing = W * 0.078;
  const x0      = W - W*0.055;   // rightmost slot
  const y       = H * 0.052;

  // Remaining lives briefly pulse when one is lost, drawing the eye to the HUD
  const pulse = lifeFlash > 0
    ? 1 + Math.sin((40 - lifeFlash) * 0.45) * 0.13 * (lifeFlash / 40)
    : 1;

  // Always show all MAX_LIVES slots: filled = life remaining, faint = lost.
  // Keeping empty slots visible makes "you have 3, you lost one" obvious.
  for (let i = 0; i < MAX_LIVES; i++) {
    const x = x0 - i * spacing;
    if (i < player.lives) drawCross(x, y, size * pulse, C.uiGold, lw);
    else                  drawCross(x, y, size, 'rgba(255,215,0,0.2)', lw);
  }

  // Flash the just-lost slot: a red cross expanding and fading away
  if (lifeFlash > 0) {
    const t = lifeFlash / 40;                  // 1 → 0
    const x = x0 - player.lives * spacing;
    drawCross(x, y, size * (1 + (1 - t) * 0.5), `rgba(220,60,40,${t})`, lw + 1);

    // Floating "−1" rising above the lives
    ctx.globalAlpha = t;
    ctx.fillStyle = '#E84A3A';
    ctx.font = `bold ${W*0.05}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('−1', x, y - (1 - t) * H * 0.045);
    ctx.globalAlpha = 1;
  }
}

// ── Sound button ───────────────────────────────────────────
const AUDIO_DEBUG = /[?&]audiodebug\b/.test(location.search);   // ?audiodebug shows the audio state
// A 44px speaker toggle at the bottom-right, drawn on every screen so sound can be
// switched off before a journey starts. (Keyboard: M.)
const MUTE_SIZE = 44;
function muteMargin() { return Math.max(14, Math.min(W * 0.04, 24)); }
function muteRect() {
  const m = muteMargin();
  // Sits a little higher than the margin so a phone's home bar doesn't crowd it.
  const bottom = Math.max(28, H * 0.045);
  return { x: W - m - MUTE_SIZE, y: H - bottom - MUTE_SIZE, w: MUTE_SIZE, h: MUTE_SIZE };
}

function drawMuteButton() {
  const r = muteRect();
  const muted = Music.isMuted();
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(11,10,8,0.4)';
  roundRectPath(r.x, r.y, r.w, r.h, 12);
  ctx.fill();

  // Sound is on but the phone hasn't allowed it yet: pulse and say so.
  if (Music.blocked()) {
    const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.12);
    ctx.strokeStyle = `rgba(255,215,0,${0.35 + 0.55 * pulse})`;
    ctx.lineWidth = 2;
    roundRectPath(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
    ctx.stroke();
    ctx.fillStyle = C.uiCream;
    ctx.font = `italic ${Math.max(14, Math.min(W * 0.04, 16))}px ${UI_SERIF}`;
    ctx.textAlign = 'right';
    ctx.fillText('tap for sound', r.x - 12, r.y + r.h / 2 + 5);
    ctx.fillStyle = 'rgba(11,10,8,0.4)';
  }

  ctx.strokeStyle = ctx.fillStyle = muted ? 'rgba(232,213,163,0.55)' : C.uiGold;
  ctx.lineWidth = 2;
  ctx.lineCap = ctx.lineJoin = 'round';
  // speaker body
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy - 4);
  ctx.lineTo(cx - 5, cy - 4);
  ctx.lineTo(cx + 1, cy - 9);
  ctx.lineTo(cx + 1, cy + 9);
  ctx.lineTo(cx - 5, cy + 4);
  ctx.lineTo(cx - 10, cy + 4);
  ctx.closePath();
  ctx.fill();
  if (muted) {
    ctx.beginPath();                       // slash
    ctx.moveTo(cx + 6, cy - 5); ctx.lineTo(cx + 14, cy + 5);
    ctx.moveTo(cx + 14, cy - 5); ctx.lineTo(cx + 6, cy + 5);
    ctx.stroke();
  } else {
    ctx.beginPath();                       // sound waves
    ctx.arc(cx + 2, cy, 6, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 2, cy, 11, -0.9, 0.9);
    ctx.stroke();
  }
  if (AUDIO_DEBUG) {
    ctx.fillStyle = C.uiCream;
    ctx.font = '14px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`audio: ${Music.state()}${Music.blocked() ? ' (blocked)' : ''}`, 12, 22);
  }
  ctx.restore();
}

// ── First-play tutorial ────────────────────────────────────
// Prompts the four moves one at a time; obstacles are paused until done.
function drawTutorial() {
  const prompts = {
    left:  { label: 'Swipe left',  icon: 'left'  },
    right: { label: 'Swipe right', icon: 'right' },
    up:    { label: 'Swipe up',    icon: 'up'    },
    down:  { label: 'Swipe down',  icon: 'down'  },
  };
  const step = tutorial.steps[tutorial.idx];
  const { label, icon } = prompts[step];

  ctx.save();

  // Dim banner so the prompt reads clearly over the path.
  ctx.fillStyle = 'rgba(10,20,50,0.4)';
  ctx.fillRect(0, H * 0.4, W, H * 0.16);

  const pulse = 1 + Math.sin(frameCount * 0.08) * 0.05;
  const fs    = Math.min(W * 0.075, 34) * pulse;
  ctx.font = `bold ${fs}px sans-serif`;
  ctx.textAlign = 'left';
  const tw   = ctx.measureText(label).width;
  const box  = fs * 1.25;          // the arrow tile, drawn the same for all four moves
  const gap  = fs * 0.55;
  const x0   = W / 2 - (tw + gap + box) / 2;
  const base = H * 0.475;
  // Left/up moves lead with the arrow; right/down moves end with it.
  const arrowFirst = icon === 'left' || icon === 'up';
  const tx = arrowFirst ? x0 + box + gap : x0;
  const bx = arrowFirst ? x0 : x0 + tw + gap;
  const by = base - fs * 0.78;

  ctx.fillStyle = C.uiGold;
  ctx.fillText(label, tx, base);
  drawArrowTile(bx, by, box, icon);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = `${Math.min(W * 0.04, 18)}px sans-serif`;
  ctx.fillText(`Learn the way   ·   ${tutorial.idx + 1} / ${tutorial.steps.length}`, W / 2, H * 0.53);

  ctx.restore();
}

// A blue rounded tile with a white arrowhead — one look for every direction
// (the old text glyphs rendered differently per arrow on phones).
function drawArrowTile(x, y, size, dir) {
  const g = ctx.createLinearGradient(x, y, x, y + size);
  g.addColorStop(0, '#4D93F2');
  g.addColorStop(1, '#2A66D2');
  ctx.fillStyle = g;
  roundRectPath(x, y, size, size, size * 0.22);
  ctx.fill();

  const cx = x + size / 2, cy = y + size / 2, h = size * 0.27;
  const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir];
  const px = -dy, py = dx;                      // perpendicular
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(cx + dx * h,            cy + dy * h);
  ctx.lineTo(cx - dx * h + px * h,   cy - dy * h + py * h);
  ctx.lineTo(cx - dx * h - px * h,   cy - dy * h - py * h);
  ctx.closePath();
  ctx.fill();
}

// ── Start screen ───────────────────────────────────────────
function drawStart() {
  ctx.fillStyle = C.grass;
  ctx.fillRect(0, 0, W, H);
  const pg = ctx.createLinearGradient(pL, 0, pR, 0);
  pg.addColorStop(0, C.pathDark); pg.addColorStop(0.5, C.pathLight); pg.addColorStop(1, C.pathDark);
  ctx.fillStyle = pg;
  ctx.fillRect(pL, 0, pW, H);

  ctx.fillStyle = C.overlay;
  ctx.fillRect(0, 0, W, H);

  const crossSize = Math.min(H * 0.17, W * 0.38);
  drawCross(W/2, H*0.27, crossSize, C.crossGold, Math.max(5, crossSize*0.05));

  // Letter-spaced capitals, like the site's pages. Canvas letterSpacing also
  // pads after the last glyph, so nudge x by half a space to stay centred.
  const titleSize = Math.min(W*0.125, 60);
  const titleLs   = titleSize * 0.24;
  ctx.fillStyle     = C.crossGold;
  ctx.font          = `${titleSize}px ${UI_SERIF}`;
  ctx.textAlign     = 'center';
  ctx.letterSpacing = `${titleLs}px`;
  ctx.fillText('CAMINO', W/2 + titleLs/2, H*0.51);
  ctx.letterSpacing = '0px';

  ctx.fillStyle = 'rgba(232,213,163,0.75)';
  ctx.font      = `italic ${Math.min(W*0.048, 21)}px ${UI_SERIF}`;
  ctx.fillText('the pilgrim’s road', W/2, H*0.575);

  // Lives legend: show the three crosses so players learn the life system
  const lcSize = Math.min(W*0.05, 24);
  const lcGap  = lcSize * 1.6;
  const lcY    = H * 0.655;
  const lw     = Math.max(1.5, W*0.007);
  for (let i = 0; i < MAX_LIVES; i++) {
    drawCross(W/2 + (i - 1) * lcGap, lcY, lcSize, C.crossGold, lw);
  }
  ctx.fillStyle = 'rgba(232,213,163,0.6)';
  ctx.font      = `italic ${Math.min(W*0.04, 16)}px ${UI_SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText('three lives — mind the rocks and water', W/2, H*0.705);

  if (bestScore > 0) {
    ctx.fillStyle = 'rgba(232,213,163,0.85)';
    ctx.font      = `${Math.min(W*0.042, 18)}px ${UI_SERIF}`;
    ctx.fillText(`farthest walk · ${bestScore} km`, W/2, H*0.762);
  }

  // Start button, styled like the game-over buttons.
  const bw = buttonW();
  const bh = Math.min(H * 0.078, 54);
  startButton = { x: W/2 - bw/2, y: H * 0.845 - bh/2, w: bw, h: bh };
  drawButton(startButton, 'Start', true, 1);

  ctx.fillStyle = 'rgba(232,213,163,0.6)';
  ctx.font      = `italic ${Math.min(W*0.042, 17)}px ${UI_SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText('then swipe to guide the pilgrim', W/2, H*0.935);
}

// ── Game over screen ───────────────────────────────────────
function roundRectPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y,     x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x,     y + h, r);
  ctx.arcTo(x,     y + h, x,     y,     r);
  ctx.arcTo(x,     y,     x + w, y,     r);
  ctx.closePath();
}

// A tappable pill on the game-over screen. Primary = warm gold fill, secondary
// = outline only. `fade` eases it in once the restart lockout has cleared.
function drawButton(r, label, primary, fade) {
  roundRectPath(r.x, r.y, r.w, r.h, r.h / 2);

  if (primary) {
    ctx.fillStyle   = `rgba(201,162,39,${0.14 * fade})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(201,162,39,${0.85 * fade})`;
    ctx.lineWidth   = 1;
    ctx.stroke();
    ctx.fillStyle   = `rgba(232,213,163,${fade})`;
  } else {
    ctx.strokeStyle = `rgba(232,213,163,${0.35 * fade})`;
    ctx.lineWidth   = 1;
    ctx.stroke();
    ctx.fillStyle   = `rgba(232,213,163,${0.75 * fade})`;
  }

  ctx.font         = `${Math.min(W * 0.046, 20)}px ${UI_SERIF}`;
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
  ctx.textBaseline = 'alphabetic';   // restore default for later draws
}

function drawGameOver() {
  // Ease the whole screen in over ~0.5s so it doesn't appear abruptly.
  const fadeIn = Math.min(1, (frameCount - gameOverAt) / 30);

  ctx.save();
  ctx.globalAlpha = fadeIn;

  ctx.fillStyle = C.overlay;
  ctx.fillRect(0, 0, W, H);

  const crossSize = Math.min(H * 0.12, W * 0.28);
  drawCross(W/2, H*0.26, crossSize, C.crossGold, Math.max(4, crossSize*0.05));

  // Letter-spaced capitals, like the start screen and the site's pages.
  const goSize = Math.min(W*0.085, 40);
  const goLs   = goSize * 0.2;
  ctx.fillStyle     = C.crossGold;
  ctx.font          = `${goSize}px ${UI_SERIF}`;
  ctx.textAlign     = 'center';
  ctx.letterSpacing = `${goLs}px`;
  ctx.fillText('JOURNEY’S END', W/2 + goLs/2, H*0.46);
  ctx.letterSpacing = '0px';

  ctx.fillStyle = 'rgba(232,213,163,0.95)';
  ctx.font      = `${Math.min(W*0.058, 26)}px ${UI_SERIF}`;
  ctx.fillText(`${Math.floor(score)} km walked`, W/2, H*0.565);

  const isBest = Math.floor(score) >= bestScore && bestScore > 0;
  ctx.fillStyle = isBest ? C.crossGold : 'rgba(232,213,163,0.6)';
  ctx.font      = `italic ${Math.min(W*0.042, 18)}px ${UI_SERIF}`;
  ctx.fillText(isBest ? '✦ a new farthest walk ✦' : `farthest walk · ${bestScore} km`, W/2, H*0.645);

  // Only offer the next step once the input lockout has cleared, fading the
  // choices in so they read as "now you may choose" rather than instant taps.
  gameOverButtons = null;
  if (canRestart()) {
    const fade = Math.min(1, (frameCount - restartReadyAt) / 25);

    const bw = buttonW();
    const bh = Math.min(H * 0.078, 54);
    const cx = W / 2;
    const y1 = H * 0.74;
    const y2 = y1 + bh + Math.min(H * 0.022, 16);

    const again = { x: cx - bw / 2, y: y1 - bh / 2, w: bw, h: bh };
    const home  = { x: cx - bw / 2, y: y2 - bh / 2, w: bw, h: bh };
    gameOverButtons = { again, home };

    drawButton(again, 'Walk again',  true,  fade);
    drawButton(home,  HOME_LABEL, false, fade);
  }

  ctx.restore();
}

// ── Render ─────────────────────────────────────────────────
function render() {
  ctx.clearRect(0, 0, W, H);

  if (gameState === 'start') { drawStart(); drawBackButton(); drawMuteButton(); return; }

  // Screen shake offset
  ctx.save();
  if (shake > 0) {
    const m = shake * 0.6;
    ctx.translate((Math.random()-0.5) * m, (Math.random()-0.5) * m);
  }

  drawBackground();

  // Light motes drifting in the holy light
  for (const m of motes) {
    ctx.globalAlpha = m.a;
    ctx.fillStyle = '#FFF6D0';
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const d of decorations) {
    drawChurch(d.x, d.y, d.size);
  }

  for (const o of obstacles) {
    if (o.type === 'rock') drawRock(o.x, o.y, o.w, o.h);
    else drawPuddle(o.x, o.y, o.w, o.h);
  }

  for (const c of collectibles) {
    if (c.done) continue;
    if (c.type === 'cross') drawCollectibleCross(c.x, c.y, c.size);
    else drawShell(c.x, c.y, c.size);
  }

  drawPilgrim(player.x, player.y, player.size, player.hitTimer);

  // Impact particles
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color || '#E8D5A3';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating score text
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.max(14, pW*0.07)}px sans-serif`;
  for (const f of floats) {
    ctx.globalAlpha = Math.min(1, f.life / 20);
    ctx.fillStyle = C.uiGold;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore(); // end shake

  // Red vignette flash on hit (drawn over the shaken world, full screen)
  if (flash > 0) {
    const a = (flash / 18) * 0.5;
    const vg = ctx.createRadialGradient(W/2, H/2, Math.min(W,H)*0.25, W/2, H/2, Math.max(W,H)*0.65);
    vg.addColorStop(0, 'rgba(120,90,40,0)');
    vg.addColorStop(1, `rgba(90,60,25,${a})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  drawHUD();
  if (verse) drawVerse();
  if (tutorial && gameState === 'playing') drawTutorial();

  if (gameState === 'gameover') drawGameOver();
  drawMuteButton();
}

function drawVerse() {
  // Fade in over first 40 frames, hold, fade out over last 50.
  // Peak opacity capped below 1 so the path stays visible behind it.
  const PEAK = 0.7;
  let a = PEAK;
  if (verse.life > verse.max - 40) a = PEAK * (verse.max - verse.life) / 40;
  else if (verse.life < 50)        a = PEAK * verse.life / 50;
  a = Math.max(0, Math.min(PEAK, a));

  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';

  // Wrap the verse text to the path width
  const maxW = pW * 0.92;
  const fontSize = Math.min(W * 0.058, 26);
  ctx.font = `italic ${fontSize}px Georgia, serif`;
  const words = verse.t.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);

  const lineH = fontSize * 1.35;
  const blockH = lines.length * lineH + fontSize * 1.6;
  const cy = H * 0.3 - blockH / 2;

  // Very light panel — just enough for legibility without hiding the path
  ctx.fillStyle = 'rgba(20,30,55,0.22)';
  const pad = fontSize * 0.9;
  ctx.fillRect(W/2 - maxW/2 - pad, cy - pad, maxW + pad*2, blockH + pad);

  ctx.fillStyle = C.uiCream;
  lines.forEach((ln, i) => ctx.fillText(ln, W/2, cy + fontSize + i * lineH));

  ctx.fillStyle = C.uiGold;
  ctx.font = `${fontSize * 0.78}px Georgia, serif`;
  ctx.fillText(`— ${verse.r}`, W/2, cy + fontSize + lines.length * lineH + fontSize * 0.4);

  ctx.restore();
}

// ── Loop ───────────────────────────────────────────────────
let frameCount = 0;
let lastTime = performance.now();

function loop(now) {
  // dt = elapsed time as a fraction of one 60fps frame (16.67ms).
  // Capped at 3 so a long pause (tab backgrounded) can't teleport the world.
  // Floored at 0: the first frame's timestamp can predate lastTime, which made
  // frameCount briefly negative and blocked starting for a moment.
  const dt = Math.max(0, Math.min((now - lastTime) / (1000 / 60), 3));
  lastTime = now;
  frameCount += dt;

  update(dt);
  render();
  if (!toldReady) tellReady();
  requestAnimationFrame(loop);
}

// From the garden (AB#165): once the first picture has really been drawn, the
// game says so, and only then does the garden lift its veil. A page that
// arrives broken never says it, so the garden keeps the visitor.
let toldReady = false;
function tellReady() {
  toldReady = true;
  if (!FROM_EDEN) return;
  try { window.parent.postMessage({ type: 'station:ready' }, location.origin); } catch (e) { /* no garden to tell */ }
}

requestAnimationFrame(loop);
