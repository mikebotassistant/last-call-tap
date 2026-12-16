/* Last Call Tap: game loop, input, scoring, screens. */
(function () {
  'use strict';
  const Art = window.LCArt, Sound = window.LCAudio, Board = window.LCBoard, Crowd = window.LCCrowd;
  const { HAND_X, LANE_Y, MOUTH, ITEMS } = Art;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = k => k * k * (3 - 2 * k);
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- tuning ---------- */
  const SPEED_START = 230, SPEED_MAX = 600;      // u per second
  const BEER_POINTS = 100, PERFECT_POINTS = 50;
  const COMBO_STEP = 5, MULT_MAX = 8;
  const GRAB_COOLDOWN = 0.24;                    // seconds lost to grabbing air
  const LIFT = 0.1, SIP = 0.3, DONE = 0.42;      // drink animation keyframes
  const LIVES = 3;                               // beers he can miss
  const LIFE_STREAK = 10;                        // beers in a row that refill a mug
  // New bad drinks join in this order, one every few seconds.
  const BAD_ORDER = ['poison', 'sauce', 'water', 'bleach', 'oil', 'pickle', 'syrup', 'milk', 'soap', 'vinegar'];
  const BAD_START = 3, BAD_EVERY = 4;
  const OUT_OF_LIVES = { title: 'Out of mugs!', line: 'Three beers slid right past him. He’s taking his business elsewhere.' };

  const speedAt = t => Math.min(SPEED_MAX, SPEED_START + 300 * (1 - Math.exp(-t / 55)) + t * 0.5);
  const heatOf = () => (game.speed - SPEED_START) / (SPEED_MAX - SPEED_START);
  // Windows widen a little in distance as speed climbs, but shrink in time.
  const goodWindow = s => 29 + s * 0.03;
  const perfectWindow = s => 8 + s * 0.014;
  const multFor = combo => Math.min(MULT_MAX, 1 + Math.floor(combo / COMBO_STEP));

  /* ---------- state ---------- */
  let mode = 'menu';   // menu | play | dying | paused | over
  let game, held, guy, parts, pops, flash = 0, shake = 0, clock = 0, last = 0, overAt = 0, pending = false;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  function reset() {
    game = { t: 0, lives: LIVES, speed: SPEED_START, score: 0, combo: 0, best: 0, beers: 0, perfects: 0, items: [], gap: 0, made: 0, badRun: 0, cool: 0, deadT: 0, killer: null };
    held = null; parts = []; pops = [];
    guy = { look: 0, mood: 'idle', moodT: 0, sick: 0, skin: null, buzz: 0, slump: 0, t: clock, reach: 0 };
    Crowd.reset();
  }

  /* ---------- canvas ---------- */
  const canvas = $('stage'), ctx = canvas.getContext('2d');
  const room = document.createElement('canvas'), counter = document.createElement('canvas');
  const view = { u: 1, ox: 0, oy: 0, L: 0, R: 0, T: 0, B: 0 };

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    // Portrait needs extra headroom so the HUD clears the neon sign.
    const u = Math.min(w / 360, h / (h > w ? 700 : 620));
    Object.assign(view, { u: u * dpr, ox: w * dpr / 2, oy: h * dpr * 0.62 });
    view.L = -w / 2 / u; view.R = w / 2 / u; view.T = -h * 0.62 / u; view.B = h * 0.38 / u;
    for (const [cv, paint] of [[room, Art.paintRoom], [counter, Art.paintCounter]]) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      const c = cv.getContext('2d');
      c.setTransform(view.u, 0, 0, view.u, view.ox, view.oy);
      paint(c, view);
    }
    Crowd.resize(view, room);
    canvas.width = room.width; canvas.height = room.height;
  }

  /* ---------- gameplay ---------- */
  function spawn() {
    const n = game.made++;
    const badChance = n < 3 ? 0 : clamp(0.24 + game.t * 0.003, 0, 0.45);
    let type;
    // The fourth glass is always bad so every run introduces the threat early.
    if (n === 3 || (Math.random() < badChance && game.badRun < 3)) {
      game.badRun++;
      const unlocked = Math.min(BAD_ORDER.length, BAD_START + Math.floor(game.t / BAD_EVERY));
      type = BAD_ORDER[Math.floor(Math.random() * unlocked)];
    } else {
      game.badRun = 0;
      type = Math.random() < 0.6 ? 'lager' : 'amber';
    }
    game.items.push({ type, good: !!ITEMS[type].good, x: view.L - 45, passed: false });
    const beat = 1.15 - 0.6 * heatOf();
    game.gap = Math.max(140, game.speed * beat * rand(0.75, 1.35));
  }

  function setMood(mood, time) { guy.mood = mood; guy.moodT = time; }

  function tap(timeStamp) {
    if (mode !== 'play' || game.cool > 0) return;
    // Judge where the glass was when the finger landed, not at the next frame.
    const lead = game.speed * clamp((timeStamp - last) / 1000, 0, 0.05) || 0;
    let target = null, off = Infinity;
    for (const it of game.items) {
      const d = it.x + lead - HAND_X;
      if (!it.passed && Math.abs(d) < Math.abs(off)) { target = it; off = d; }
    }
    if (!target || Math.abs(off) > goodWindow(game.speed)) {
      game.cool = GRAB_COOLDOWN; guy.reach = 1;
      Sound.play('whiff');
      if (target && Math.abs(off) < goodWindow(game.speed) * 2) pop(off < 0 ? 'Too early' : 'Too late', HAND_X, -22, '#ffe2b0', 17);
      return;
    }
    drink(target, Math.abs(off) <= perfectWindow(game.speed));
  }

  function drink(it, perfect) {
    game.items.splice(game.items.indexOf(it), 1);
    if (held && held.t < SIP) tossMug(held.type);
    held = { type: it.type, t: 0, x: it.x, perfect };
    if (!it.good) return die(it.type);
    setMood('drink', SIP);
    if (mode !== 'play') return;

    const before = multFor(game.combo);
    game.combo++; game.beers++;
    game.best = Math.max(game.best, game.combo);
    if (game.combo % LIFE_STREAK === 0) Crowd.react('roar');
    else if (game.combo % COMBO_STEP === 0) Crowd.react('cheer');
    else if (perfect) Crowd.react('nice');
    const mult = multFor(game.combo);
    const points = (BEER_POINTS + (perfect ? PERFECT_POINTS : 0)) * mult;
    game.score += points;
    guy.buzz = Math.min(1, guy.buzz + 0.03);
    Sound.play('drink', game.combo);
    spray(it.x, LANE_Y - 50, perfect ? 16 : 8, '#fff6e0', 120);
    if (perfect) {
      game.perfects++;
      Sound.play('perfect');
      spray(it.x, LANE_Y - 45, 12, '#ffc93c', 190);
      pop('Perfect', HAND_X, -42, '#ffd45e', 26);
    }
    pop('+' + points, HAND_X, perfect ? -18 : -30, '#fff3d6', 20);
    if (mult > before) {
      Sound.play('levelUp');
      restartAnim('bump');
      pop('×' + mult + ' multiplier', 0, 122, '#ffd45e', 26);
      navigator.vibrate && navigator.vibrate(20);
    }
    const refill = game.combo % LIFE_STREAK === 0 && game.lives < LIVES;
    if (refill) game.lives++;
    hud();
    if (refill) {
      const mug = $('lives').children[game.lives - 1];
      mug.classList.remove('refill');
      void mug.getBoundingClientRect();
      mug.classList.add('refill');
      Sound.play('life');
      pop('+1 life', 0, 162, '#a8f08a', 32, 1.5);
      $('live').textContent = `Life regained. ${game.lives} left.`;
    }
  }

  function missed(it) {
    if (mode !== 'play') return;
    game.lives--;
    pop('Missed!', HAND_X + 45, -38, '#ff9a80', 22);
    pop(game.lives ? game.lives + ' left' : 'None left', HAND_X + 45, -14, '#ffcbb8', 17);
    if (game.combo > 1) restartAnim('broke');
    game.combo = 0;
    setMood('angry', 0.6);
    flash = 0.5;
    Crowd.react('groan');
    Sound.play('miss');
    navigator.vibrate && navigator.vibrate(60);
    hud();
    if (game.lives <= 0) runOut();
    else $('live').textContent = `Missed. ${game.lives} left.`;
  }

  /* Third miss: no poisoning, he has just had enough. killer stays null. */
  function runOut() {
    mode = 'dying';
    game.deadT = 0;
    setMood('angry', 9);
    Crowd.react('shock');
    Sound.play('closed');
    $('pauseBtn').classList.add('hidden');
  }

  function die(type) {
    mode = 'dying';
    game.killer = type; game.deadT = 0;
    guy.skin = ITEMS[type].skin;
    setMood('drink', 0.32);
    flash = 1; shake = calm.matches ? 0 : 1;
    Crowd.react('shock');
    Sound.play('death');
    navigator.vibrate && navigator.vibrate([60, 40, 120]);
    $('pauseBtn').classList.add('hidden');
  }

  /* ---------- effects ---------- */
  function pop(text, x, y, color, size, life = 0.9) { pops.push({ text, x, y, color, size, life, t: 0 }); }
  function spray(x, y, n, color, power) {
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI, 0);
      parts.push({ x, y, vx: Math.cos(a) * rand(0.3, 1) * power, vy: Math.sin(a) * rand(0.4, 1) * power - 40, r: rand(1.5, 4), color, t: 0, life: rand(0.35, 0.7) });
    }
  }
  function tossMug(type) {
    parts.push({ mug: type, x: 48, y: -185, vx: rand(170, 250), vy: -230, rot: -0.6, vr: rand(6, 10), color: '', t: 0, life: 0.8 });
  }

  /* ---------- update ---------- */
  function update(dt) {
    clock += dt;
    guy.t = clock;
    Crowd.update(dt);
    game.cool = Math.max(0, game.cool - dt);
    guy.reach = Math.max(0, guy.reach - dt / GRAB_COOLDOWN);
    flash = Math.max(0, flash - dt * 2.5);
    shake = Math.max(0, shake - dt * 2.2);
    if (guy.moodT > 0 && (guy.moodT -= dt) <= 0) {
      guy.mood = held && held.perfect && !game.killer ? 'happy' : 'idle';
      if (guy.mood === 'happy') { guy.moodT = 0.35; held.perfect = false; }
    }

    if (mode === 'play') { game.t += dt; game.speed = speedAt(game.t); }
    if (mode === 'play' || mode === 'menu' || mode === 'dying') {
      const step = game.speed * dt * (mode === 'dying' ? Math.max(0, 1 - game.deadT * 1.6) : 1);
      if (mode !== 'dying') { game.gap -= step; if (game.gap <= 0) spawn(); }
      const win = goodWindow(game.speed);
      for (const it of game.items.slice()) {
        it.x += step;
        if (mode === 'menu' && it.good && it.x >= HAND_X) { drink(it, true); continue; }
        if (!it.passed && it.x > HAND_X + win) { it.passed = true; if (it.good) missed(it); }
        if (it.x > view.R + 45) {
          game.items.splice(game.items.indexOf(it), 1);
          if (mode === 'play' && it.good) Sound.play('smash');
        }
      }
    }

    if (held) {
      const was = held.t;
      held.t += dt;
      if (!game.killer && was < SIP && held.t >= SIP) tossMug(held.type);
      if (!game.killer && held.t >= DONE) held = null;
    }

    // he watches the next glass, and sweats if it's a bad one
    let next = null;
    for (const it of game.items) if (!it.passed && (!next || it.x > next.x)) next = it;
    const look = next ? clamp((next.x - HAND_X * 0.4) / 110, -1, 1) : 0;
    guy.look += (look - guy.look) * Math.min(1, dt * 14);
    if (guy.moodT <= 0 && mode !== 'dying') guy.mood = next && !next.good && HAND_X - next.x < 150 ? 'worried' : 'idle';

    if (mode === 'dying' && !game.killer) {
      game.deadT += dt;
      if (game.deadT > 1.2) gameOver();
    } else if (mode === 'dying') {
      game.deadT += dt;
      const d = game.deadT;
      guy.sick = clamp((d - 0.22) / 0.35, 0, 1);
      if (d > 0.36) { guy.mood = 'dead'; guy.moodT = 9; }
      if (d > 0.25 && d < 0.9 && Math.random() < dt * 45) spray(MOUTH.x, MOUTH.y, 1, ITEMS[game.killer].fx, 130);
      guy.slump = clamp((d - 0.85) / 0.6, 0, 1);
      if (d > 1.75) gameOver();
    }

    for (const p of parts) { p.t += dt; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt; }
    parts = parts.filter(p => p.t < p.life);
    for (const p of pops) p.t += dt;
    pops = pops.filter(p => p.t < p.life);
  }

  /* ---------- draw ---------- */
  function heldPose() {
    // the glass travels from the counter to his mouth, tipping as it goes
    const k = ease(clamp(held.t / LIFT, 0, 1)), angle = -0.95 * k;
    const [rx, ry] = ITEMS[held.type].rim, cos = Math.cos(angle), sin = Math.sin(angle);
    const tx = MOUTH.x + 4 - (rx * cos - ry * sin), ty = MOUTH.y + 3 - (rx * sin + ry * cos);
    const x = held.x + (tx - held.x) * k, y = LANE_Y + (ty - LANE_Y) * k;
    return { x, y, angle, hx: x + 20 * cos + 26 * sin, hy: y + 20 * sin - 26 * cos };
  }

  function drawParts(mugs) {
    for (const p of parts) {
      if (!!p.mug !== mugs) continue;
      ctx.globalAlpha = 1 - Math.pow(p.t / p.life, 2);
      if (p.mug) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(0.8, 0.8); ctx.translate(0, 26);
        Art.drawItem(ctx, p.mug, clock, 0); ctx.restore();
      } else { ctx.fillStyle = p.color; Art.ell(ctx, p.x, p.y, p.r, p.r); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    const c = ctx, s = shake * shake * 9 * view.u;
    const sx = s ? rand(-s, s) : 0, sy = s ? rand(-s, s) : 0;
    c.setTransform(1, 0, 0, 1, 0, 0);
    Crowd.refresh();
    c.drawImage(room, sx, sy);
    const world = () => c.setTransform(view.u, 0, 0, view.u, view.ox + sx, view.oy + sy);
    world();

    // living light: neon buzz and candle flicker
    const buzz = 0.1 + 0.05 * Math.sin(clock * 9) * Math.sin(clock * 2.3);
    Art.glow(c, 0, -312, 150, '255,90,55', buzz);
    for (const x of [-142, 142]) Art.glow(c, x, -80, 60, '255,170,70', 0.14 + 0.07 * Math.sin(clock * 7 + x) * Math.sin(clock * 3.1));

    drawParts(true);
    Art.drawGuy(c, guy);
    const down = guy.slump > 0;
    const restX = HAND_X + 8, restY = 8;
    const arms = () => {
      if (down) { c.save(); c.translate(guy.slump * 26, guy.slump * guy.slump * 290); }
      Art.drawRestingArm(c, guy);
      if (!held) { const r = Math.sin(guy.reach * Math.PI); Art.drawActiveArm(c, guy, restX - r * 6, restY + r * 30, r > 0.4); }
      if (down) c.restore();
    };
    if (down) { held = null; arms(); }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(counter, sx, sy);
    world();

    const win = goodWindow(game.speed);
    let heat = 0;
    for (const it of game.items) if (!it.passed) heat = Math.max(heat, 1 - Math.abs(it.x - HAND_X) / (win * 2));
    Art.drawSweetSpot(c, win, perfectWindow(game.speed), clamp(heat, 0, 1), clock);
    if (!down) arms();

    for (const it of game.items) {
      c.save(); c.translate(it.x, LANE_Y);
      // speed streaks and shadow
      const len = 30 + game.speed * 0.1, g = c.createLinearGradient(-20 - len, 0, -18, 0);
      g.addColorStop(0, 'rgba(255,240,210,0)'); g.addColorStop(1, 'rgba(255,240,210,.34)');
      c.fillStyle = g;
      for (const [y, h] of [[-44, 2], [-26, 3], [-8, 2]]) c.fillRect(-20 - len, y, len, h);
      c.fillStyle = 'rgba(30,8,0,.42)'; Art.ell(c, 2, 1, 25, 6); c.fill();
      c.rotate(-0.035);
      Art.drawItem(c, it.type, clock);
      c.restore();
    }

    if (held) {
      const p = heldPose();
      if (held.t < SIP || game.killer) {
        c.save(); c.translate(p.x, p.y); c.rotate(p.angle);
        Art.drawItem(c, held.type, clock, clamp(1 - (held.t - LIFT) / (SIP - LIFT), 0, 1));
        c.restore();
        Art.drawActiveArm(c, guy, p.hx, p.hy, true);
      } else {
        const k = ease(clamp((held.t - SIP) / (DONE - SIP), 0, 1));
        Art.drawActiveArm(c, guy, p.hx + (restX - p.hx) * k, p.hy + (restY - p.hy) * k, false);
      }
    }
    drawParts(false);

    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const p of pops) {
      const grow = p.t < 0.1 ? 0.6 + p.t * 4 : 1;
      c.globalAlpha = clamp((p.life - p.t) / 0.35, 0, 1);
      c.font = `800 ${p.size * grow}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
      const half = c.measureText(p.text).width / 2 + 8;
      const x = clamp(p.x, view.L + half, view.R - half), y = p.y - ease(Math.min(1, p.t * 1.4)) * 34;
      c.lineWidth = 5; c.strokeStyle = 'rgba(30,10,4,.85)'; c.strokeText(p.text, x, y);
      c.fillStyle = p.color; c.fillText(p.text, x, y);
    }
    c.globalAlpha = 1;
    if (flash > 0) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = `rgba(200,25,10,${flash * 0.4})`; c.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (mode !== 'paused') update(dt);
    draw();
    if (mode === 'play') Sound.music(clamp(heatOf(), 0, 1));
    requestAnimationFrame(frame);
  }

  /* ---------- HUD and screens ---------- */
  function hud() {
    const mult = multFor(game.combo);
    $('score').textContent = game.score.toLocaleString();
    $('combo').textContent = game.combo;
    $('mult').textContent = '×' + mult;
    const lit = mult === MULT_MAX ? COMBO_STEP : game.combo % COMBO_STEP;
    [...$('lives').children].forEach((m, i) => {
      m.classList.toggle('lost', i >= game.lives);
      if (i >= game.lives) m.classList.remove('refill');
    });
    $('lives').setAttribute('aria-label', `${game.lives} of ${LIVES} lives left`);
    [...$('pips').children].forEach((p, i) => p.classList.toggle('on', i < lit));
  }
  function restartAnim(cls) {
    const el = $('multBox');
    el.classList.remove('bump', 'broke');
    void el.offsetWidth;
    el.classList.add(cls);
  }
  function show(id) {
    for (const s of ['startScreen', 'pauseScreen', 'overScreen']) $(s).classList.toggle('hidden', s !== id);
    $('hud').classList.toggle('hidden', id === 'startScreen' || id === 'overScreen');
    $('pauseBtn').classList.toggle('hidden', id !== null);
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  }

  function toMenu() {
    reset(); mode = 'menu'; show('startScreen');
    const has = Board.list().length > 0;
    $('startBoard').classList.toggle('hidden', !has);
    if (has) Board.render($('startBoard').querySelector('.board'));
  }
  function start() {
    if (pending) saveScore();
    reset(); mode = 'play'; hud(); show(null);
    Sound.unlock(); Sound.play('start');
    pop('Wait for the coaster…', 0, 122, '#fff3d6', 22, 1.8);
  }
  function pause() { if (mode === 'play') { mode = 'paused'; show('pauseScreen'); } }
  function resume() { if (mode === 'paused') { mode = 'play'; show(null); } }

  function gameOver() {
    mode = 'over'; overAt = performance.now();
    const k = game.killer ? ITEMS[game.killer] : OUT_OF_LIVES;
    $('overTitle').textContent = k.title;
    $('overLine').textContent = k.line;
    $('finalScore').textContent = game.score.toLocaleString();
    $('stBeers').textContent = game.beers;
    $('stPerfect').textContent = game.perfects;
    $('stCombo').textContent = game.best;
    pending = Board.qualifies(game.score);
    $('nameForm').classList.toggle('hidden', !pending);
    $('nameInput').value = Board.get('lastCallTap.name') || '';
    Board.render($('overBoard'));
    show('overScreen');
    $('overScreen').scrollTop = 0;
    $('live').textContent = `${k.title} Final score ${game.score}.`;
    // Don't throw up the on-screen keyboard on phones.
    if (pending && window.matchMedia('(hover: hover) and (pointer: fine)').matches) $('nameInput').focus();
  }
  function saveScore() {
    const name = $('nameInput').value.trim();
    if (!pending || !name) return false;
    pending = false;
    Board.set('lastCallTap.name', name);
    Board.render($('overBoard'), Board.add(name, game.score));
    $('nameForm').classList.add('hidden');
    return true;
  }

  function setMuted(m) {
    Sound.setMuted(m);
    Board.set('lastCallTap.muted', m ? '1' : '0');
    $('muteBtn').setAttribute('aria-pressed', String(m));
  }

  /* ---------- input ---------- */
  const interactive = el => el instanceof Element && el.closest('button, input, label');
  // Ignore leftover frantic taps in the moment the results card appears.
  const settled = () => performance.now() - overAt > 450;

  window.addEventListener('pointerdown', e => {
    if (interactive(e.target) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (mode === 'play') { e.preventDefault(); tap(e.timeStamp); }
  });
  window.addEventListener('keydown', e => {
    if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
    const onButton = e.target instanceof HTMLButtonElement;
    if (e.code === 'Space' || e.code === 'Enter') {
      if (onButton && mode !== 'play') return;   // let the focused button work
      e.preventDefault();
      if (e.repeat) return;
      if (mode === 'play') tap(e.timeStamp);
      else if (mode === 'menu' || (mode === 'over' && settled())) start();
      else if (mode === 'paused') resume();
    } else if (e.repeat) { /* ignore */ }
    else if (e.code === 'KeyM') setMuted(!Sound.isMuted());
    else if (e.code === 'KeyP' || e.code === 'Escape') mode === 'paused' ? resume() : pause();
  });

  const onClick = (id, fn) => $(id).addEventListener('click', e => { fn(); e.currentTarget.blur(); });
  onClick('startBtn', start);
  onClick('againBtn', () => settled() && start());
  onClick('pauseBtn', pause);
  onClick('resumeBtn', resume);
  onClick('quitBtn', toMenu);
  onClick('muteBtn', () => setMuted(!Sound.isMuted()));
  $('nameForm').addEventListener('submit', e => {
    e.preventDefault();
    if (saveScore()) $('nameInput').blur(); else $('nameInput').focus();
  });
  $('nameInput').addEventListener('blur', () => window.scrollTo(0, 0));

  // Phones: no pinch, double-tap zoom, page scroll, rubber-banding or long-press menu.
  const scrollable = el => { const o = el instanceof Element && el.closest('.overlay'); return o && o.scrollHeight > o.clientHeight; };
  document.addEventListener('touchstart', e => { if (!interactive(e.target) && !scrollable(e.target) && e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', e => { if ((e.touches.length > 1 || !scrollable(e.target)) && e.cancelable) e.preventDefault(); }, { passive: false });
  for (const type of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) {
    document.addEventListener(type, e => { if (!(e.target instanceof HTMLInputElement)) e.preventDefault(); }, { passive: false });
  }

  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(type, Sound.unlock, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Sound.suspend(); } else Sound.unlock(); });
  window.addEventListener('blur', pause);
  window.addEventListener('resize', resize);

  /* ---------- boot ---------- */
  function samples(id, types) {
    for (const type of types) {
      const cv = document.createElement('canvas');
      cv.width = 114; cv.height = 186;
      const c = cv.getContext('2d');
      c.setTransform(2.1, 0, 0, 2.1, ITEMS[type].good ? 45 : 57, 180);
      Art.drawItem(c, type, 0.4);
      const fig = document.createElement('figure'), cap = document.createElement('figcaption');
      cap.textContent = ITEMS[type].label;
      fig.append(cv, cap);
      $(id).append(fig);
    }
  }
  samples('goodSamples', ['lager', 'amber']);
  samples('badSamples', BAD_ORDER);
  setMuted(Board.get('lastCallTap.muted') === '1');
  resize();
  toMenu();
  requestAnimationFrame(frame);
})();
