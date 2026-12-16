/* Everything visible in the bar. Units are "u": the origin is the middle of the
   counter's far edge, y grows toward the bartender (the player). */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const HAND_X = 50;      // sweet spot, in u
  const LANE_Y = 58;      // where the glasses' bases slide
  const MOUTH = { x: 6, y: -172 };

  const ITEMS = {
    lager: { good: true, rim: [-14, -52], label: 'Lager' },
    amber: { good: true, rim: [-14, -52], label: 'Amber ale' },
    poison: { rim: [0, -67], label: 'Poison', title: 'Poisoned!', line: 'The skull on the label was a clue.', skin: '#8fbf6a', fx: '#7dff5a' },
    water: { rim: [-17, -46], label: 'Dirty water', title: 'Mop water!', line: 'That came straight out of the bucket.', skin: '#a3a06c', fx: '#8c7b4a' },
    sauce: { rim: [0, -66], label: 'Hot sauce', title: 'Burned out!', line: 'A full bottle of hot sauce, straight down.', skin: '#f0543a', fx: '#ff7a2e' },
    oil: { rim: [17, -62], label: 'Motor oil', title: 'Engine trouble!', line: '10W-40 is not a craft stout.', skin: '#9a9088', fx: '#3a3540' },
    bleach: { rim: [5, -60], label: 'Bleach', title: 'Bleached!', line: 'Whiter teeth, shorter evening.', skin: '#f1efe6', fx: '#ffffff' },
    vinegar: { rim: [0, -70], label: 'Vinegar', title: 'Sour finish!', line: 'A whole bottle of vinegar. His face may never unpucker.', skin: '#c77fa0', fx: '#a3275f' },
    pickle: { rim: [-15, -50], label: 'Pickle juice', title: 'In a pickle!', line: 'He drank the brine. Pickles and all.', skin: '#a9c25a', fx: '#b9d34f' },
    syrup: { rim: [0, -60], label: 'Cough syrup', title: 'Overdosed!', line: 'The dose was one spoon, not one bottle.', skin: '#a98bd0', fx: '#9a4de0' },
    soap: { rim: [0, -68], label: 'Dish soap', title: 'Washed up!', line: 'He’ll be hiccuping bubbles until Tuesday.', skin: '#8fd0d8', fx: '#bff4ff' },
    milk: { rim: [-8, -56], label: 'Expired milk', title: 'Curdled!', line: 'Best before: three months ago.', skin: '#c9cf8a', fx: '#f3f0cf' }
  };

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
  function lin(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => g.addColorStop(Array.isArray(s) ? s[0] : i / (stops.length - 1), Array.isArray(s) ? s[1] : s));
    return g;
  }
  function glow(c, x, y, r, rgb, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.4, `rgba(${rgb},${a * 0.35})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* ---------- drinks: base centre at 0,0, about 60u tall ---------- */

  function mug(c, body, fill, t) {
    c.lineWidth = 7; c.strokeStyle = 'rgba(255,236,200,.75)';
    rr(c, 14, -42, 20, 30, 9); c.stroke();
    c.lineWidth = 2; c.strokeStyle = 'rgba(120,70,30,.5)';
    rr(c, 17.5, -38.5, 13, 23, 6); c.stroke();
    rr(c, -20, -52, 40, 52, 5);
    c.fillStyle = 'rgba(255,240,210,.28)'; c.fill();
    if (fill > 0.02) {
      const h = 45 * fill;
      rr(c, -17, -4 - h, 34, h, Math.min(3, h / 2));
      c.fillStyle = lin(c, -17, 0, 17, 0, body); c.fill();
      c.fillStyle = 'rgba(255,248,215,.75)';
      for (let i = 0; i < 6; i++) {
        const p = (t * 0.7 + i * 0.37) % 1;
        ell(c, -12 + ((i * 11) % 25), -6 - p * (h - 4), 1.3, 1.3); c.fill();
      }
      c.fillStyle = '#fff6e0';
      const fy = -4 - h;
      rr(c, -20, fy - 8, 40, 12, 6); c.fill();
      for (const [x, y, r] of [[-13, -8, 7], [-2, -11, 8.5], [10, -9, 7.5], [17, -4, 5]]) { ell(c, x, fy + y, r, r); c.fill(); }
      rr(c, -19, fy, 7, 14, 3.5); c.fill();
      c.fillStyle = 'rgba(214,170,110,.35)'; ell(c, 5, fy - 4, 8, 3); c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,.32)';
    rr(c, -9, -44, 5, 38, 2.5); c.fill();
    rr(c, 6, -44, 3, 38, 1.5); c.fill();
    c.lineWidth = 2; c.strokeStyle = 'rgba(255,244,220,.8)';
    rr(c, -20, -52, 40, 52, 5); c.stroke();
    c.fillStyle = 'rgba(255,244,220,.65)'; rr(c, -20, -5, 40, 5, 2.5); c.fill();
  }

  const DRAW = {
    lager: (c, f, t) => mug(c, ['#e8930c', '#ffc93c', '#e8930c'], f, t),
    amber: (c, f, t) => mug(c, ['#a33c10', '#e0701f', '#a33c10'], f, t),

    poison(c, f, t) {
      rr(c, -5.5, -60, 11, 24, 2); c.fillStyle = '#2fae3c'; c.fill();
      rr(c, -6.5, -67, 13, 10, 2); c.fillStyle = '#8a5a34'; c.fill();
      ell(c, 0, -21, 22, 21); c.fillStyle = lin(c, -20, -40, 20, 0, ['#8dff5f', '#2fc644', '#0d7a35']); c.fill();
      c.lineWidth = 2; c.strokeStyle = '#d2ffb8'; c.stroke();
      c.fillStyle = '#23102e'; rr(c, -14, -35, 28, 26, 4); c.fill();
      c.fillStyle = '#fff'; ell(c, 0, -24, 8.5, 7.5); c.fill(); rr(c, -4.5, -20, 9, 7, 2); c.fill();
      c.fillStyle = '#23102e';
      ell(c, -3.3, -24, 2.3, 2.6); c.fill(); ell(c, 3.3, -24, 2.3, 2.6); c.fill();
      c.fillRect(-2, -16, 1.1, 3); c.fillRect(1, -16, 1.1, 3);
      c.fillStyle = 'rgba(141,255,95,.8)';
      for (let i = 0; i < 3; i++) { const p = (t * 0.8 + i / 3) % 1; ell(c, Math.sin(i * 9 + t * 3) * 5, -68 - p * 18, 3 * (1 - p) + 0.6, 3 * (1 - p) + 0.6); c.fill(); }
    },

    water(c, f, t) {
      c.beginPath(); c.moveTo(-19, -46); c.lineTo(19, -46); c.lineTo(15, 0); c.lineTo(-15, 0); c.closePath();
      c.fillStyle = 'rgba(210,215,190,.3)'; c.fill();
      c.beginPath(); c.moveTo(-17.5, -35); c.lineTo(17.5, -35); c.lineTo(14, -3); c.lineTo(-14, -3); c.closePath();
      c.fillStyle = lin(c, 0, -35, 0, 0, ['#8d8a55', '#5d5a34', '#332c17']); c.fill();
      c.fillStyle = '#a9a66e'; ell(c, 0, -35, 17.5, 3.5); c.fill();
      c.fillStyle = '#2b2413';
      for (const [x, y, r] of [[-8, -12, 3], [5, -18, 2.4], [9, -9, 3.4], [-3, -25, 2], [1, -7, 2.6]]) { ell(c, x, y, r, r * 0.8); c.fill(); }
      // fish skeleton poking out
      c.strokeStyle = '#f2eee0'; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(3, -32); c.lineTo(12, -58);
      c.moveTo(1.5, -44); c.lineTo(12, -41); c.moveTo(4, -50); c.lineTo(14, -47);
      c.moveTo(12, -58); c.lineTo(7, -64); c.moveTo(12, -58); c.lineTo(18, -62); c.stroke();
      c.lineWidth = 2; c.strokeStyle = 'rgba(225,228,200,.75)';
      c.beginPath(); c.moveTo(-19, -46); c.lineTo(-15, 0); c.lineTo(15, 0); c.lineTo(19, -46); c.stroke();
      c.fillStyle = '#15110c';
      for (let i = 0; i < 2; i++) { const a = t * (5 + i) + i * 3; ell(c, Math.cos(a) * 15 - 3, -58 + Math.sin(a * 1.7) * 7, 2, 1.6); c.fill(); }
    },

    sauce(c) {
      rr(c, -4.5, -66, 9, 14, 2); c.fillStyle = '#1f9d4a'; c.fill();
      c.beginPath(); c.moveTo(-6, -54); c.lineTo(6, -54); c.quadraticCurveTo(7, -44, 14, -38); c.lineTo(14, -3);
      c.quadraticCurveTo(14, 0, 11, 0); c.lineTo(-11, 0); c.quadraticCurveTo(-14, 0, -14, -3); c.lineTo(-14, -38);
      c.quadraticCurveTo(-7, -44, -6, -54); c.closePath();
      c.fillStyle = lin(c, -14, 0, 14, 0, ['#b50d0d', '#ff3b22', '#b50d0d']); c.fill();
      c.lineWidth = 1.5; c.strokeStyle = '#ff9c85'; c.stroke();
      c.fillStyle = '#fff3d6'; c.fillRect(-14, -33, 28, 25);
      c.beginPath(); c.moveTo(0, -32); c.bezierCurveTo(12, -20, 9, -10, 0, -10); c.bezierCurveTo(-9, -10, -11, -18, -4, -24); c.bezierCurveTo(-2, -21, 0, -24, 0, -32);
      c.fillStyle = '#f04a12'; c.fill();
      c.beginPath(); c.moveTo(1, -21); c.bezierCurveTo(6, -15, 4, -11, 0, -11); c.bezierCurveTo(-5, -11, -3, -17, 1, -21);
      c.fillStyle = '#ffc93c'; c.fill();
    },

    oil(c) {
      rr(c, -19, -48, 38, 48, 3); c.fillStyle = lin(c, -19, 0, 19, 0, ['#3c4a63', '#8fa3c4', '#34415a']); c.fill();
      c.fillStyle = '#18202f'; c.fillRect(-19, -38, 38, 28);
      c.fillStyle = '#b9c8e0'; ell(c, 0, -48, 19, 4); c.fill();
      c.beginPath(); c.moveTo(4, -48); c.lineTo(14, -64); c.lineTo(19, -61); c.lineTo(12, -47); c.closePath(); c.fillStyle = '#b9c8e0'; c.fill();
      c.fillStyle = '#08080c'; ell(c, 17, -62, 3.5, 2.5, 0.5); c.fill();
      c.beginPath(); c.moveTo(18, -61); c.quadraticCurveTo(23, -50, 19, -48); c.quadraticCurveTo(15, -50, 18, -61); c.fill();
      c.fillStyle = '#fff'; c.font = '900 15px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('OIL', 0, -23.5);
    },

    // white jug, blue cap, warning triangle
    bleach(c) {
      c.lineWidth = 6; c.strokeStyle = '#dfe9f2'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-3, -46); c.lineTo(-18, -43); c.lineTo(-18, -24); c.stroke();
      c.beginPath(); c.moveTo(-2, -52); c.lineTo(12, -52); c.quadraticCurveTo(21, -44, 21, -32); c.lineTo(21, -4); c.quadraticCurveTo(21, 0, 17, 0);
      c.lineTo(-17, 0); c.quadraticCurveTo(-21, 0, -21, -4); c.lineTo(-21, -26); c.lineTo(-8, -32); c.closePath();
      c.fillStyle = lin(c, -21, 0, 21, 0, ['#cfdde9', '#ffffff', '#b9cbdb']); c.fill();
      c.lineWidth = 1.5; c.strokeStyle = '#7d97b0'; c.stroke();
      rr(c, -3, -63, 16, 12, 2); c.fillStyle = '#1557d6'; c.fill();
      c.fillStyle = '#1557d6'; c.fillRect(-21, -26, 42, 21);
      c.beginPath(); c.moveTo(0, -27); c.lineTo(12, -6); c.lineTo(-12, -6); c.closePath(); c.fillStyle = '#ffe03a'; c.fill();
      c.fillStyle = '#111'; c.fillRect(-1.4, -20, 2.8, 7.5); c.fillRect(-1.4, -10.8, 2.8, 2.8);
    },

    // tall thin burgundy bottle, grape label
    vinegar(c) {
      rr(c, -4.5, -74, 9, 9, 2); c.fillStyle = '#d9b98a'; c.fill();
      c.beginPath(); c.moveTo(-4, -67); c.lineTo(4, -67); c.lineTo(4, -50); c.quadraticCurveTo(12, -46, 12, -38); c.lineTo(12, 0); c.lineTo(-12, 0);
      c.lineTo(-12, -38); c.quadraticCurveTo(-12, -46, -4, -50); c.closePath();
      c.fillStyle = lin(c, -12, 0, 12, 0, ['#4a0a2c', '#a3275f', '#4a0a2c']); c.fill();
      c.lineWidth = 1.5; c.strokeStyle = '#e58ab4'; c.stroke();
      c.fillStyle = '#f7eef2'; c.fillRect(-12, -35, 24, 28);
      c.fillStyle = '#7a2a9a';
      for (const [x, y] of [[-5, -25], [0, -25], [5, -25], [-2.5, -20.5], [2.5, -20.5], [0, -16]]) { ell(c, x, y, 2.9, 2.9); c.fill(); }
      c.strokeStyle = '#3c7d2c'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -28); c.lineTo(2, -33); c.stroke();
    },

    // squat jar with a checkered lid and whole pickles
    pickle(c) {
      rr(c, -22, -42, 44, 42, 8); c.fillStyle = 'rgba(190,215,90,.85)'; c.fill();
      for (const [x, y, r] of [[-11, -20, 0.12], [1, -18, -0.08], [12, -21, 0.1]]) {
        ell(c, x, y, 5.6, 16, r); c.fillStyle = '#3f7a22'; c.fill();
        c.fillStyle = '#8fc04a'; for (let i = 0; i < 4; i++) { ell(c, x + (i % 2 ? 2 : -2), y - 10 + i * 6, 1.2, 1.2); c.fill(); }
      }
      c.lineWidth = 2; c.strokeStyle = '#e9f5b4'; rr(c, -22, -42, 44, 42, 8); c.stroke();
      rr(c, -20, -53, 40, 12, 3); c.fillStyle = '#fff'; c.fill();
      c.fillStyle = '#1c8a4a'; for (let i = 0; i < 8; i++) c.fillRect(-20 + i * 5, i % 2 ? -53 : -47, 5, 6);
    },

    // small purple medicine bottle, white cap, red cross
    syrup(c) {
      rr(c, -9, -64, 18, 15, 2); c.fillStyle = '#fff'; c.fill();
      c.strokeStyle = '#b9b2c8'; c.lineWidth = 1.4; for (let x = -6; x <= 6; x += 4) { c.beginPath(); c.moveTo(x, -62); c.lineTo(x, -51); c.stroke(); }
      c.beginPath(); c.moveTo(-7, -50); c.lineTo(7, -50); c.lineTo(17, -40); c.lineTo(17, 0); c.lineTo(-17, 0); c.lineTo(-17, -40); c.closePath();
      c.fillStyle = lin(c, -17, 0, 17, 0, ['#4d159a', '#9a4de0', '#4d159a']); c.fill();
      c.lineWidth = 1.8; c.strokeStyle = '#d9b5ff'; c.stroke();
      c.fillStyle = '#fff'; c.fillRect(-13, -34, 26, 27);
      c.fillStyle = '#e0202e'; c.fillRect(-3, -31, 6, 21); c.fillRect(-10, -23.5, 20, 6);
    },

    // pinched cyan squeeze bottle, loose bubbles
    soap(c, f, t) {
      rr(c, -3, -70, 6, 9, 2); c.fillStyle = '#fff'; c.fill();
      rr(c, -8, -62, 16, 10, 3); c.fillStyle = '#ff5fa8'; c.fill();
      c.beginPath(); c.moveTo(-9, -52); c.lineTo(9, -52); c.bezierCurveTo(22, -46, 17, -34, 12, -28); c.bezierCurveTo(13, -18, 19, -14, 17, 0);
      c.lineTo(-17, 0); c.bezierCurveTo(-19, -14, -13, -18, -12, -28); c.bezierCurveTo(-17, -34, -22, -46, -9, -52); c.closePath();
      c.fillStyle = lin(c, -17, 0, 17, 0, ['#0797b8', '#4fe3f5', '#0797b8']); c.fill();
      c.lineWidth = 1.6; c.strokeStyle = '#d5fbff'; c.stroke();
      c.lineWidth = 1.8; c.strokeStyle = '#fff'; c.fillStyle = 'rgba(255,255,255,.4)';
      for (const [x, y, r] of [[-4, -11, 6], [6, -16, 4.5], [0, -38, 5]]) { ell(c, x, y, r, r); c.fill(); c.stroke(); }
      c.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) { const p = (t * 0.6 + i / 3) % 1; ell(c, 12 + Math.sin(t * 4 + i * 2) * 5, -62 - p * 18, 4 - p * 2, 4 - p * 2); c.stroke(); }
    },

    // red gable-top carton, sad face, green stink
    milk(c, f, t) {
      c.beginPath(); c.moveTo(-17, -42); c.lineTo(-10, -56); c.lineTo(10, -56); c.lineTo(17, -42); c.closePath(); c.fillStyle = '#d3222f'; c.fill();
      c.fillStyle = '#f7a4a4'; c.fillRect(-11, -62, 22, 7);
      c.fillStyle = '#fdfbf0'; c.fillRect(-17, -42, 34, 42);
      c.fillStyle = '#d3222f'; c.fillRect(-17, -9, 34, 9); c.fillStyle = 'rgba(60,40,30,.2)'; c.fillRect(11, -42, 6, 42);
      c.fillStyle = '#d3222f'; c.font = '900 10.5px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MILK', 0, -35);
      c.strokeStyle = '#2b2430'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
      for (const x of [-7, 7]) { c.moveTo(x - 2.5, -27); c.lineTo(x + 2.5, -22); c.moveTo(x + 2.5, -27); c.lineTo(x - 2.5, -22); }
      c.moveTo(-5, -13); c.quadraticCurveTo(0, -19, 5, -13); c.stroke();
      c.strokeStyle = '#a6d934'; c.lineWidth = 2.4;
      for (const x of [-11, 0, 11]) { c.beginPath(); for (let k = 0; k <= 6; k++) c.lineTo(x + Math.sin(k * 1.3 + t * 6) * 2.6, -65 - k * 2.4); c.stroke(); }
    }
  };

  function drawItem(c, type, t, fill = 1) { DRAW[type](c, fill, t || 0); }

  /* ---------- the room (static layer) ---------- */

  function paintRoom(c, v) {
    const { L, R, T } = v, W = R - L;
    c.fillStyle = lin(c, 0, T, 0, -95, ['#20100a', '#4a2415', '#5e2f1a']); c.fillRect(L, T, W, -T);
    // wallpaper stripes
    c.fillStyle = 'rgba(255,190,110,.035)';
    for (let x = Math.floor(L / 24) * 24; x < R; x += 24) c.fillRect(x, T, 12, -T - 180);
    // wainscot
    c.fillStyle = lin(c, 0, -180, 0, -92, ['#4b2413', '#2c130a']); c.fillRect(L, -180, W, 90);
    c.fillStyle = '#75401f'; c.fillRect(L, -184, W, 6);
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2;
    for (let x = Math.floor(L / 46) * 46; x < R; x += 46) { rr(c, x + 5, -170, 36, 68, 2); c.stroke(); }
    // floor
    c.fillStyle = lin(c, 0, -95, 0, 0, ['#2a140b', '#5a3019']); c.fillRect(L, -95, W, 100);
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1.2;
    for (let i = -40; i <= 40; i++) { c.beginPath(); c.moveTo(i * 24, -95); c.lineTo(i * 62, 5); c.stroke(); }

    for (let x = 132; x < R + 60; x += 190) { windowAt(c, -x); if (x > 200) windowAt(c, x); }
    dartboard(c, 132, -232);
    for (let x = 227; x < R + 40; x += 190) { frame(c, x); frame(c, -x); }

    neon(c, 0, -312);

    // the tables are painted with the people sitting at them, in crowd.js
    paintLight(c, v);
  }

  /* Lamps and vignette: laid over the room, and again over the crowd layer. */
  function paintLight(c, v) {
    const { L, R, T } = v, W = R - L;
    for (let x = 118; x < R + 80; x += 190) { lamp(c, x, T); lamp(c, -x, T); }
    // vignette
    const g = c.createRadialGradient(0, -170, 90, 0, -170, Math.max(W, -T * 1.4) * 0.65);
    g.addColorStop(0, 'rgba(15,5,2,0)'); g.addColorStop(1, 'rgba(15,5,2,.62)');
    c.fillStyle = g; c.fillRect(L, T, W, -T + 5);
  }

  function windowAt(c, x) {
    const y = -278, w = 66, h = 84;
    c.fillStyle = '#27110a'; c.fillRect(x - w / 2 - 5, y - 5, w + 10, h + 10);
    c.fillStyle = lin(c, 0, y, 0, y + h, ['#0b1530', '#24335a', '#5c4767']); c.fillRect(x - w / 2, y, w, h);
    c.save(); c.beginPath(); c.rect(x - w / 2, y, w, h); c.clip();
    const cols = ['255,190,90', '255,110,80', '120,190,255', '255,225,160'];
    for (let i = 0; i < 9; i++) glow(c, x - 30 + (i * 23) % 62, y + 42 + (i * 17) % 38, 7 + (i % 3) * 3, cols[i % 4], 0.7);
    c.strokeStyle = 'rgba(190,215,255,.22)'; c.lineWidth = 0.8;
    for (let i = 0; i < 16; i++) { const rx = x - 32 + (i * 29) % 64, ry = y + (i * 37) % 80; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 2, ry + 9); c.stroke(); }
    c.restore();
    c.fillStyle = '#4c2614'; c.fillRect(x - 2, y, 4, h); c.fillRect(x - w / 2, y + h * 0.42, w, 4);
    c.fillStyle = '#6d3a1d'; c.fillRect(x - w / 2 - 8, y + h + 4, w + 16, 6);
  }
  function frame(c, x) {
    c.fillStyle = '#8a5a26'; c.fillRect(x - 20, -262, 40, 52);
    c.fillStyle = '#d9c39a'; c.fillRect(x - 16, -258, 32, 44);
    c.save(); c.translate(x - 3, -222); c.scale(0.5, 0.5); c.globalAlpha = 0.7; drawItem(c, 'amber', 1); c.restore();
  }
  function dartboard(c, x, y) {
    ell(c, x, y, 34, 34); c.fillStyle = '#140b08'; c.fill();
    for (let i = 0; i < 20; i++) {
      c.beginPath(); c.moveTo(x, y); c.arc(x, y, 27, i * TAU / 20, (i + 1) * TAU / 20); c.fillStyle = i % 2 ? '#d8bf93' : '#241510'; c.fill();
    }
    c.lineWidth = 3; c.strokeStyle = '#8f2a1e'; ell(c, x, y, 26, 26); c.stroke(); c.strokeStyle = '#2f6b3d'; ell(c, x, y, 15, 15); c.stroke();
    ell(c, x, y, 4, 4); c.fillStyle = '#b5301f'; c.fill();
    c.strokeStyle = '#f3e2c0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 7, y - 9); c.lineTo(x + 18, y - 17); c.stroke();
  }
  function neon(c, x, y) {
    c.save();
    glow(c, x, y, 170, '255,80,50', 0.34);
    c.font = 'italic 700 36px Rockwell, "Roboto Slab", Georgia, serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.shadowColor = '#ff4a2a'; c.shadowBlur = 26;
    c.strokeStyle = '#ff6142'; c.lineWidth = 4; c.strokeText('Last Call', x, y);
    c.shadowBlur = 8; c.strokeStyle = '#ffd9c8'; c.lineWidth = 1.4; c.strokeText('Last Call', x, y);
    c.shadowColor = '#ffb52e'; c.shadowBlur = 18; c.strokeStyle = '#ffc861'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x - 66, y + 27); c.quadraticCurveTo(x, y + 18, x + 66, y + 27); c.stroke();
    c.restore();
  }
  function chair(c, x, dir) {
    c.strokeStyle = '#1d0c06'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, -24); c.lineTo(x + dir * 5, -62); c.moveTo(x, -24); c.lineTo(x + dir * 3, 6);
    c.moveTo(x - dir * 18, -24); c.lineTo(x - dir * 19, 4); c.stroke();
    c.fillStyle = '#3b1a0d'; rr(c, Math.min(x, x - dir * 22) - 2, -28, 26, 6, 3); c.fill();
    c.fillStyle = '#31150a'; rr(c, x + dir * 4 - 4, -66, 8, 24, 3); c.fill();
  }
  function table(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.35)'; ell(c, 0, 10, 52, 9); c.fill();
    chair(c, 50, 1); chair(c, -50, -1);
    c.fillStyle = '#1f0d06'; c.fillRect(-4, -34, 8, 42); rr(c, -18, 5, 36, 6, 3); c.fill();
    c.fillStyle = '#3d1b0d'; ell(c, 0, -34, 38, 9); c.fill();
    c.fillStyle = lin(c, -36, 0, 36, 0, ['#75401f', '#b56c35', '#75401f']); ell(c, 0, -37, 38, 9); c.fill();
    // candle
    glow(c, 0, -50, 46, '255,170,70', 0.55);
    c.fillStyle = '#b8402a'; rr(c, -5, -49, 10, 12, 3); c.fill();
    c.fillStyle = '#ffe9a8'; ell(c, 0, -52, 2, 4.5); c.fill();
    c.restore();
  }
  function lamp(c, x, T) {
    const y = Math.max(T + 70, -372);
    c.strokeStyle = '#0f0604'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, T); c.lineTo(x, y - 18); c.stroke();
    c.beginPath(); c.moveTo(x - 24, y); c.lineTo(x - 120, -20); c.lineTo(x + 120, -20); c.lineTo(x + 24, y); c.closePath();
    c.fillStyle = lin(c, 0, y, 0, -20, ['rgba(255,190,95,.22)', 'rgba(255,180,90,0)']); c.fill();
    glow(c, x, y + 3, 95, '255,185,90', 0.6);
    c.beginPath(); c.moveTo(x - 27, y); c.quadraticCurveTo(x - 22, y - 22, x, y - 24); c.quadraticCurveTo(x + 22, y - 22, x + 27, y); c.closePath();
    c.fillStyle = lin(c, x - 27, 0, x + 27, 0, ['#123a2b', '#2c7355', '#0e2d22']); c.fill();
    c.fillStyle = '#fff0c2'; ell(c, x, y, 20, 5); c.fill();
  }

  /* ---------- the counter (static layer, drawn over the customer) ---------- */

  function paintCounter(c, v) {
    const { L, R, B } = v, W = R - L, lip = Math.max(150, B - 70);
    c.fillStyle = lin(c, 0, 0, 0, lip, ['#b8682f', '#95491d', '#6b3013']); c.fillRect(L, 0, W, lip);
    // long grain, running with the slide
    for (let i = 0; i < 46; i++) {
      const y = 4 + Math.pow(i / 46, 1.4) * (lip - 6);
      c.strokeStyle = i % 3 ? 'rgba(50,18,5,.16)' : 'rgba(255,200,130,.10)';
      c.lineWidth = 0.6 + i / 40;
      c.beginPath(); c.moveTo(L, y);
      for (let x = L; x <= R + 30; x += 30) c.lineTo(x, y + Math.sin(x * 0.013 + i * 2.1) * (1 + i * 0.05));
      c.stroke();
    }
    c.strokeStyle = 'rgba(35,12,3,.5)'; c.lineWidth = 1.5;
    for (const y of [26, 96]) { c.beginPath(); c.moveTo(L, y); c.lineTo(R, y); c.stroke(); }
    // polished sheen and lamp reflections
    c.fillStyle = lin(c, 0, 0, 0, 9, ['rgba(255,225,170,.75)', 'rgba(255,200,130,0)']); c.fillRect(L, 0, W, 9);
    for (let x = 118; x < R + 80; x += 190) for (const s of [-1, 1]) {
      c.save(); c.translate(x * s, 46); c.scale(1, 0.5); glow(c, 0, 0, 100, '255,215,150', 0.3); c.restore();
    }
    // the slide lane, damp and shiny
    c.fillStyle = lin(c, 0, LANE_Y - 12, 0, LANE_Y + 12, ['rgba(255,235,200,0)', 'rgba(255,235,200,.17)', 'rgba(255,235,200,0)']);
    c.fillRect(L, LANE_Y - 12, W, 24);
    // rubber bar mat
    const my = lip - 48;
    if (my > 92) {
      c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -126, my + 4, 252, 38, 6); c.fill();
      c.fillStyle = '#1b1412'; rr(c, -126, my, 252, 38, 6); c.fill();
      c.fillStyle = '#3a2b26'; for (let x = -118; x < 116; x += 9) for (let k = 0; k < 3; k++) { ell(c, x + 3, my + 8 + k * 11, 2.6, 2.6); c.fill(); }
    }
    // bartender's side: brass rail and dark under-counter
    c.fillStyle = lin(c, 0, lip, 0, lip + 14, ['#f0c163', '#a86d22', '#4d2a0a']); c.fillRect(L, lip, W, 14);
    if (B > lip + 14) {
      c.fillStyle = lin(c, 0, lip + 14, 0, B, ['#1d0d07', '#0d0503']); c.fillRect(L, lip + 14, W, B - lip - 14);
      c.save();
      for (let i = 0, x = L + 16; x < R; x += 34, i++) {
        const cap = ['#b5301f', '#2c7355', '#d9a03a', '#4b6ea8'][i % 4];
        c.fillStyle = 'rgba(80,45,22,.9)'; rr(c, x - 6, lip + 36, 12, 60, 4); c.fill();
        c.fillStyle = cap; rr(c, x - 7, lip + 28, 14, 10, 3); c.fill();
      }
      c.restore();
    }
  }

  /* Coaster and timing brackets; half-widths are the real hit windows. */
  function drawSweetSpot(c, good, perfect, heat, t) {
    c.save(); c.translate(HAND_X, LANE_Y);
    c.fillStyle = 'rgba(0,0,0,.28)'; ell(c, 0, 2.5, 31, 9.5); c.fill();
    c.fillStyle = '#f1dcae'; ell(c, 0, 0, 31, 9.5); c.fill();
    c.strokeStyle = '#b5301f'; c.lineWidth = 2; ell(c, 0, 0, 26, 7.6); c.stroke();
    c.fillStyle = '#b5301f'; ell(c, 0, 0, perfect, Math.min(6, perfect * 0.4)); c.fill();
    c.strokeStyle = `rgba(255,226,150,${0.6 + 0.4 * heat + 0.08 * Math.sin(t * 5)})`; c.lineWidth = 3 + heat * 1.5; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(s * (good - 7), -11); c.lineTo(s * good, -11); c.lineTo(s * good, 13); c.lineTo(s * (good - 7), 13); c.stroke();
    }
    c.restore();
  }

  /* ---------- the customer ---------- */

  const SHIRT = ['#7d2019', '#b23a29', '#7d2019'];

  function mix(a, b, k) {
    const p = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
    const A = p(a), B = p(b);
    return `rgb(${A.map((x, i) => Math.round(x + (B[i] - x) * k)).join(',')})`;
  }

  /* g: { look:-1..1, mood, sick:0..1, skin, buzz:0..1, gulp, slump, t } */
  function drawGuy(c, g) {
    const skin = mix('#e0a274', g.skin || '#e0a274', g.sick);
    const shade = mix('#b87a50', g.skin || '#b87a50', g.sick * 0.7);
    const breathe = Math.sin(g.t * 1.8) * 1.2;
    c.save();
    if (g.slump) { c.translate(g.slump * 26, g.slump * g.slump * 290); c.rotate(g.slump * 0.35); }
    // torso
    c.beginPath(); c.moveTo(-74, 12); c.bezierCurveTo(-80, -60, -78, -112, -42, -124 + breathe);
    c.quadraticCurveTo(0, -136 + breathe, 42, -124 + breathe); c.bezierCurveTo(78, -112, 80, -60, 74, 12); c.closePath();
    c.fillStyle = lin(c, -76, 0, 76, 0, SHIRT); c.fill();
    c.save(); c.clip();
    c.fillStyle = 'rgba(25,8,10,.34)';
    for (let x = -72; x < 80; x += 24) c.fillRect(x, -140, 9, 160);
    for (let y = -122; y < 10; y += 24) c.fillRect(-84, y + breathe, 168, 9);
    c.fillStyle = 'rgba(255,220,150,.28)';
    for (let x = -56; x < 80; x += 24) c.fillRect(x, -140, 1.6, 160);
    c.fillStyle = '#e8dcc8'; c.beginPath(); c.moveTo(-17, -136); c.lineTo(17, -136); c.lineTo(0, -92); c.fill();
    c.restore();
    c.fillStyle = '#8e271d'; // collar
    c.beginPath(); c.moveTo(-22, -134); c.lineTo(-2, -100); c.lineTo(-26, -108); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(22, -134); c.lineTo(2, -100); c.lineTo(26, -108); c.closePath(); c.fill();

    // head
    c.translate(0, -136); c.rotate(Math.sin(g.t * 1.3) * 0.05 * g.buzz + (g.mood === 'drink' ? -0.09 : 0)); c.translate(0, 136 + breathe * 0.7);
    c.fillStyle = shade; rr(c, -13, -156, 26, 34, 9); c.fill();
    for (const s of [-1, 1]) { c.fillStyle = shade; ell(c, s * 35, -192, 7, 10); c.fill(); }
    c.fillStyle = skin; c.beginPath(); c.moveTo(-34, -212); c.bezierCurveTo(-36, -160, -22, -146, 0, -146); c.bezierCurveTo(22, -146, 36, -160, 34, -212); c.bezierCurveTo(30, -246, -30, -246, -34, -212); c.fill();
    // beard
    c.fillStyle = '#4a2817'; c.beginPath(); c.moveTo(-34, -194); c.bezierCurveTo(-36, -150, -18, -138, 0, -138); c.bezierCurveTo(18, -138, 36, -150, 34, -194);
    c.bezierCurveTo(28, -178, 20, -184, 0, -184); c.bezierCurveTo(-20, -184, -28, -178, -34, -194); c.fill();
    // cheeks flush with every beer
    c.fillStyle = `rgba(225,60,40,${0.12 + 0.4 * g.buzz * (1 - g.sick)})`;
    ell(c, -21, -188, 8, 5.5); c.fill(); ell(c, 21, -188, 8, 5.5); c.fill();

    // eyes
    const dead = g.mood === 'dead', shut = g.mood === 'drink' || (g.mood === 'idle' && g.t % 3.7 < 0.12);
    for (const s of [-1, 1]) {
      const ex = s * 13, ey = -203;
      if (dead) {
        c.strokeStyle = '#2a120a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath();
        c.moveTo(ex - 5, ey - 5); c.lineTo(ex + 5, ey + 5); c.moveTo(ex + 5, ey - 5); c.lineTo(ex - 5, ey + 5); c.stroke();
      } else if (shut || g.mood === 'happy') {
        c.strokeStyle = '#2a120a'; c.lineWidth = 2.6; c.lineCap = 'round';
        c.beginPath(); c.arc(ex, ey + (shut ? -2 : 3), 6, shut ? 0.4 : Math.PI + 0.4, shut ? Math.PI - 0.4 : TAU - 0.4); c.stroke();
      } else {
        const wide = g.mood === 'worried' ? 1.2 : 1;
        c.fillStyle = '#fff8ec'; ell(c, ex, ey, 7 * wide, 6.2 * wide); c.fill();
        c.fillStyle = '#2a120a'; ell(c, ex + g.look * 3.6, ey + 1.6, 3.1, 3.4); c.fill();
        if (g.mood === 'idle') { c.fillStyle = skin; c.fillRect(ex - 8, ey - 8, 16, 4.5 + g.buzz * 2); }
      }
      // brows
      const tilt = g.mood === 'worried' ? -4 : g.mood === 'angry' ? 4 : 0, lift = g.mood === 'happy' ? -3 : 0;
      c.strokeStyle = '#4a2817'; c.lineWidth = 4.5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(ex - s * 7, -215 + tilt + lift); c.lineTo(ex + s * 8, -215 - tilt * 0.4 + lift); c.stroke();
    }
    c.fillStyle = shade; rr(c, -5.5, -203, 11, 18, 5); c.fill();
    c.fillStyle = skin; ell(c, 0, -188, 7.5, 5.5); c.fill();
    // mouth
    c.fillStyle = '#54160f'; c.strokeStyle = '#c9775a'; c.lineWidth = 2.6; c.beginPath();
    if (g.mood === 'happy') { c.moveTo(-10, -173); c.quadraticCurveTo(0, -157, 10, -173); c.closePath(); c.fill(); }
    else if (g.mood === 'drink' || g.mood === 'worried') { ell(c, MOUTH.x * 0.5, -169, 5.5, 5); c.fill(); }
    else if (dead) { ell(c, 0, -167, 9, 6); c.fill(); c.fillStyle = '#e06a6a'; rr(c, 0, -168, 8, 14, 4); c.fill(); }
    else if (g.mood === 'angry') { c.arc(0, -162, 8, Math.PI + 0.5, -0.5); c.stroke(); }
    else { c.moveTo(-7, -170); c.quadraticCurveTo(1, -166, 8, -171); c.stroke(); }
    // cap
    c.fillStyle = '#274b46'; c.beginPath(); c.moveTo(-37, -214); c.bezierCurveTo(-38, -260, 38, -260, 37, -214); c.closePath(); c.fill();
    c.fillStyle = '#f1dcae'; ell(c, 0, -233, 12, 10); c.fill();
    c.save(); c.translate(-1.5, -226); c.scale(0.25, 0.25); drawItem(c, 'lager', 0); c.restore();
    c.fillStyle = '#18332f'; c.beginPath(); c.moveTo(-41, -212); c.quadraticCurveTo(0, -232, 41, -212); c.quadraticCurveTo(0, -221, -41, -212); c.fill();
    c.restore();
  }

  function limb(c, sx, sy, hx, hy, bend, w) {
    // two-bone arm: shoulder to hand with the elbow pushed sideways
    const dx = hx - sx, dy = hy - sy, d = Math.min(Math.hypot(dx, dy), 139) || 1, a = 70;
    const h = Math.sqrt(a * a - d * d / 4), mx = sx + dx / 2, my = sy + dy / 2, n = Math.hypot(dx, dy) || 1;
    const ex = mx + (-dy / n) * h * bend, ey = my + (dx / n) * h * bend;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [col, lw] of [['#5d1510', w + 3], ['#a03325', w]]) {
      c.strokeStyle = col; c.lineWidth = lw;
      c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.lineTo(hx - (hx - ex) * 0.17, hy - (hy - ey) * 0.17); c.stroke();
    }
    return Math.atan2(hy - ey, hx - ex);
  }
  function hand(c, x, y, rot, grip, skin) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.strokeStyle = skin; c.fillStyle = skin; c.lineCap = 'round';
    ell(c, 0, 0, 12, 10.5); c.fill();
    c.lineWidth = 6;
    for (let i = 0; i < 4; i++) {
      const o = -7.5 + i * 5;
      c.beginPath(); c.moveTo(4, o); c.lineTo(grip ? 12 : 19 - Math.abs(i - 1.5) * 2, o * (grip ? 1 : 1.25)); c.stroke();
    }
    c.beginPath(); c.moveTo(-2, 8); c.lineTo(grip ? 8 : 9, 14); c.stroke();
    c.strokeStyle = 'rgba(110,55,25,.45)'; c.lineWidth = 1.1;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(5, -5 + i * 5); c.lineTo(grip ? 13 : 16, (-5 + i * 5) * 1.1); c.stroke(); }
    c.restore();
  }
  const skinOf = g => mix('#e0a274', g.skin || '#e0a274', g.sick);

  function drawRestingArm(c, g) {
    limb(c, -60, -100, -46, 20, 1, 25);
    hand(c, -42, 21, 0.25, false, skinOf(g));
  }
  function drawActiveArm(c, g, hx, hy, grip) {
    // elbow stays on the outside whether the hand is on the bar or at his mouth
    const bend = -Math.max(-1, Math.min(1, (hy + 100) / 45));
    const a = limb(c, 60, -100, hx, hy, bend, 25);
    hand(c, hx, hy, grip ? Math.PI : a * 0.6 + 0.5, grip, skinOf(g));
  }

  window.LCArt = {
    HAND_X, LANE_Y, MOUTH, ITEMS, drawItem, paintRoom, paintLight, paintCounter, drawSweetSpot,
    drawGuy, drawRestingArm, drawActiveArm, table, glow, ell, rr
  };
})();
