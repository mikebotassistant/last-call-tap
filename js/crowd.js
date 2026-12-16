/* The regulars: background patrons, animated in held steps like the crowd on a
   fighting-game stage. Purely decorative. The game tells this file what just
   happened through react(); nothing here is ever read back by the game.

   The crowd is stamped into the cached room backdrop, and only when somebody
   changes pose (at most 10 times a second), so the frames in between cost nothing
   extra and nobody can end up in front of the bar. Tables and lighting never
   change, so they are painted once per resize. */
(function () {
  'use strict';
  const { ell, rr, table, paintLight } = window.LCArt;
  const TICK = 0.1;                 // seconds per animation step
  const TOP = -235, BOTTOM = 5;     // the strip of room the crowd lives in, in u
  const WIDE = 370;                 // half-width of the view that fits the spread-out seating
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');

  /* ---------- poses ----------
     Drawn facing right, hips at 0,0. a = rear hand, b = front hand, y = bob,
     lean = body, tilt = head (negative is back), m = mouth, e = eyes,
     mug = angle of the beer in the front hand. */
  const P = {
    rest: { a: [-15, -12], b: [16, -13], m: 'smile' },
    hold: { a: [-15, -12], b: [20, -18], mug: 0, m: 'smile' },
    lift: { a: [-15, -12], b: [20, -42], mug: -0.25, m: 'smile' },
    sip: { a: [-15, -12], b: [17, -60], mug: -1.0, tilt: -0.2, e: 'shut' },
    gulp: { a: [-15, -12], b: [15, -64], mug: -1.35, tilt: -0.34, lean: -0.05, e: 'shut' },
    ahh: { a: [-15, -12], b: [21, -24], mug: 0, m: 'open', e: 'shut' },
    talk1: { a: [-15, -12], b: [31, -38], m: 'open', lean: 0.07 },
    talk2: { a: [-15, -12], b: [26, -24], m: 'smile', lean: 0.04 },
    talk3: { a: [-22, -32], b: [31, -50], m: 'open', lean: 0.09, tilt: 0.08 },
    nod: { a: [-15, -12], b: [16, -13], m: 'smile', tilt: 0.13, lean: 0.05 },
    laugh1: { a: [-13, -20], b: [8, -22], m: 'open', e: 'shut', tilt: -0.22, y: -3 },
    laugh2: { a: [-13, -18], b: [8, -20], m: 'open', e: 'shut', tilt: -0.1, y: 1, lean: 0.06 },
    laugh3: { a: [-13, -18], b: [20, -12], m: 'open', e: 'shut', tilt: 0.14, y: 2, lean: 0.14 },
    root1: { a: [-25, -78], b: [25, -82], m: 'open', y: -4 },
    root2: { a: [-29, -66], b: [28, -69], m: 'open' },
    pump1: { a: [-15, -14], b: [23, -84], m: 'open', y: -3, lean: 0.04 },
    pump2: { a: [-15, -14], b: [26, -62], m: 'smile' },
    clap1: { a: [-11, -38], b: [17, -40], m: 'smile' },
    clap2: { a: [1, -40], b: [7, -40], m: 'smile', y: -1 },
    // reactions
    up1: { a: [-23, -84], b: [23, -86], m: 'open', y: -8 },
    up2: { a: [-29, -72], b: [29, -74], m: 'open', y: -1 },
    toast1: { a: [-25, -78], b: [26, -82], mug: 0.1, m: 'open', y: -7 },
    toast2: { a: [-28, -64], b: [27, -68], mug: -0.15, m: 'open' },
    fast1: { a: [-9, -52], b: [16, -54], m: 'open', y: -4 },
    fast2: { a: [2, -54], b: [8, -54], m: 'open' },
    head1: { a: [-14, -73], b: [14, -73], m: 'frown', e: 'shut', tilt: 0.14, y: 2 },
    head2: { a: [-14, -73], b: [14, -73], m: 'frown', e: 'shut', tilt: -0.08, y: 2 },
    slump1: { a: [-13, -8], b: [14, -8], m: 'frown', e: 'shut', tilt: 0.32, lean: 0.18, y: 5 },
    slump2: { a: [-13, -8], b: [14, -8], m: 'frown', e: 'shut', tilt: 0.24, lean: 0.16, y: 4 },
    shake1: { a: [-24, -28], b: [26, -28], m: 'frown', tilt: 0.15 },
    shake2: { a: [-24, -26], b: [26, -26], m: 'frown', tilt: -0.15, y: 1 },
    shock1: { a: [-14, -75], b: [14, -75], m: 'o', e: 'wide', lean: -0.14, y: -5 },
    shock2: { a: [-14, -74], b: [14, -74], m: 'o', e: 'wide', lean: -0.09 },
    gasp1: { a: [-18, -34], b: [8, -55], e: 'wide', lean: -0.16, y: -4 },
    gasp2: { a: [-18, -32], b: [8, -55], e: 'wide', lean: -0.1 },
    point1: { a: [-13, -73], b: [35, -54], m: 'o', e: 'wide', lean: -0.1, y: -4 },
    point2: { a: [-13, -73], b: [34, -50], m: 'o', e: 'wide', lean: -0.06 }
  };

  // Idle loops: pose, how many ticks to hold it.
  const loop = s => s.trim().split(/\s+/).map(w => { const [name, n] = w.split(':'); return { pose: P[name], n: +n }; });
  const IDLE = {
    drink: loop('hold:13 lift:2 sip:3 gulp:7 sip:2 lift:2 ahh:5 hold:9'),
    swig: loop('lift:2 gulp:5 sip:2 lift:2 hold:16 nod:3 hold:6'),
    chat: loop('talk1:3 talk2:3 talk1:3 talk3:4 talk2:3 talk3:3 rest:8 nod:3 rest:4'),
    tell: loop('talk3:4 talk1:3 talk2:4 talk1:3 nod:3 rest:5 talk2:3 talk3:3 rest:9'),
    laugh: loop('laugh1:2 laugh2:2 laugh1:2 laugh2:2 laugh3:3 laugh2:2 laugh1:2 laugh2:2 rest:11 nod:3 rest:3'),
    root: loop('root1:3 root2:3 root1:3 root2:3 pump1:3 pump2:3 pump1:3 pump2:3 rest:12'),
    pump: loop('pump1:2 pump2:3 pump1:2 pump2:3 pump1:2 pump2:3 hold:17 lift:3 hold:4'),
    clap: loop('clap1:2 clap2:2 clap1:2 clap2:2 clap1:2 clap2:2 clap1:2 clap2:2 clap1:2 clap2:2 rest:9')
  };
  // Reactions: each patron takes the variant matching their seat number.
  const REACT = {
    nice: { time: 0.7, rank: 1, some: true, loops: [loop('fast1:1 fast2:1'), loop('up1:2 up2:2')] },
    cheer: { time: 1.4, rank: 2, loops: [loop('up1:2 up2:2'), loop('fast1:1 fast2:1'), loop('toast1:2 toast2:2')] },
    roar: { time: 2.2, rank: 3, jump: 1.7, loops: [loop('up1:1 up2:1'), loop('toast1:2 toast2:1'), loop('fast1:1 fast2:1'), loop('up1:2 up2:1')] },
    groan: { time: 1.2, rank: 4, loops: [loop('head1:3 head2:3'), loop('slump1:4 slump2:3'), loop('shake1:2 shake2:2')] },
    shock: { time: 2.6, rank: 5, loops: [loop('shock1:3 shock2:2'), loop('gasp1:3 gasp2:3'), loop('point1:2 point2:3')] }
  };

  /* ---------- who is in tonight ----------
     x / wx: position on narrow and wide screens. face / wface: who they turn to.
     Far row stands behind the back tables, near row sits behind the front ones. */
  const PEOPLE = [
    { row: 'far', x: -141, wx: -357, face: 1, idle: 'root', still: 'root2', phase: 5, size: 1.04, w: 1.0, skin: '#8d5a3a', hair: '#17100e', cut: 'afro', shirt: '#c2862f' },
    { row: 'far', x: -97, wx: -303, face: -1, idle: 'clap', still: 'clap1', phase: 17, size: 0.94, w: 0.9, skin: '#e3b08a', hair: '#b4532a', cut: 'bun', shirt: '#4f7f78' },
    { row: 'far', x: 97, wx: 182, face: 1, idle: 'tell', still: 'talk1', phase: 9, size: 1.07, w: 0.95, skin: '#d69a6c', hair: '#2b1a12', cut: 'mohawk', shirt: '#59608f' },
    { row: 'far', x: 141, wx: 236, face: -1, idle: 'swig', still: 'hold', phase: 22, size: 0.97, w: 1.12, skin: '#c98f66', hair: '#8d8378', cut: 'cap', cap: '#8a3527', beard: true, shirt: '#5d7345' },
    { row: 'near', x: -160, wx: -169, face: 1, idle: 'drink', still: 'hold', phase: 3, size: 1.05, w: 1.28, skin: '#d99f78', hair: '#5a3018', cut: 'bald', beard: true, shirt: '#3f5f80' },
    { row: 'near', x: -113, wx: -116, face: -1, idle: 'laugh', still: 'rest', phase: 12, size: 0.93, w: 0.88, skin: '#a86f49', hair: '#22130f', cut: 'long', shirt: '#a34a5c' },
    { row: 'near', x: 113, wx: 291, face: 1, idle: 'chat', still: 'talk2', phase: 26, size: 0.96, w: 0.92, skin: '#ecc09a', hair: '#c99a4a', cut: 'long', shirt: '#6f7f4c', glasses: true },
    { row: 'near', x: 160, wx: 344, face: -1, idle: 'pump', still: 'hold', phase: 31, size: 1.02, w: 1.1, skin: '#6f452d', hair: '#120c0a', cut: 'short', shirt: '#b9a06a' }
  ];
  const ROWS = { far: { hip: -122, scale: 0.74, fade: 0.4 }, near: { hip: -60, scale: 0.98, fade: 0.26 } };

  // Sink every colour toward the room's brown so the crowd sits behind the action.
  for (const p of PEOPLE) {
    const k = ROWS[p.row].fade, dim = col => mix(col, '#2c140b', k);
    p.col = {
      skin: dim(p.skin), dark: dim(mix(p.skin, '#4a2010', 0.35)), hair: dim(p.hair), shirt: dim(p.shirt),
      sleeve: dim(mix(p.shirt, '#1c0c08', 0.2)), edge: dim(mix(p.shirt, '#1c0c08', 0.5)), cap: dim(p.cap || p.hair),
      ink: '#1d0c07', white: dim('#f3e6d0'), mouth: '#4a130d', beer: dim('#e09a26'), foam: dim('#fff0d4'), pants: dim('#2b2530')
    };
    p.total = IDLE[p.idle].reduce((n, f) => n + f.n, 0);
  }

  /* ---------- state ---------- */
  const strip = document.createElement('canvas'), c = strip.getContext('2d');
  const farTables = document.createElement('canvas'), nearTables = document.createElement('canvas'), light = document.createElement('canvas');
  const bare = document.createElement('canvas');   // the same strip of room with nobody in it
  let backdrop = null, view = null, wide = false, stripY = 0, time = 0, tick = 0, reaction = null, turn = 0, shown = '';

  const spin = (frames, t) => {
    let total = 0;
    for (const f of frames) total += f.n;
    t %= total;
    for (const f of frames) { if (t < f.n) return f.pose; t -= f.n; }
  };

  function poseOf(p, i) {
    const r = reaction, joins = r && (!r.kind.some || (i + turn) % 2 === 0);
    if (joins) {
      const frames = r.kind.loops[(i + (r.kind.some ? i >> 1 : 0)) % r.kind.loops.length];
      // i offsets the beat so the room never moves as one
      return calm.matches ? frames[frames.length - 1].pose : spin(frames, tick - r.from + i);
    }
    return calm.matches ? P[p.still] : spin(IDLE[p.idle], tick + p.phase);
  }

  function react(name) {
    const kind = REACT[name];
    if (reaction && reaction.kind.rank > kind.rank) return;   // a groan isn't cut off by a clap
    turn++;
    reaction = { kind, left: kind.time, from: tick };
  }
  function reset() { reaction = null; }

  function update(dt) {
    time += dt;
    tick = Math.floor(time / TICK);
    if (reaction && (reaction.left -= dt) <= 0) reaction = null;
  }

  /* room: the freshly painted backdrop canvas that the crowd will live in. */
  function resize(v, room) {
    backdrop = room.getContext('2d');
    view = Object.assign({}, v);
    wide = v.R >= WIDE;
    stripY = Math.floor(v.oy + TOP * v.u);
    const row = (g, first, gap, y, s) => { for (let x = first; x < v.R + 90; x += gap) { table(g, x, y, s); table(g, -x, y, s); } };
    for (const [cv, fill] of [
      [strip, null],
      [bare, g => { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(room, 0, -stripY); }],
      [farTables, g => row(g, 88, 120, -78, 0.62)],
      [nearTables, g => row(g, 142, 175, -30, 1)],
      [light, g => paintLight(g, v)]   // same lamplight and vignette as the room behind
    ]) {
      cv.width = Math.max(1, Math.ceil((v.R - v.L) * v.u));
      cv.height = Math.ceil((BOTTOM - TOP) * v.u);
      const g = cv.getContext('2d');
      g.setTransform(v.u, 0, 0, v.u, v.ox, v.oy - stripY);
      if (fill) fill(g);
    }
    shown = '';
  }

  /* ---------- painting ---------- */
  function arm(p, side, to) {
    // shoulder to hand, elbow always out to the side
    const sx = side * 15 * p.w, sy = -44, bone = 21;
    let dx = to[0] - sx, dy = to[1] - sy, d = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, (bone * 2 - 0.5) / d); dx *= k; dy *= k; d *= k;
    const h = Math.sqrt(bone * bone - d * d / 4), flip = -dy * side >= 0 ? 1 : -1;
    const ex = sx + dx / 2 - dy / d * h * flip, ey = sy + dy / 2 + dx / d * h * flip;
    const hx = sx + dx, hy = sy + dy;
    for (const [col, w] of [[p.col.edge, 11.5], [p.col.sleeve, 9]]) {
      c.strokeStyle = col; c.lineWidth = w;
      c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.lineTo(hx - (hx - ex) * 0.4, hy - (hy - ey) * 0.4); c.stroke();
    }
    c.strokeStyle = p.col.skin; c.lineWidth = 6.5;
    c.beginPath(); c.moveTo(hx - (hx - ex) * 0.4, hy - (hy - ey) * 0.4); c.lineTo(hx, hy); c.stroke();
    c.fillStyle = p.col.skin; ell(c, hx, hy, 5, 5); c.fill();
    return [hx, hy];
  }

  function beer(col, x, y, angle) {
    c.save(); c.translate(x, y); c.rotate(angle);
    c.strokeStyle = col.white; c.lineWidth = 2; rr(c, -3, -5, 6, 9, 2.5); c.stroke();
    c.fillStyle = col.beer; rr(c, -14, -8, 12, 15, 2); c.fill();
    c.fillStyle = col.foam; rr(c, -15, -11, 14, 5, 2.5); c.fill();
    c.restore();
  }

  function head(p, q) {
    const col = p.col;
    c.save(); c.translate(0, -50); c.rotate(q.tilt || 0);
    // hair behind the head
    c.fillStyle = col.hair;
    if (p.cut === 'long') { c.beginPath(); c.moveTo(-14, -22); c.bezierCurveTo(-20, -4, -18, 8, -15, 13); c.lineTo(7, 11); c.lineTo(11, -20); c.closePath(); c.fill(); }
    if (p.cut === 'afro') { ell(c, -1, -24, 20, 18); c.fill(); }
    if (p.cut === 'bun') { ell(c, -7, -38, 7, 6.5); c.fill(); }
    c.fillStyle = col.dark; c.fillRect(-5, -8, 10, 13);
    c.fillStyle = col.skin; ell(c, 0, -18, 12.5, 14.5); c.fill();
    c.fillStyle = col.dark; ell(c, -8, -16, 2.6, 3.8); c.fill();       // ear
    // face, shifted toward where they look
    if (p.beard) { c.fillStyle = col.hair; c.beginPath(); c.moveTo(-9, -15); c.quadraticCurveTo(-10, 1, 3, 1); c.quadraticCurveTo(13, -1, 12, -15); c.quadraticCurveTo(5, -10, -9, -15); c.fill(); }
    for (const x of [1, 8.5]) {
      if (q.e === 'wide') { c.fillStyle = col.white; ell(c, x, -20, 3.2, 3.8); c.fill(); }
      c.strokeStyle = c.fillStyle = col.ink; c.lineWidth = 1.6;
      if (q.e === 'shut') { c.beginPath(); c.moveTo(x - 2.4, -19.5); c.lineTo(x + 2.4, -19.5); c.stroke(); }
      else { ell(c, x + 0.4, -20, 1.5, 1.9); c.fill(); }
      const lift = q.e === 'wide' ? -3 : 0;
      c.beginPath(); c.moveTo(x - 2.8, -25 + lift); c.lineTo(x + 2.6, -25 + lift); c.stroke();
    }
    if (p.glasses) { c.strokeStyle = col.ink; c.lineWidth = 1.3; for (const x of [1, 9]) { ell(c, x, -20, 3.9, 3.9); c.stroke(); } }
    c.fillStyle = col.mouth; c.strokeStyle = p.beard ? col.skin : col.mouth; c.lineWidth = 1.7; c.beginPath();
    if (q.m === 'open') { c.moveTo(0, -12.5); c.lineTo(9, -12.5); c.quadraticCurveTo(5, -3, 0, -12.5); c.fill(); }
    else if (q.m === 'o') { ell(c, 5, -9, 3, 4); c.fill(); }
    else if (q.m === 'frown') { c.moveTo(1, -8); c.quadraticCurveTo(5, -12, 9, -8); c.stroke(); }
    else if (q.m) { c.moveTo(1, -11); c.quadraticCurveTo(5, -7.5, 9, -11); c.stroke(); }
    // hair over the head
    c.fillStyle = col.hair;
    if (p.cut === 'mohawk') { c.beginPath(); c.moveTo(-12, -22); c.lineTo(-14, -35); c.lineTo(-7, -33); c.lineTo(-4, -42); c.lineTo(2, -35); c.lineTo(8, -40); c.lineTo(9, -29); c.quadraticCurveTo(-2, -34, -12, -22); c.fill(); }
    else if (p.cut === 'cap') {
      c.fillStyle = col.cap; c.beginPath(); c.moveTo(-13, -24); c.bezierCurveTo(-13, -39, 12, -39, 13, -25); c.closePath(); c.fill();
      c.strokeStyle = col.cap; c.lineWidth = 3.4; c.beginPath(); c.moveTo(6, -25); c.lineTo(19, -24); c.stroke();
    } else if (p.cut !== 'bald') { c.beginPath(); c.moveTo(-13, -16); c.bezierCurveTo(-16, -37, 12, -39, 12.5, -23); c.quadraticCurveTo(2, -31, -5, -24); c.quadraticCurveTo(-9, -22, -8, -16); c.closePath(); c.fill(); }
    c.restore();
  }

  function person(p, q, face, jump) {
    const row = ROWS[p.row], s = row.scale * p.size, col = p.col, w = p.w;
    c.save();
    c.translate(wide ? p.wx : p.x, row.hip); c.scale(s * face, s);
    c.lineCap = 'round'; c.lineJoin = 'round';
    // legs stay planted while the body moves: standing at the back, on a stool in front
    c.strokeStyle = col.pants; c.lineWidth = 11;
    c.beginPath();
    if (p.row === 'far') { c.moveTo(-6 * w, -4); c.lineTo(-8 * w, 46); c.moveTo(6 * w, -4); c.lineTo(8 * w, 46); c.stroke(); }
    else {
      c.save(); c.strokeStyle = '#1d0c06'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(-9, 10); c.lineTo(-14, 52); c.moveTo(6, 10); c.lineTo(8, 52); c.stroke(); c.restore();
      c.beginPath(); c.moveTo(-8 * w, 6); c.lineTo(13, 9); c.lineTo(12, 44); c.lineTo(17, 45); c.stroke();
    }
    c.translate(0, (q.y || 0) * jump); c.rotate(q.lean || 0);
    c.beginPath(); c.moveTo(-14 * w, 5); c.bezierCurveTo(-17 * w, -18, -21 * w, -44, -13 * w, -49);
    c.quadraticCurveTo(0, -55, 13 * w, -49); c.bezierCurveTo(21 * w, -44, 17 * w, -18, 14 * w, 5); c.closePath();
    c.fillStyle = col.shirt; c.fill(); c.strokeStyle = col.edge; c.lineWidth = 1.5; c.stroke();
    head(p, q);
    arm(p, -1, q.a);
    const hand = arm(p, 1, q.b);
    if (q.mug !== undefined) beer(col, hand[0] + 1, hand[1], q.mug);
    c.restore();
  }

  function paint(poses) {
    const jump = reaction && reaction.kind.jump || 1;
    const layer = cv => { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, 0, 0); };
    const row = name => {
      c.setTransform(view.u, 0, 0, view.u, view.ox, view.oy - stripY);
      PEOPLE.forEach((p, i) => {
        // everyone looks at the customer while reacting
        if (p.row === name) person(p, poses[i], reaction ? (p.x < 0 ? 1 : -1) : p.face, jump);
      });
    };
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, strip.width, strip.height);
    row('far');
    layer(farTables);
    row('near');
    layer(nearTables);
    c.globalCompositeOperation = 'source-atop';   // light only what is painted
    layer(light);
    c.globalCompositeOperation = 'source-over';
  }

  /* Bring the backdrop up to date; call before drawing it. */
  function refresh() {
    const poses = PEOPLE.map(poseOf);
    const key = poses.map(q => ORDER.get(q)).join() + (reaction ? reaction.kind.rank : 0);
    if (key === shown) return;
    shown = key;
    paint(poses);
    backdrop.setTransform(1, 0, 0, 1, 0, 0);
    backdrop.drawImage(bare, 0, stripY);
    backdrop.drawImage(strip, 0, stripY);
  }
  const ORDER = new Map(Object.values(P).map((q, i) => [q, i]));

  window.LCCrowd = { resize, update, refresh, react, reset };
})();
