/* v5 Lab — set C: grids, patterns, optics & pixels */
(function () {
  "use strict";
  var INK = "#e9e8e4", RED = "#e1251b", TAU = 6.2832, MONO = "500 10px 'Geist Mono', monospace";
  function clear(a) { a.ctx.fillStyle = "#000"; a.ctx.fillRect(0, 0, a.w, a.h); }
  function hash(x, y) { var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function noise(x, y) { // smooth value noise, 0..1
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var p = hash(ix, iy), q = hash(ix + 1, iy), r = hash(ix, iy + 1), s = hash(ix + 1, iy + 1);
    return p + (q - p) * fx + (r - p) * fy + (p - q - r + s) * fx * fy;
  }

  /* C01 — Halftone: a hex dot screen with a slow wave; the pointer is a lens, a click sends a shock ring */
  function halftone(a) {
    var S = 13, px = -1, py = -1, shocks = [], now = 0;
    return {
      down: function () { if (a.mx >= 0) shocks.push({ x: a.mx, y: a.my, t0: now }); },
      frame: function (t) {
        var c = a.ctx, on = a.mx >= 0; now = t; clear(a);
        var tx = on ? a.mx : a.w * (.5 + .32 * Math.sin(t * .45)), ty = on ? a.my : a.h * (.5 + .3 * Math.sin(t * .31 + 1));
        if (px < 0) { px = tx; py = ty; } px += (tx - px) * .1; py += (ty - py) * .1;
        shocks = shocks.filter(function (s) { return t - s.t0 < 2.2; });
        var hot = [], rows = Math.ceil(a.h / (S * .87)) + 1, cols = Math.ceil(a.w / S) + 1;
        c.fillStyle = INK; c.beginPath();
        for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
          var x = i * S + (j & 1 ? S / 2 : 0), y = j * S * .87, d = Math.hypot(x - px, y - py);
          var v = .32 * (.5 + .5 * Math.sin(x * .012 + y * .018 + t * .8)) + .12 * Math.sin(d * .06 - t * 3) + .62 * Math.exp(-d * d / 6000);
          for (var k = 0; k < shocks.length; k++) {
            var s = shocks[k], age = t - s.t0, q = Math.hypot(x - s.x, y - s.y) - age * 300;
            v += .7 * Math.exp(-q * q / 500) * (1 - age / 2.2);
          }
          var r = Math.max(0, Math.min(1, v)) * S * .56;
          if (r < .5) continue;
          if (v > .92) { hot.push(x, y, r); continue; }
          c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU);
        }
        c.fill(); c.fillStyle = RED; c.beginPath();
        for (var h = 0; h < hot.length; h += 3) { c.moveTo(hot[h] + hot[h + 2], hot[h + 1]); c.arc(hot[h], hot[h + 1], hot[h + 2], 0, TAU); }
        c.fill();
      }
    };
  }

  /* C02 — Moiré: two near-identical line screens inside a disc; the pointer slides one over the other */
  function moire(a) {
    var ox = 0, oy = 0, ang = 0, da = .05;
    function screen(c, cx, cy, th, gap, L) {
      var ca = Math.cos(th), sa = Math.sin(th);
      c.beginPath();
      for (var k = -L; k <= L; k += gap) { var x0 = cx - sa * k, y0 = cy + ca * k; c.moveTo(x0 - ca * L, y0 - sa * L); c.lineTo(x0 + ca * L, y0 + sa * L); }
      c.stroke();
    }
    return {
      frame: function (t) {
        var c = a.ctx, cx = a.w / 2, cy = a.h / 2, R = Math.min(a.w, a.h) * .42, on = a.mx >= 0;
        clear(a);
        var tx = on ? (a.mx - cx) * .4 : Math.sin(t * .4) * R * .14, ty = on ? (a.my - cy) * .4 : Math.cos(t * .27) * R * .1;
        ox += (tx - ox) * .08; oy += (ty - oy) * .08;
        ang += a.down ? .01 : .0025;
        da += ((on ? (a.mx / a.w - .5) * .3 : .05 + .04 * Math.sin(t * .5)) - da) * .06;
        c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
        c.strokeStyle = INK; c.lineWidth = 1.5;
        screen(c, cx, cy, ang, 6, R);
        screen(c, cx + ox, cy + oy, ang + da, 6.3, R * 1.6);
        c.restore();
        c.strokeStyle = "rgba(233,232,228,.22)"; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, R + 9, 0, TAU); c.stroke();
        c.fillStyle = RED; c.beginPath(); c.arc(cx + ox, cy + oy, 3, 0, TAU); c.fill();
      }
    };
  }

  /* C03 — Scope: a lissajous on a CRT with phosphor persistence; pointer detunes, click changes the ratio */
  function scope(a) {
    var RAT = [[3, 2], [1, 2], [3, 4], [5, 4], [2, 3], [1, 3], [5, 6]], ri = 0, sx = 3, sy = 2, ph = 0;
    return {
      resize: function () { if (a.w && a.h) clear(a); },
      down: function () { ri = (ri + 1) % RAT.length; },
      frame: function (t) {
        var c = a.ctx, cx = a.w / 2, cy = a.h / 2, R = Math.min(a.w, a.h) * .36, on = a.mx >= 0;
        c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(0, 0, a.w, a.h);
        sx += (RAT[ri][0] + (on ? (a.mx / a.w - .5) * .6 : 0) - sx) * .05;
        sy += (RAT[ri][1] + (on ? (a.my / a.h - .5) * .6 : 0) - sy) * .05;
        ph += .015;
        c.beginPath();
        for (var i = 0; i <= 480; i++) {
          var u = i / 480 * TAU, x = cx + R * Math.sin(sx * u + ph), y = cy + R * Math.sin(sy * u);
          if (i) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.lineJoin = "round"; c.strokeStyle = "rgba(225,37,27,.35)"; c.lineWidth = 4; c.stroke();
        c.strokeStyle = INK; c.lineWidth = 1.1; c.stroke();
        c.fillStyle = "rgba(233,232,228,.03)";
        for (var k = -4; k <= 4; k++) { c.fillRect(cx + k * R / 4, cy - R * 1.1, 1, R * 2.2); c.fillRect(cx - R * 1.1, cy + k * R / 4, R * 2.2, 1); }
        c.fillStyle = "rgba(0,0,0,.28)"; for (var s = 0; s < a.h; s += 3) c.fillRect(0, s, a.w, 1);
        c.fillStyle = "#000"; c.fillRect(10, a.h - 28, 150, 18);
        c.fillStyle = "rgba(233,232,228,.6)"; c.font = MONO; c.textBaseline = "middle";
        c.fillText("X " + sx.toFixed(2) + "   Y " + sy.toFixed(2), 14, a.h - 19);
      }
    };
  }

  /* C04 — Dissolve: pixel patterns wipe into each other; hover previews the next one, click commits */
  function dissolve(a) {
    var S = 10, cols = 0, rows = 0, rnd = [], cur = 0, prev = 0, p = 1, last = 0, now = 0;
    var B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    var PAT = [
      function (i, j, t) { return (i + j + (t * 6 | 0)) % 8 < 3 ? 1 : 0; },
      function (i, j) { return ((i >> 2) + (j >> 2)) & 1; },
      function (i, j, t) { var d = Math.hypot(i - cols / 2, j - rows / 2); return d < 1.6 ? 2 : (((d - t * 4) % 6) + 6) % 6 < 2 ? 1 : 0; },
      function (i, j, t) { return j / rows * .95 + .2 * Math.sin(i * .25 + t) > B[(j & 3) * 4 + (i & 3)] / 16 ? 1 : 0; }
    ];
    function go() {
      if (p < 1) return;
      prev = cur; cur = (cur + 1) % PAT.length; p = 0; last = now;
      for (var k = 0; k < rnd.length; k++) rnd[k] = Math.random();
    }
    return {
      resize: function () { cols = Math.max(1, Math.ceil(a.w / S)); rows = Math.max(1, Math.ceil(a.h / S)); rnd = []; for (var k = 0; k < cols * rows; k++) rnd.push(Math.random()); },
      down: go,
      frame: function (t) {
        var c = a.ctx, on = a.mx >= 0, nx = PAT[(cur + 1) % PAT.length], red = []; now = t; clear(a);
        if (p < 1) p = Math.min(1, p + .018); else if (t - last > (on ? 7 : 4)) go();
        c.fillStyle = INK;
        for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
          var r = rnd[j * cols + i], f = r < p ? PAT[cur] : PAT[prev];
          if (on && p >= 1 && Math.hypot(i * S + S / 2 - a.mx, j * S + S / 2 - a.my) < 48) f = nx;
          var v = f(i, j, t);
          if (v === 2 || (p < 1 && r < p && r > p - .05)) red.push(i, j);
          else if (v) c.fillRect(i * S, j * S, S - 1, S - 1);
        }
        c.fillStyle = RED;
        for (var k = 0; k < red.length; k += 2) c.fillRect(red[k] * S, red[k + 1] * S, S - 1, S - 1);
        if (on && p >= 1) { c.strokeStyle = "rgba(233,232,228,.35)"; c.lineWidth = 1; c.beginPath(); c.arc(a.mx, a.my, 52, 0, TAU); c.stroke(); }
      }
    };
  }

  /* C05 — Blocks: an isometric field of columns breathing; the pointer lifts them, press to push harder */
  function iso(a) {
    var N = 10, pi = 5, pj = 5, pr = 1;
    function face(c, p, col) {
      c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]);
      for (var k = 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]);
      c.closePath(); c.fill(); c.stroke();
    }
    return {
      frame: function (t) {
        var c = a.ctx, on = a.mx >= 0; clear(a);
        var s = a.w * .44 / N, ox = a.w / 2, oy = a.h * .5 - N * s * .5 + s * 1.5;
        var u = (a.mx - ox) / s, v = (a.my + s * 1.5 - oy) / (s * .5);
        var ti = on ? (u + v) / 2 : N / 2 - .5 + Math.sin(t * .6) * N * .35, tj = on ? (v - u) / 2 : N / 2 - .5 + Math.cos(t * .45) * N * .35;
        pi += (ti - pi) * .12; pj += (tj - pj) * .12; pr += ((a.down ? 1.7 : 1) - pr) * .1;
        c.lineWidth = 1; c.strokeStyle = "#000"; c.lineJoin = "round";
        for (var d = 0; d <= 2 * N - 2; d++) for (var i = Math.max(0, d - N + 1); i <= Math.min(d, N - 1); i++) {
          var j = d - i, x = ox + (i - j) * s, y = oy + (i + j) * s * .5;
          var bump = Math.exp(-((i - pi) * (i - pi) + (j - pj) * (j - pj)) / (2.4 * pr));
          var wave = .5 + .5 * Math.sin(i * .55 + t * 1.1) * Math.cos(j * .45 - t * .8);
          var H = s * (.4 + 1.3 * wave) + bump * s * 3.2 * pr, top = y - H;
          var g = Math.round(70 + 150 * Math.min(1, H / (s * 4)));
          face(c, [x - s, top + s * .5, x, top + s, x, y + s, x - s, y + s * .5], "#262625");
          face(c, [x, top + s, x + s, top + s * .5, x + s, y + s * .5, x, y + s], "#121211");
          face(c, [x, top, x + s, top + s * .5, x, top + s, x - s, top + s * .5], bump > .6 ? RED : "rgb(" + g + "," + g + "," + (g - 3) + ")");
        }
      }
    };
  }

  /* C06 — Truchet: quarter-arc tiles that rotate as you pass over them; click flips a whole patch */
  function truchet(a) {
    var S = 34, cols = 0, rows = 0, T = [], lastCell = -1, H = Math.PI / 2;
    function flip(k, heat) { var q = T[k]; if (q) { q.g += H; q.hot = Math.max(q.hot, heat); } }
    function cell(i, j) { return i >= 0 && j >= 0 && i < cols && j < rows ? j * cols + i : -1; }
    return {
      resize: function () {
        cols = Math.max(1, Math.ceil(a.w / S)); rows = Math.max(1, Math.ceil(a.h / S)); T = [];
        for (var k = 0; k < cols * rows; k++) { var r = (Math.random() * 2 | 0) * H; T.push({ r: r, g: r, hot: 0 }); }
      },
      move: function () { if (a.mx < 0) return; var k = cell(a.mx / S | 0, a.my / S | 0); if (k !== lastCell) { lastCell = k; flip(k, 1); } },
      down: function () {
        var ci = a.mx / S | 0, cj = a.my / S | 0;
        for (var dj = -2; dj <= 2; dj++) for (var di = -2; di <= 2; di++) if (di * di + dj * dj <= 5) flip(cell(ci + di, cj + dj), 1);
      },
      frame: function () {
        var c = a.ctx, h = S / 2; clear(a);
        if (T.length && Math.random() < .3) flip(Math.random() * T.length | 0, .5);
        T.forEach(function (q) { q.r += (q.g - q.r) * .16; q.hot *= .96; });
        c.lineWidth = S * .14; c.lineCap = "butt";
        for (var pass = 0; pass < 2; pass++) {
          c.strokeStyle = pass ? RED : INK; c.beginPath();
          for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
            var q = T[j * cols + i]; if ((q.hot > .45) !== !!pass) continue;
            var cx = i * S + h, cy = j * S + h, co = Math.cos(q.r), si = Math.sin(q.r);
            for (var e = -1; e <= 1; e += 2) { // two opposite corners
              var px = cx + (e * h * co - e * h * si), py = cy + (e * h * si + e * h * co), a0 = q.r + (e < 0 ? 0 : Math.PI);
              c.moveTo(px + h * Math.cos(a0), py + h * Math.sin(a0)); c.arc(px, py, h, a0, a0 + H);
            }
          }
          c.stroke();
        }
      }
    };
  }

  /* C07 — Ripple: a dot lattice pushed by expanding rings; click or drag to drop more */
  function ripple(a) {
    var R = [], S = 15, next = 0, now = 0, lastDrop = -1, LIFE = 3.5;
    function drop(x, y) { R.push({ x: x, y: y, t0: now }); if (R.length > 10) R.shift(); lastDrop = now; }
    return {
      down: function () { if (a.mx >= 0) drop(a.mx, a.my); },
      move: function () { if (a.down && a.mx >= 0 && now - lastDrop > .12) drop(a.mx, a.my); },
      frame: function (t) {
        var c = a.ctx, hot = []; now = t; clear(a);
        if (t > next) { if (a.mx < 0) drop(a.w * (.2 + Math.random() * .6), a.h * (.2 + Math.random() * .6)); next = t + 1.8; }
        R = R.filter(function (r) { return t - r.t0 < LIFE; });
        c.lineWidth = 1;
        R.forEach(function (r) { var age = t - r.t0; c.strokeStyle = "rgba(233,232,228," + ((1 - age / LIFE) * .16).toFixed(3) + ")"; c.beginPath(); c.arc(r.x, r.y, age * 150, 0, TAU); c.stroke(); });
        c.fillStyle = INK;
        for (var y0 = S / 2; y0 < a.h; y0 += S) for (var x0 = S / 2; x0 < a.w; x0 += S) {
          var dx = 0, dy = 0, e = 0;
          for (var k = 0; k < R.length; k++) {
            var r = R[k], age = t - r.t0, ux = x0 - r.x, uy = y0 - r.y, d = Math.hypot(ux, uy) + .001, q = d - age * 150;
            var amp = Math.exp(-q * q / 300) * (1 - age / LIFE) * 9;
            dx += ux / d * amp; dy += uy / d * amp; e += amp;
          }
          var z = 1.2 + Math.min(e, 10) * .25;
          if (e > 5.5) hot.push(x0 + dx - z / 2, y0 + dy - z / 2, z); else c.fillRect(x0 + dx - z / 2, y0 + dy - z / 2, z, z);
        }
        c.fillStyle = RED;
        for (var h = 0; h < hot.length; h += 3) c.fillRect(hot[h], hot[h + 1], hot[h + 2], hot[h + 2]);
      }
    };
  }

  /* C08 — Op Art: a checkerboard bulging under a lens; press to pinch instead */
  function opart(a) {
    var px = -1, py = -1, k = .95;
    function quad(c, V, n1, q) { c.moveTo(V[q * 2], V[q * 2 + 1]); c.lineTo(V[q * 2 + 2], V[q * 2 + 3]); c.lineTo(V[(q + n1 + 1) * 2], V[(q + n1 + 1) * 2 + 1]); c.lineTo(V[(q + n1) * 2], V[(q + n1) * 2 + 1]); c.closePath(); }
    return {
      frame: function (t) {
        var c = a.ctx, on = a.mx >= 0; clear(a);
        var n = 12, s = a.w / n, rows = Math.ceil(a.h / s) + 1, n1 = n + 1, V = [];
        var tx = on ? a.mx : a.w / 2 + Math.sin(t * .5) * a.w * .25, ty = on ? a.my : a.h / 2 + Math.sin(t * .37) * a.h * .25;
        if (px < 0) { px = tx; py = ty; } px += (tx - px) * .1; py += (ty - py) * .1;
        k += ((a.down ? -.65 : .95) - k) * .1;
        var R2 = Math.pow(Math.min(a.w, a.h) * .33, 2);
        for (var j = 0; j <= rows; j++) for (var i = 0; i <= n; i++) {
          var x = i * s + Math.sin(j * .6 + t * 1.2) * s * .1, y = j * s, dx = x - px, dy = y - py, f = k * Math.exp(-(dx * dx + dy * dy) / R2);
          V.push(x + dx * f, y + dy * f);
        }
        var ri = Math.floor(px / s), rj = Math.floor(py / s);
        c.fillStyle = INK; c.beginPath();
        for (j = 0; j < rows; j++) for (i = 0; i < n; i++) if ((i + j) & 1 && !(i === ri && j === rj)) quad(c, V, n1, j * n1 + i);
        c.fill();
        if (ri >= 0 && ri < n && rj >= 0 && rj < rows) { c.fillStyle = RED; c.beginPath(); quad(c, V, n1, rj * n1 + ri); c.fill(); }
      }
    };
  }

  /* C09 — Torus: a hand-projected wireframe; the pointer steers it, drag to spin */
  function wire(a) {
    var U = 28, V = 12, ax = .6, ay = 0, vx = .004, vy = .009, drag = false, lx = 0, ly = 0;
    var ALPHA = [.95, .45, .16];
    return {
      down: function () { drag = true; lx = a.mx; ly = a.my; },
      up: function () { drag = false; },
      move: function () { if (!drag || a.mx < 0) return; vy = (a.mx - lx) * .006; vx = (a.my - ly) * .006; lx = a.mx; ly = a.my; },
      frame: function () {
        var c = a.ctx, on = a.mx >= 0; clear(a);
        if (!drag) { vx += ((on ? (a.my / a.h - .5) * .05 : .004) - vx) * .03; vy += ((on ? (a.mx / a.w - .5) * .05 : .009) - vy) * .03; }
        ax += vx; ay += vy;
        var cx = a.w / 2, cy = a.h / 2, F = Math.min(a.w, a.h) * .9, ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(ay), sb = Math.sin(ay), P = [];
        for (var i = 0; i < U; i++) for (var j = 0; j < V; j++) {
          var th = i / U * TAU, ph = j / V * TAU, rr = 1 + .4 * Math.cos(ph);
          var x = rr * Math.cos(th), y = .4 * Math.sin(ph), z = rr * Math.sin(th);
          var x1 = x * cb + z * sb, z1 = -x * sb + z * cb, y2 = y * ca - z1 * sa, z2 = y * sa + z1 * ca, p = F / (z2 + 3.4);
          P.push(cx + x1 * p, cy + y2 * p, z2);
        }
        function seg(q, r) { c.moveTo(P[q * 3], P[q * 3 + 1]); c.lineTo(P[r * 3], P[r * 3 + 1]); }
        c.lineWidth = 1;
        for (var b = 0; b < 4; b++) {
          c.strokeStyle = b === 3 ? RED : "rgba(233,232,228," + ALPHA[b] + ")"; c.lineWidth = b === 3 ? 1.8 : 1; c.beginPath();
          for (i = 0; i < U; i++) for (j = 0; j < V; j++) {
            var q = i * V + j, nU = ((i + 1) % U) * V + j, nV = i * V + (j + 1) % V;
            [nU, nV].forEach(function (r, w) {
              var red = w === 1 && i === 0, zz = (P[q * 3 + 2] + P[r * 3 + 2]) / 2, bk = red ? 3 : zz < -.4 ? 0 : zz < .4 ? 1 : 2;
              if (bk === b) seg(q, r);
            });
          }
          c.stroke();
        }
      }
    };
  }

  /* C10 — Warp: a starfield tunnel; the pointer moves the vanishing point, hold to jump */
  function warp(a) {
    var N = 520, ST = [], sp = .5, vx = -1, vy = -1;
    function seed(s, far) { s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; s.z = far ? 1 : .05 + Math.random() * .95; s.red = Math.random() < .06; return s; }
    for (var n = 0; n < N; n++) ST.push(seed({}, false));
    return {
      frame: function (t) {
        var c = a.ctx, on = a.mx >= 0; clear(a);
        var tx = on ? a.mx : a.w / 2 + Math.sin(t * .3) * a.w * .12, ty = on ? a.my : a.h / 2 + Math.cos(t * .23) * a.h * .08;
        if (vx < 0) { vx = tx; vy = ty; } vx += (tx - vx) * .06; vy += (ty - vy) * .06;
        sp += ((a.down ? 3.2 : .45) - sp) * .05;
        var K = Math.max(a.w, a.h) * .5;
        ST.forEach(function (s) {
          var pz = s.z; s.z -= sp * .008; s.skip = false;
          if (s.z < .03) { seed(s, true); s.skip = true; return; }
          s.ax = vx + s.x / pz * K; s.ay = vy + s.y / pz * K; s.bx = vx + s.x / s.z * K; s.by = vy + s.y / s.z * K;
        });
        c.lineCap = "round";
        for (var pass = 0; pass < 3; pass++) {
          c.strokeStyle = pass === 2 ? RED : INK; c.lineWidth = pass === 1 ? 2 : 1.2; c.beginPath();
          for (var i = 0; i < N; i++) {
            var s = ST[i]; if (s.skip) continue;
            if ((pass === 2) !== s.red || (pass < 2 && (s.z < .35) !== (pass === 1))) continue;
            c.moveTo(s.ax, s.ay); c.lineTo(s.bx, s.by);
          }
          c.stroke();
        }
        c.strokeStyle = "rgba(233,232,228,.3)"; c.lineWidth = 1; c.beginPath();
        c.moveTo(vx - 8, vy); c.lineTo(vx + 8, vy); c.moveTo(vx, vy - 8); c.lineTo(vx, vy + 8); c.stroke();
      }
    };
  }

  /* C11 — Thermal: iso-lines of a drifting heat field (marching squares); the pointer is warm, click leaves heat */
  var MP = [0, 0, 0, 0, 0, 0, 0, 0];
  function march(c, F, cols, rows, S, l) {
    for (var j = 0; j < rows - 1; j++) for (var i = 0; i < cols - 1; i++) {
      var k = j * cols + i, A = F[k], B = F[k + 1], C = F[k + cols + 1], D = F[k + cols], x = i * S, y = j * S, n = 0;
      if ((A > l) !== (B > l)) { MP[n++] = x + S * (l - A) / (B - A); MP[n++] = y; }
      if ((B > l) !== (C > l)) { MP[n++] = x + S; MP[n++] = y + S * (l - B) / (C - B); }
      if ((D > l) !== (C > l)) { MP[n++] = x + S * (l - D) / (C - D); MP[n++] = y + S; }
      if ((A > l) !== (D > l)) { MP[n++] = x; MP[n++] = y + S * (l - A) / (D - A); }
      if (n >= 4) { c.moveTo(MP[0], MP[1]); c.lineTo(MP[2], MP[3]); }
      if (n === 8) { c.moveTo(MP[4], MP[5]); c.lineTo(MP[6], MP[7]); }
    }
  }
  function thermal(a) {
    var S = 11, cols = 0, rows = 0, F = new Float32Array(0), px = -1, py = -1, heat = [], now = 0;
    return {
      resize: function () { cols = Math.max(2, Math.ceil(a.w / S) + 1); rows = Math.max(2, Math.ceil(a.h / S) + 1); F = new Float32Array(cols * rows); },
      down: function () { if (a.mx >= 0) { heat.push({ x: a.mx, y: a.my, t0: now }); if (heat.length > 6) heat.shift(); } },
      frame: function (t) {
        var c = a.ctx, on = a.mx >= 0; now = t; clear(a);
        var tx = on ? a.mx : a.w * (.5 + .3 * Math.sin(t * .23)), ty = on ? a.my : a.h * (.5 + .3 * Math.cos(t * .17));
        if (px < 0) { px = tx; py = ty; } px += (tx - px) * .08; py += (ty - py) * .08;
        heat = heat.filter(function (h) { return t - h.t0 < 6; });
        for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
          var x = i * S, y = j * S, v = .62 * noise(x * .006 + t * .07, y * .006 - t * .05) + .38 * noise(x * .014 - t * .04, y * .014 + 3.1);
          v += .42 * Math.exp(-((x - px) * (x - px) + (y - py) * (y - py)) / 4200);
          for (var h = 0; h < heat.length; h++) { var age = t - heat[h].t0, dx = x - heat[h].x, dy = y - heat[h].y; v += .5 * (1 - age / 6) * Math.exp(-(dx * dx + dy * dy) / (1500 + age * 2500)); }
          F[j * cols + i] = v;
        }
        for (var L = 0; L < 11; L++) {
          var lv = .18 + L * .075;
          c.strokeStyle = lv > .78 ? RED : "rgba(233,232,228," + (.18 + L * .07).toFixed(2) + ")"; c.lineWidth = L % 3 === 0 ? 1.4 : .8;
          c.beginPath(); march(c, F, cols, rows, S, lv); c.stroke();
        }
        if (on) {
          var gi = Math.min(cols - 1, Math.round(a.mx / S)), gj = Math.min(rows - 1, Math.round(a.my / S));
          c.fillStyle = INK; c.font = MONO; c.textBaseline = "middle"; c.fillRect(a.mx - 2, a.my - 2, 4, 4);
          c.fillText("t " + F[gj * cols + gi].toFixed(2), a.mx + 9, a.my - 9);
        }
      }
    };
  }

  /* C12 — Ridgelines: stacked noise profiles, Joy Division style; the pointer raises a peak where it rests */
  function ridge(a) {
    var px = 0, py = 0, amp = 0, Y = [];
    return {
      frame: function (t) {
        var c = a.ctx, on = a.mx >= 0; clear(a);
        var L = 34, x0 = a.w * .14, x1 = a.w * .86, y0 = a.h * .2, y1 = a.h * .86, gap = (y1 - y0) / (L - 1), mid = a.w / 2, hw = a.w * .16;
        amp += ((on ? (a.down ? 1.8 : 1) : 0) - amp) * .08; if (on) { px = a.mx; py = a.my; }
        var near = on ? Math.round((a.my - y0) / gap) : -1, M = Math.max(2, Math.floor((x1 - x0) / 4));
        c.lineWidth = 1.3; c.lineJoin = "round";
        for (var i = 0; i < L; i++) {
          var yb = y0 + i * gap;
          for (var m = 0; m <= M; m++) {
            var x = x0 + (x1 - x0) * m / M, e = Math.exp(-Math.pow((x - mid) / hw, 2)), n = noise(x * .035, i * 1.7 + t * .35);
            var hgt = e * (n * n + .25 * noise(x * .09, i * 2.3 - t * .5)) * gap * 7;
            if (amp > .01) { var dy = (py - yb) / (gap * 4); hgt += amp * Math.exp(-dy * dy) * Math.exp(-Math.pow((x - px) / 26, 2)) * gap * 5; }
            Y[m] = yb - hgt;
          }
          c.fillStyle = "#000"; c.beginPath(); c.moveTo(x0, yb);
          for (m = 0; m <= M; m++) c.lineTo(x0 + (x1 - x0) * m / M, Y[m]);
          c.lineTo(x1, yb + 1); c.lineTo(x0, yb + 1); c.closePath(); c.fill();
          c.strokeStyle = i === near ? RED : INK; c.beginPath();
          for (m = 0; m <= M; m++) { var xx = x0 + (x1 - x0) * m / M; if (m) c.lineTo(xx, Y[m]); else c.moveTo(xx, Y[m]); }
          c.stroke();
        }
      }
    };
  }

  LAB.add({ id: "c-halftone", name: "Halftone", hint: "Move to focus, click to pulse", make: halftone });
  LAB.add({ id: "c-moire", name: "Moiré", hint: "Move to shift the screens", make: moire });
  LAB.add({ id: "c-scope", name: "Scope", hint: "Move to detune, click to switch", make: scope });
  LAB.add({ id: "c-dissolve", name: "Dissolve", hint: "Hover to preview, click to wipe", make: dissolve });
  LAB.add({ id: "c-blocks", name: "Blocks", hint: "Move to lift, press to push", make: iso });
  LAB.add({ id: "c-truchet", name: "Truchet", hint: "Move to flip, click for a patch", make: truchet });
  LAB.add({ id: "c-ripple", name: "Ripple", hint: "Click or drag to drop rings", make: ripple });
  LAB.add({ id: "c-opart", name: "Op Art", hint: "Move the lens, press to pinch", make: opart });
  LAB.add({ id: "c-torus", name: "Torus", hint: "Move to steer, drag to spin", make: wire });
  LAB.add({ id: "c-warp", name: "Warp", hint: "Move to steer, hold to jump", make: warp });
  LAB.add({ id: "c-thermal", name: "Thermal", hint: "Move to warm, click to leave heat", make: thermal });
  LAB.add({ id: "c-ridge", name: "Ridgelines", hint: "Move to raise a peak", make: ridge });
})();
