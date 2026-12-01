/* v5 Lab — set B: particles, physics & systems */
(function () {
  "use strict";
  var INK = "#e9e8e4", RED = "#e1251b";
  function bg(a, al) { a.ctx.fillStyle = al == null ? "#000" : "rgba(0,0,0," + al + ")"; a.ctx.fillRect(0, 0, a.w, a.h); }

  /* B01 — Burst: fireworks with gravity and a floor; click to detonate, drag to spray */
  function burst(a) {
    var P = [], last = -9;
    function boom(x, y, n) {
      for (var i = 0; i < n && P.length < 2500; i++) {
        var an = Math.random() * 6.283, sp = Math.sqrt(Math.random()) * 7;
        P.push({ x: x, y: y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 1.5, life: 1, r: Math.random() < .12 });
      }
    }
    return {
      down: function () { boom(a.mx, a.my, 280); },
      move: function () { if (a.down && a.mx >= 0) boom(a.mx, a.my, 14); },
      frame: function (t) {
        var c = a.ctx; bg(a, .22);
        if (a.mx < 0 && t - last > 1.5) { last = t; boom(a.w * (.25 + Math.random() * .5), a.h * (.2 + Math.random() * .4), 170); }
        for (var i = P.length - 1; i >= 0; i--) {
          var p = P[i];
          p.vy += .12; p.vx *= .985; p.vy *= .985; p.x += p.vx; p.y += p.vy; p.life -= .008;
          if (p.y > a.h - 2) { p.y = a.h - 2; p.vy *= -.4; p.vx *= .8; }
          if (p.life <= 0 || p.x < -10 || p.x > a.w + 10) { P[i] = P[P.length - 1]; P.pop(); continue; }
          c.globalAlpha = p.life; c.fillStyle = p.r ? RED : INK;
          c.fillRect(p.x, p.y, 1.6, 1.6);
        }
        c.globalAlpha = 1;
      }
    };
  }

  /* B02 — Flow Field: 1600 trails riding a slow trigonometric field; the pointer is a vortex */
  function flow(a) {
    var P = [], N = 1600, spin = 1;
    function seed(p) { p.x = Math.random() * a.w; p.y = Math.random() * a.h; p.age = (Math.random() * 240) | 0; return p; }
    function init() { P = []; for (var i = 0; i < N; i++) P.push(seed({ red: Math.random() < .03 })); }
    return {
      resize: function () { if (a.w && a.h) { init(); bg(a); } },
      down: function () { spin = -spin; },
      frame: function (t) {
        if (!P.length) { if (!a.w) return; init(); }
        var c = a.ctx, s = .0065; bg(a, .06); c.fillStyle = "rgba(233,232,228,.6)";
        for (var i = 0; i < N; i++) {
          var p = P[i];
          var an = Math.sin(p.x * s + t * .15) * 2 + Math.cos(p.y * s * 1.3 - t * .1) * 2 + Math.sin((p.x + p.y) * s * .5 + t * .05);
          var vx = Math.cos(an), vy = Math.sin(an);
          if (a.mx >= 0) {
            var dx = p.x - a.mx, dy = p.y - a.my, d2 = dx * dx + dy * dy + 1;
            if (d2 < 14000) { var f = (14000 - d2) / 14000 * 2.4 * spin / Math.sqrt(d2); vx -= dy * f; vy += dx * f; }
          }
          p.x += vx * 1.3; p.y += vy * 1.3;
          if (++p.age > 260 || p.x < 0 || p.x > a.w || p.y < 0 || p.y > a.h) { seed(p); p.age = 0; }
          if (p.red) { c.fillStyle = RED; c.fillRect(p.x, p.y, 1.6, 1.6); c.fillStyle = "rgba(233,232,228,.6)"; }
          else c.fillRect(p.x, p.y, 1, 1);
        }
      }
    };
  }

  /* B03 — Boids: separation, alignment, cohesion; the pointer is a predator, hold to lure */
  function boids(a) {
    var B = [], N = 150;
    function init() {
      B = [];
      for (var i = 0; i < N; i++) { var an = Math.random() * 6.283; B.push({ x: Math.random() * a.w, y: Math.random() * a.h, vx: Math.cos(an) * 2, vy: Math.sin(an) * 2, s: 0 }); }
    }
    return {
      resize: function () { if (!B.length && a.w && a.h) init(); },
      frame: function () {
        if (!B.length) { if (!a.w) return; init(); }
        var c = a.ctx, i, p; bg(a, .35);
        for (i = 0; i < N; i++) {
          p = B[i]; var cx = 0, cy = 0, ax = 0, ay = 0, sx = 0, sy = 0, n = 0;
          for (var j = 0; j < N; j++) {
            if (i === j) continue;
            var q = B[j], dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy;
            if (d2 < 2500) { cx += dx; cy += dy; ax += q.vx; ay += q.vy; n++; if (d2 < 260) { sx -= dx; sy -= dy; } }
          }
          if (n) { p.vx += cx / n * .004 + (ax / n - p.vx) * .05; p.vy += cy / n * .004 + (ay / n - p.vy) * .05; }
          p.vx += sx * .03; p.vy += sy * .03; p.s *= .94;
          if (a.mx >= 0) {
            var ex = p.x - a.mx, ey = p.y - a.my, e2 = ex * ex + ey * ey;
            if (e2 < 9000) { var k = (1 - e2 / 9000) * (a.down ? -.35 : .6) / Math.sqrt(e2 + 1); p.vx += ex * k; p.vy += ey * k; if (!a.down) p.s = 1; }
          }
          if (p.x < 30) p.vx += .15; if (p.x > a.w - 30) p.vx -= .15; if (p.y < 30) p.vy += .15; if (p.y > a.h - 30) p.vy -= .15;
          var sp = Math.hypot(p.vx, p.vy) || 1, lim = sp > 3.4 ? 3.4 / sp : sp < 1.4 ? 1.4 / sp : 1;
          p.vx *= lim; p.vy *= lim; p.x += p.vx; p.y += p.vy;
        }
        c.lineWidth = 1.3; c.lineCap = "round";
        for (var pass = 0; pass < 2; pass++) {
          c.strokeStyle = pass ? RED : INK; c.beginPath();
          for (i = 0; i < N; i++) { p = B[i]; if ((p.s > .3) !== !!pass) continue; c.moveTo(p.x - p.vx * 2.6, p.y - p.vy * 2.6); c.lineTo(p.x, p.y); }
          c.stroke();
        }
      }
    };
  }

  /* B04 — Gravity Wells: inverse-square attractors; click to place up to four, hover pulls */
  function wells(a) {
    var P = [], W = [], N = 1500, G = 700;
    function spawn(p) { p.x = Math.random() * a.w; p.y = Math.random() * a.h; p.vx = Math.random() - .5; p.vy = Math.random() - .5; return p; }
    function init() { P = []; for (var i = 0; i < N; i++) P.push(spawn({})); }
    return {
      resize: function () { if (!P.length && a.w && a.h) init(); },
      down: function () { W.push({ x: a.mx, y: a.my }); if (W.length > 4) W.shift(); },
      frame: function (t) {
        if (!P.length) { if (!a.w) return; init(); }
        var c = a.ctx, i, k, cur = ""; bg(a, .16);
        var L = W.length ? W.slice() : [
          { x: a.w / 2 + Math.cos(t * .4) * a.w * .2, y: a.h / 2 + Math.sin(t * .4) * a.h * .15 },
          { x: a.w / 2 - Math.cos(t * .4) * a.w * .2, y: a.h / 2 - Math.sin(t * .4) * a.h * .15 }];
        if (a.mx >= 0 && !a.down) L.push({ x: a.mx, y: a.my });
        for (i = 0; i < N; i++) {
          var p = P[i];
          for (k = 0; k < L.length; k++) {
            var dx = L[k].x - p.x, dy = L[k].y - p.y, d2 = dx * dx + dy * dy + 300, inv = G / (d2 * Math.sqrt(d2));
            p.vx += dx * inv; p.vy += dy * inv;
          }
          p.vx *= .998; p.vy *= .998;
          var sp = Math.hypot(p.vx, p.vy); if (sp > 9) { p.vx *= 9 / sp; p.vy *= 9 / sp; }
          p.x += p.vx; p.y += p.vy;
          if (p.x < -a.w || p.x > a.w * 2 || p.y < -a.h || p.y > a.h * 2 || Math.random() < .0015) spawn(p);
          var col = sp > 3.6 ? RED : INK; if (col !== cur) { c.fillStyle = cur = col; }
          c.fillRect(p.x, p.y, 1.3, 1.3);
        }
        c.strokeStyle = RED; c.lineWidth = 1;
        for (k = 0; k < L.length; k++) { c.beginPath(); c.arc(L[k].x, L[k].y, 4, 0, 6.283); c.stroke(); }
      }
    };
  }

  /* B05 — Cloth: a Verlet mesh on pins; grab and drag to stretch, pull hard to tear */
  function cloth(a) {
    var P = [], C = [], grab = null, touched = -9, now = 0, cols = 19, rows = 17;
    function build() {
      P = []; C = []; if (!a.w || !a.h) return;
      var sp = Math.min(a.w * .8 / (cols - 1), a.h * .6 / (rows - 1)), ox = (a.w - sp * (cols - 1)) / 2, oy = a.h * .08;
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
        var X = ox + x * sp, Y = oy + y * sp, p = { x: X, y: Y, px: X, py: Y, pin: y === 0 && x % 3 === 0 };
        P.push(p);
        if (x) C.push({ a: P[P.length - 2], b: p, r: sp, on: 1 });
        if (y) C.push({ a: P[P.length - 1 - cols], b: p, r: sp, on: 1 });
      }
    }
    function len(s) { var ex = s.b.x - s.a.x, ey = s.b.y - s.a.y; return Math.sqrt(ex * ex + ey * ey); }
    return {
      resize: build,
      down: function () { touched = now; var best = 900; P.forEach(function (p) { var dx = p.x - a.mx, dy = p.y - a.my, d = dx * dx + dy * dy; if (d < best) { best = d; grab = p; } }); },
      up: function () { grab = null; },
      move: function () { touched = now; },
      frame: function (t) {
        now = t; if (!P.length) { build(); if (!P.length) return; }
        var c = a.ctx, wind = Math.sin(t * .8) * .06 + Math.sin(t * 2.3) * .03, broken = 0, i, p, s; bg(a);
        for (i = 0; i < P.length; i++) {
          p = P[i]; if (p.pin || p === grab) continue;
          var vx = (p.x - p.px) * .99, vy = (p.y - p.py) * .99; p.px = p.x; p.py = p.y;
          p.x += vx + wind * (1 + p.y / a.h); p.y += vy + .22;
          if (a.mx >= 0 && !grab) { var dx = p.x - a.mx, dy = p.y - a.my, d2 = dx * dx + dy * dy; if (d2 < 1600) { var f = 1.2 / Math.sqrt(d2 + 1); p.x += dx * f; p.y += dy * f; } }
          if (p.y > a.h - 2) p.y = a.h - 2;
        }
        if (grab && a.mx >= 0) { grab.x = grab.px = a.mx; grab.y = grab.py = a.my; }
        for (var k = 0; k < 3; k++) for (i = 0; i < C.length; i++) {
          s = C[i]; if (!s.on) continue;
          var ex = s.b.x - s.a.x, ey = s.b.y - s.a.y, d = Math.sqrt(ex * ex + ey * ey) || .001;
          if (d > s.r * 3) { s.on = 0; continue; }
          var ma = (s.a.pin || s.a === grab) ? 0 : 1, mb = (s.b.pin || s.b === grab) ? 0 : 1, m = ma + mb; if (!m) continue;
          var g = (d - s.r) / d / m; s.a.x += ex * g * ma; s.a.y += ey * g * ma; s.b.x -= ex * g * mb; s.b.y -= ey * g * mb;
        }
        c.lineWidth = 1;
        for (var pass = 0; pass < 2; pass++) {
          c.strokeStyle = pass ? RED : "rgba(233,232,228,.6)"; c.beginPath();
          for (i = 0; i < C.length; i++) {
            s = C[i]; if (!s.on) { if (!pass) broken++; continue; }
            if ((len(s) > s.r * 1.5) !== !!pass) continue;
            c.moveTo(s.a.x, s.a.y); c.lineTo(s.b.x, s.b.y);
          }
          c.stroke();
        }
        c.fillStyle = INK; for (i = 0; i < cols; i += 3) c.fillRect(P[i].x - 2, P[i].y - 2, 4, 4);
        if (broken > C.length * .25 && t - touched > 3) build();
      }
    };
  }

  /* B06 — Spring Grid: a lattice of damped springs that bulges away from the pointer; click sends a ripple */
  function springs(a) {
    var D = [], R = [], S = 18, now = 0;
    return {
      resize: function () {
        D = []; if (!a.w || !a.h) return;
        var ox = (a.w % S) / 2 + S / 2, oy = (a.h % S) / 2 + S / 2;
        for (var y = oy; y < a.h; y += S) for (var x = ox; x < a.w; x += S) D.push({ hx: x, hy: y, x: x, y: y, vx: 0, vy: 0 });
      },
      down: function () { R.push({ x: a.mx, y: a.my, t0: now }); if (R.length > 4) R.shift(); },
      frame: function (t) {
        now = t; var c = a.ctx, px, py, str; bg(a);
        if (a.mx >= 0) { px = a.mx; py = a.my; str = 1; } else { px = a.w * (.5 + .32 * Math.sin(t * .6)); py = a.h * (.5 + .3 * Math.sin(t * .83)); str = .55; }
        R = R.filter(function (r) { return t - r.t0 < 1.4; });
        for (var i = 0; i < D.length; i++) {
          var d = D[i], ax = (d.hx - d.x) * .08, ay = (d.hy - d.y) * .08;
          var dx = d.x - px, dy = d.y - py, q = dx * dx + dy * dy;
          if (q < 9000) { var m = (1 - q / 9000) * str * 2.2 / Math.sqrt(q + 1); ax += dx * m; ay += dy * m; }
          for (var k = 0; k < R.length; k++) {
            var r = R[k], age = t - r.t0, rx = d.hx - r.x, ry = d.hy - r.y, dist = Math.sqrt(rx * rx + ry * ry) + .01;
            var band = 1 - Math.abs(dist - age * 260) / 26;
            if (band > 0) { var f = band * 3 * (1 - age / 1.4) / dist; ax += rx * f; ay += ry * f; }
          }
          d.vx = (d.vx + ax) * .82; d.vy = (d.vy + ay) * .82; d.x += d.vx; d.y += d.vy;
          var off = Math.hypot(d.x - d.hx, d.y - d.hy), sz = Math.min(5, 1.5 + off * .14);
          c.fillStyle = off > 10 ? RED : off > 3 ? INK : "#5d5c59";
          c.fillRect(d.x - sz / 2, d.y - sz / 2, sz, sz);
        }
      }
    };
  }

  /* B07 — Life: Conway's Game of Life on a torus; newborn cells flash red, the dead leave ghosts */
  function life(a) {
    var S = 6, W = 0, H = 0, G, O, F, lt = 0, quiet = 0, lastPop = 0;
    function put(cx, cy, r, p) {
      for (var y = -r; y <= r; y++) for (var x = -r; x <= r; x++)
        if (Math.random() < p) G[((cy + y) % H + H) % H * W + ((cx + x) % W + W) % W] = 1;
    }
    function step() {
      var pop = 0, T = O;
      for (var y = 0; y < H; y++) {
        var ym = ((y - 1 + H) % H) * W, y0 = y * W, yp = ((y + 1) % H) * W;
        for (var x = 0; x < W; x++) {
          var xm = (x - 1 + W) % W, xp = (x + 1) % W;
          var n = G[ym + xm] + G[ym + x] + G[ym + xp] + G[y0 + xm] + G[y0 + xp] + G[yp + xm] + G[yp + x] + G[yp + xp];
          var s = G[y0 + x], v = (n === 3 || (s && n === 2)) ? 1 : 0;
          T[y0 + x] = v; pop += v; if (s && !v) F[y0 + x] = 1;
        }
      }
      O = G; G = T;
      quiet = Math.abs(pop - lastPop) < 3 ? quiet + 1 : 0; lastPop = pop;
      if (pop < W * H * .03 || quiet > 60) { put((Math.random() * W) | 0, (Math.random() * H) | 0, 6, .5); quiet = 0; }
    }
    function paint() { if (a.down && a.mx >= 0 && G) put((a.mx / S) | 0, (a.my / S) | 0, 1, .85); }
    return {
      resize: function () {
        W = Math.max(1, Math.floor(a.w / S)); H = Math.max(1, Math.floor(a.h / S));
        G = new Uint8Array(W * H); O = new Uint8Array(W * H); F = new Float32Array(W * H);
        for (var i = 0; i < W * H; i++) G[i] = Math.random() < .22 ? 1 : 0;
      },
      down: paint, move: paint,
      frame: function (t) {
        var c = a.ctx; bg(a); if (!G) return;
        if (t - lt > 1 / 12) { lt = t; step(); }
        for (var i = 0; i < W * H; i++) {
          var x = (i % W) * S, y = ((i / W) | 0) * S;
          if (G[i]) { c.fillStyle = O[i] ? INK : RED; c.fillRect(x, y, S - 1, S - 1); }
          else if (F[i] > .03) { F[i] *= .9; c.globalAlpha = F[i] * .45; c.fillStyle = INK; c.fillRect(x, y, S - 1, S - 1); c.globalAlpha = 1; }
          else F[i] = 0;
        }
        if (a.mx >= 0) { c.strokeStyle = RED; c.strokeRect(((a.mx / S) | 0) * S - S + .5, ((a.my / S) | 0) * S - S + .5, S * 3, S * 3); }
      }
    };
  }

  /* B08 — Sand: a falling-sand automaton; a spout lays strata, drag to pour red, it drains when full */
  function sand(a) {
    var S = 4, W = 0, H = 0, G, drain = false, fc = 0, COL = [null, INK, RED, "#6d6c69"];
    function pour(px, py, v, r, n) {
      var cx = Math.floor(px / S), cy = Math.floor(py / S);
      for (var k = 0; k < n; k++) {
        var x = cx + Math.round((Math.random() - .5) * 2 * r), y = cy + Math.round((Math.random() - .5) * r);
        if (x >= 0 && x < W && y >= 0 && y < H && !G[y * W + x]) G[y * W + x] = v;
      }
    }
    return {
      resize: function () { W = Math.max(1, Math.floor(a.w / S)); H = Math.max(2, Math.floor(a.h / S)); G = new Uint8Array(W * H); },
      frame: function (t) {
        var c = a.ctx, x, y, i, cnt = 0; bg(a); if (!G) return; fc++;
        if (!drain) pour(a.w * (.5 + .38 * Math.sin(t * .45)), S * 2, Math.floor(t / 4) % 2 ? 1 : 3, 1, 3);
        if (a.down && a.mx >= 0) pour(a.mx, a.my, 2, 3, 7);
        if (drain) G.fill(0, (H - 1) * W);
        for (y = H - 2; y >= 0; y--) {
          var dir = (y + fc) & 1;
          for (var k = 0; k < W; k++) {
            x = dir ? k : W - 1 - k; i = y * W + x; var v = G[i]; if (!v) continue; cnt++;
            var b = i + W; if (!G[b]) { G[b] = v; G[i] = 0; continue; }
            var s = Math.random() < .5 ? 1 : -1;
            if (x + s >= 0 && x + s < W && !G[b + s]) { G[b + s] = v; G[i] = 0; }
            else if (x - s >= 0 && x - s < W && !G[b - s]) { G[b - s] = v; G[i] = 0; }
          }
        }
        var row = Math.floor(H * .22) * W, full = 0; for (x = 0; x < W; x++) if (G[row + x]) full++;
        if (!drain && full > W * .4) drain = true; else if (drain && cnt < W * 2) drain = false;
        var cur = 0;
        for (i = 0; i < W * H; i++) { if (!G[i]) continue; if (G[i] !== cur) c.fillStyle = COL[cur = G[i]]; c.fillRect((i % W) * S, ((i / W) | 0) * S, S - .6, S - .6); }
        if (a.mx >= 0 && !a.down) { c.strokeStyle = RED; c.strokeRect(a.mx - 6, a.my - 6, 12, 12); }
      }
    };
  }

  /* B09 — Metaballs: an implicit field contoured by marching squares, like a topographic map */
  function metaballs(a) {
    var S = 9, cols = 0, rows = 0, F = null, extra = [], TH = [.5, .75, 1.05, 1.5, 2.3], CX = [0, 1, 1, 0], CY = [0, 0, 1, 1];
    function iso(th) {
      var c = a.ctx, v = [0, 0, 0, 0], px = [0, 0, 0, 0], py = [0, 0, 0, 0];
      c.beginPath();
      for (var y = 0; y < rows - 1; y++) for (var x = 0; x < cols - 1; x++) {
        var i = y * cols + x, n = 0;
        v[0] = F[i] - th; v[1] = F[i + 1] - th; v[2] = F[i + cols + 1] - th; v[3] = F[i + cols] - th;
        for (var e = 0; e < 4; e++) {
          var e2 = (e + 1) & 3, va = v[e], vb = v[e2];
          if ((va > 0) === (vb > 0)) continue;
          var k = va / (va - vb); px[n] = (x + CX[e] + (CX[e2] - CX[e]) * k) * S; py[n] = (y + CY[e] + (CY[e2] - CY[e]) * k) * S; n++;
        }
        if (n >= 2) { c.moveTo(px[0], py[0]); c.lineTo(px[1], py[1]); }
        if (n === 4) { c.moveTo(px[2], py[2]); c.lineTo(px[3], py[3]); }
      }
      c.stroke();
    }
    return {
      resize: function () { cols = Math.ceil(a.w / S) + 1; rows = Math.ceil(a.h / S) + 1; F = new Float32Array(cols * rows); },
      down: function () { extra.push({ x: a.mx, y: a.my, r: a.w * .08 }); if (extra.length > 4) extra.shift(); },
      frame: function (t) {
        var c = a.ctx, k; bg(a); if (!F || cols < 2 || rows < 2) return;
        var B = extra.slice();
        for (k = 0; k < 5; k++) B.push({ x: a.w * (.5 + .32 * Math.sin(t * (.3 + k * .07) + k * 1.7)), y: a.h * (.5 + .34 * Math.cos(t * (.23 + k * .05) + k)), r: a.w * (.065 + .025 * (k % 3)) });
        if (a.mx >= 0) B.push({ x: a.mx, y: a.my, r: a.w * .1 });
        for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
          var f = 0; for (k = 0; k < B.length; k++) { var dx = x * S - B[k].x, dy = y * S - B[k].y; f += B[k].r * B[k].r / (dx * dx + dy * dy + 1); }
          F[y * cols + x] = f;
        }
        c.lineWidth = 1;
        for (k = 0; k < TH.length; k++) { c.strokeStyle = k === TH.length - 1 ? RED : "rgba(233,232,228," + (.22 + k * .2) + ")"; iso(TH[k]); }
      }
    };
  }

  /* B10 — Attractor: a Clifford map accumulating 2500 points a frame; pointer bends it, click to jump */
  function attractor(a) {
    var PR = [[-1.4, 1.6, 1, .7], [1.7, 1.7, .06, 1.2], [1.5, -1.8, 1.6, .9], [-1.7, 1.3, -.1, -1.21], [-1.8, -2, -.5, -.9]];
    var pi = 0, x = .1, y = .1, A = PR[0][0], B = PR[0][1], C = PR[0][2], D = PR[0][3];
    return {
      down: function () { pi = (pi + 1) % PR.length; },
      frame: function (t) {
        var c = a.ctx, p = PR[pi], tA = p[0] + Math.sin(t * .13) * .06, tB = p[1] + Math.cos(t * .11) * .06;
        if (a.mx >= 0) { tA += (a.mx / a.w - .5) * .5; tB += (a.my / a.h - .5) * .5; }
        A += (tA - A) * .05; B += (tB - B) * .05; C += (p[2] - C) * .05; D += (p[3] - D) * .05;
        bg(a, .1);
        var rx = 1 + Math.abs(C), ry = 1 + Math.abs(D), s = Math.min(a.w / (2 * rx), a.h / (2 * ry)) * .9, cx = a.w / 2, cy = a.h / 2;
        c.fillStyle = "rgba(233,232,228,.22)";
        for (var i = 0; i < 2500; i++) {
          var nx = Math.sin(A * y) + C * Math.cos(A * x), ny = Math.sin(B * x) + D * Math.cos(B * y);
          x = nx; y = ny;
          if (ny > ry * .72) { c.fillStyle = RED; c.fillRect(cx + x * s, cy + y * s, 1, 1); c.fillStyle = "rgba(233,232,228,.22)"; }
          else c.fillRect(cx + x * s, cy + y * s, 1, 1);
        }
      }
    };
  }

  /* B11 — Pendulum Wave: 18 pendulums with tuned lengths drift in and out of phase; pointer x sets time */
  function pendulum(a) {
    var N = 18, T = 40, K = 24, AMP = .55, tt = 0, lt = -1;
    return {
      down: function () { tt = 0; },
      frame: function (t) {
        var c = a.ctx, dt = lt < 0 ? 0 : Math.min(.05, t - lt); lt = t;
        tt += dt * (a.mx >= 0 ? a.mx / a.w * 4 - 1 : 1);
        bg(a);
        var px = a.w / 2, py = a.h * .06, Lmax = Math.min(a.h * .86, a.w * .45 / Math.sin(AMP)), bx = [], by = [], k;
        c.lineWidth = 1;
        for (k = 0; k < N; k++) {
          var f = (K + k) / T, L = Lmax * Math.pow(K / (K + k), 2), th = AMP * Math.cos(6.283 * f * tt);
          bx[k] = px + Math.sin(th) * L; by[k] = py + Math.cos(th) * L;
          c.strokeStyle = "rgba(233,232,228,.07)"; c.beginPath(); c.arc(px, py, L, Math.PI / 2 - AMP, Math.PI / 2 + AMP); c.stroke();
          c.strokeStyle = "rgba(233,232,228,.18)"; c.beginPath(); c.moveTo(px, py); c.lineTo(bx[k], by[k]); c.stroke();
        }
        c.strokeStyle = RED; c.beginPath();
        for (k = 0; k < N; k++) { if (k) c.lineTo(bx[k], by[k]); else c.moveTo(bx[k], by[k]); }
        c.stroke();
        c.fillStyle = INK;
        for (k = 0; k < N; k++) { c.beginPath(); c.arc(bx[k], by[k], 4.5, 0, 6.283); c.fill(); }
        c.fillRect(px - 3, py - 3, 6, 6);
      }
    };
  }

  /* B12 — Voronoi: nearest-site cells on a coarse grid; the pointer is a site, click to plant more */
  function voronoi(a) {
    var S = 6, sites = [], greys = [];
    for (var g = 0; g < 8; g++) { var v = 8 + g * 4; greys.push("rgb(" + v + "," + v + "," + (v - 1) + ")"); }
    function add(x, y, sp) { sites.push({ x: x, y: y, vx: (Math.random() - .5) * sp, vy: (Math.random() - .5) * sp, g: (Math.random() * greys.length) | 0 }); }
    return {
      resize: function () { if (sites.length || !a.w || !a.h) return; for (var i = 0; i < 14; i++) add(Math.random() * a.w, Math.random() * a.h, .8); },
      down: function () { add(a.mx, a.my, .3); if (sites.length > 24) sites.shift(); },
      frame: function (t) {
        var c = a.ctx, i, k; bg(a); if (!sites.length) return;
        for (k = 0; k < sites.length; k++) {
          var s = sites[k]; s.x += s.vx + Math.sin(t * .5 + k) * .15; s.y += s.vy + Math.cos(t * .4 + k * 2) * .15;
          if (s.x < 0 || s.x > a.w) s.vx = -s.vx; if (s.y < 0 || s.y > a.h) s.vy = -s.vy;
          s.x = Math.max(0, Math.min(a.w, s.x)); s.y = Math.max(0, Math.min(a.h, s.y));
        }
        var L = sites.slice(), ptr = -1; if (a.mx >= 0) { ptr = L.length; L.push({ x: a.mx, y: a.my }); }
        for (var y = 0; y < a.h; y += S) for (var x = 0; x < a.w; x += S) {
          var cx = x + S / 2, cy = y + S / 2, d1 = 1e9, d2 = 1e9, i1 = 0, i2 = 0;
          for (k = 0; k < L.length; k++) {
            var dx = L[k].x - cx, dy = L[k].y - cy, d = dx * dx + dy * dy;
            if (d < d1) { d2 = d1; i2 = i1; d1 = d; i1 = k; } else if (d < d2) { d2 = d; i2 = k; }
          }
          var edge = Math.sqrt(d2) - Math.sqrt(d1) < S;
          if (edge) c.fillStyle = (i1 === ptr || i2 === ptr) ? RED : INK;
          else c.fillStyle = i1 === ptr ? "#2c0805" : greys[L[i1].g];
          c.fillRect(x, y, S - 1, S - 1);
        }
        c.fillStyle = INK; for (i = 0; i < sites.length; i++) c.fillRect(sites[i].x - 1.5, sites[i].y - 1.5, 3, 3);
      }
    };
  }

  LAB.add({ id: "b-burst", name: "Burst", hint: "Click to detonate, drag to spray", make: burst });
  LAB.add({ id: "b-flow", name: "Flow Field", hint: "Move to stir, click to reverse", make: flow });
  LAB.add({ id: "b-boids", name: "Boids", hint: "Move to scare, hold to lure", make: boids });
  LAB.add({ id: "b-wells", name: "Gravity Wells", hint: "Click to place a well", make: wells });
  LAB.add({ id: "b-cloth", name: "Cloth", hint: "Grab and pull to tear", make: cloth });
  LAB.add({ id: "b-springs", name: "Spring Grid", hint: "Move to bulge, click to ripple", make: springs });
  LAB.add({ id: "b-life", name: "Life", hint: "Drag to draw cells", make: life });
  LAB.add({ id: "b-sand", name: "Sand", hint: "Drag to pour", make: sand });
  LAB.add({ id: "b-metaballs", name: "Metaballs", hint: "Move to merge, click to drop", make: metaballs });
  LAB.add({ id: "b-attractor", name: "Attractor", hint: "Move to bend, click to jump", make: attractor });
  LAB.add({ id: "b-pendulum", name: "Pendulum Wave", hint: "Move sideways to bend time, click to sync", make: pendulum });
  LAB.add({ id: "b-voronoi", name: "Voronoi", hint: "Move to split, click to plant", make: voronoi });
})();
