/* v5 Lab — set A: type & text (twelve typographic, text-driven pieces) */
(function () {
  "use strict";
  var INK = "#e9e8e4", RED = "#e1251b", GREY = "#6b6a67", DIM = "#2a2a29";
  var SANS = "'Archivo', Arial, sans-serif", MONO = "'Geist Mono', ui-monospace, monospace";
  function bg(a) { a.ctx.fillStyle = "#000"; a.ctx.fillRect(0, 0, a.w, a.h); }
  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function clock() { var lt = -1; return function (t) { var d = lt < 0 ? 0 : Math.min(.05, Math.max(0, t - lt)); lt = t; return d; }; }
  /* paint centred lines of type, auto-fitted to w x h; returns the font size */
  function fit(o, w, h, lines, wt, col, lh) {
    o.font = wt + " 100px " + SANS; var mw = 1, i;
    for (i = 0; i < lines.length; i++) mw = Math.max(mw, o.measureText(lines[i]).width);
    var s = Math.min(100 * w * .86 / mw, h * .82 / (lines.length * lh));
    o.font = wt + " " + s + "px " + SANS; o.fillStyle = col; o.textAlign = "center"; o.textBaseline = "middle";
    for (i = 0; i < lines.length; i++) o.fillText(lines[i], w / 2, h / 2 + (i - (lines.length - 1) / 2) * s * lh);
    return s;
  }
  /* rasterise type once into a coarse occupancy grid (on resize only, never per frame) */
  function mask(a, lines, wt, step) {
    var w = Math.round(a.w), h = Math.round(a.h); if (w < 4 || h < 4) return null;
    var o = canvas(w, h).getContext("2d"); fit(o, w, h, lines, wt, "#fff", .86);
    var d = o.getImageData(0, 0, w, h).data, cols = Math.ceil(w / step), rows = Math.ceil(h / step), m = new Uint8Array(cols * rows);
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) m[y * cols + x] = d[(y * step * w + x * step) * 4 + 3] > 128 ? 1 : 0;
    return { m: m, cols: cols, rows: rows, step: step };
  }

  /* 01 — Line Type: the word exists only as horizontal rules; the pointer bends them like a lens */
  function lineType(a) {
    var M = null, Y = null, again = 1;
    function build() { M = mask(a, ["LINE", "TYPE"], 900, 3); Y = M ? new Float32Array(M.cols) : null; }
    return {
      resize: build,
      frame: function (t) {
        var c = a.ctx, r, i; bg(a); if (again && t > 1.2) { again = 0; build(); } if (!M) return;
        var s = M.step, k = a.down ? -.9 : .55, hot = a.mx >= 0 ? a.my : (t * 36) % a.h; c.lineCap = "round";
        for (r = 1; r < M.rows; r += 2) {
          var y0 = r * s, base = r * M.cols, on = 0;
          for (i = 0; i < M.cols; i++) {
            var x = i * s, dy = Math.sin(x * .018 + t * 1.4 + r * .21) * 1.6;
            if (a.mx >= 0) { var ex = x - a.mx, ey = y0 - a.my; dy += (a.my - y0) * k * Math.exp(-(ex * ex + ey * ey) / 4200); }
            Y[i] = y0 + dy;
          }
          c.beginPath(); c.moveTo(0, Y[0]); for (i = 1; i < M.cols; i++) c.lineTo(i * s, Y[i]);
          c.strokeStyle = DIM; c.lineWidth = 1; c.stroke();
          c.beginPath();
          for (i = 0; i < M.cols; i++) { if (M.m[base + i]) { if (on) c.lineTo(i * s, Y[i]); else c.moveTo(i * s, Y[i]); on = 1; } else on = 0; }
          c.strokeStyle = Math.abs(y0 - hot) < 3 ? RED : INK; c.lineWidth = 2.6; c.stroke();
        }
      }
    };
  }

  /* 02 — Blocks: B I Z A Z A as springy physical blocks; grab, drag and throw them */
  function blocks(a) {
    var L = [], R = 0, grab = -1, pmx = -1, pmy = -1, kick = 2;
    function reset() {
      R = Math.min(a.w / 7.2, a.h / 9); L = []; if (!(R > 0)) return;
      for (var i = 0; i < 6; i++) L.push({ ch: "BIZAZA"[i], x: a.w * (.22 + (i % 3) * .28), y: -R * (2 + i * 1.6), vx: 0, vy: 0, r: (i - 2.5) * .3, va: 0 });
    }
    return {
      resize: reset,
      move: function () {
        if (grab < 0 && a.mx >= 0 && pmx >= 0) for (var i = 0; i < L.length; i++) { var p = L[i]; if (Math.abs(p.x - a.mx) < R && Math.abs(p.y - a.my) < R) { p.vx += (a.mx - pmx) * .4; p.vy += (a.my - pmy) * .4; p.va += (a.mx - pmx) * .004; } }
        pmx = a.mx; pmy = a.my;
      },
      down: function () { var best = R * 1.4; grab = -1; for (var i = 0; i < L.length; i++) { var d = Math.hypot(L[i].x - a.mx, L[i].y - a.my); if (d < best) { best = d; grab = i; } } },
      up: function () { grab = -1; },
      frame: function (t) {
        var c = a.ctx, i, j, p, q; bg(a); if (!L.length) return;
        if (a.mx < 0 && t > kick) { kick = t + 2.4; p = L[(hash(t) * 6) | 0]; p.vy -= R * .28; p.vx += (hash(t + 1) - .5) * 8; p.va += (hash(t + 2) - .5) * .3; }
        for (i = 0; i < 6; i++) {
          p = L[i];
          if (i === grab && a.mx >= 0) { p.vx = (a.mx - p.x) * .25; p.vy = (a.my - p.y) * .25; } else p.vy += .45;
          p.x += p.vx; p.y += p.vy; p.vx *= .99;
          if (p.y > a.h - R) { p.y = a.h - R; p.vy *= -.3; p.vx *= .9; p.va += p.vx * .01; }
          if (p.x < R) { p.x = R; p.vx *= -.5; } else if (p.x > a.w - R) { p.x = a.w - R; p.vx *= -.5; }
          var sq = Math.round(p.r / 1.5708) * 1.5708; p.va = (p.va + (sq - p.r) * .03) * .9; p.r += p.va;
        }
        for (var it = 0; it < 3; it++) for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) {
          p = L[i]; q = L[j]; var dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1, o = R * 1.96 - d;
          if (o <= 0) continue;
          var nx = dx / d, ny = dy / d, rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
          p.x -= nx * o / 2; p.y -= ny * o / 2; q.x += nx * o / 2; q.y += ny * o / 2;
          if (rv < 0) { rv *= .65; p.vx += rv * nx; p.vy += rv * ny; q.vx -= rv * nx; q.vy -= rv * ny; }
        }
        c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 " + (R * 1.3) + "px " + SANS;
        for (i = 0; i < 6; i++) {
          p = L[i]; c.save(); c.translate(p.x, p.y); c.rotate(p.r);
          c.fillStyle = i === grab ? RED : INK; c.fillRect(-R * .96, -R * .96, R * 1.92, R * 1.92);
          c.fillStyle = "#000"; c.fillText(p.ch, 0, R * .06); c.restore();
        }
      }
    };
  }

  /* 03 — Glitch: sliced, misregistered type; the pointer tears the rows it crosses, a click bursts */
  function glitch(a) {
    var ink = null, red = null, burst = 0, again = 1, D = 1;
    function layer(col) {
      D = a.dpr || 1; var w = Math.round(a.w * D), h = Math.round(a.h * D); if (w < 4 || h < 4) return null;
      var cv = canvas(w, h); fit(cv.getContext("2d"), w, h, ["BI", "ZA", "ZA"], 900, col, .84); return cv;
    }
    function build() { ink = layer(INK); red = layer(RED); }
    return {
      resize: build,
      down: function () { burst = 1; },
      frame: function (t) {
        var c = a.ctx; bg(a); if (again && t > 1.2) { again = 0; build(); } if (!ink || !red) return;
        burst *= .93; var seed = Math.floor(t * 14), idle = Math.pow(Math.max(0, Math.sin(t * .9) * Math.sin(t * 2.3)), 6), y = 0, k = 0;
        while (y < a.h) {
          var sh = Math.min(a.h - y, 3 + hash(seed + k * 7.3) * 26), e = idle + burst;
          if (a.mx >= 0) e += Math.exp(-Math.pow(y + sh / 2 - a.my, 2) / 900) * .8;
          var off = (hash(seed * 1.7 + k) - .5) * e * 90 * (hash(seed + k * 3.1) > .55 ? 1 : .12);
          c.drawImage(red, 0, y * D, red.width, sh * D, off + e * 7, y, a.w, sh);
          c.drawImage(ink, 0, y * D, ink.width, sh * D, off, y, a.w, sh);
          if (e > .35 && hash(seed + k * 9.9) > .93) { c.fillStyle = RED; c.fillRect(0, y, a.w, 1.5); }
          y += sh; k++;
        }
      }
    };
  }

  /* 04 — Letter Rain: letters fall and settle into sand-piles; the pointer is an umbrella, a click drains */
  function rain(a) {
    var A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", cw = 14, C = 0, R = 0, H = null, G = null, F = [], drain = 0, fr = 0;
    return {
      resize: function () { C = Math.max(1, Math.floor(a.w / cw)); R = Math.max(1, Math.floor(a.h / cw)); H = new Int16Array(C); G = new Uint8Array(C * R); F.length = 0; },
      down: function () { drain = 1; },
      frame: function () {
        var c = a.ctx, i, j, k, x0 = (a.w - C * cw) / 2 + cw / 2; bg(a); if (!H) return; fr++;
        if (F.length < 160 && !drain) for (i = 0; i < 2; i++) if (Math.random() < .5) F.push({ c: (Math.random() * C) | 0, y: -cw, v: 1.2 + Math.random() * 2.4, ch: (Math.random() * A.length) | 0, hit: 0 });
        c.font = "500 12px " + MONO; c.textAlign = "center"; c.textBaseline = "top";
        for (i = F.length - 1; i >= 0; i--) {
          var f = F[i], x = x0 + f.c * cw; f.y += f.v;
          if (a.mx >= 0 && Math.abs(x - a.mx) < 34 && f.y > a.my - 40 && f.y < a.my) { f.c = Math.max(0, Math.min(C - 1, f.c + (x < a.mx ? -1 : 1))); f.hit = 1; }
          if (f.y >= a.h - (H[f.c] + 1) * cw) {
            k = f.c;
            for (j = 0; j < 4; j++) { var l = k > 0 && H[k - 1] < H[k] - 1, r = k < C - 1 && H[k + 1] < H[k] - 1; if (l && r) k += Math.random() < .5 ? -1 : 1; else if (l) k--; else if (r) k++; else break; }
            if (H[k] < R) G[k * R + H[k]++] = f.ch;
            if (H[k] > R * .62) drain = 1;
            F[i] = F[F.length - 1]; F.pop(); continue;
          }
          c.fillStyle = f.hit ? RED : INK; c.fillText(A[f.ch], x0 + f.c * cw, f.y);
        }
        if (drain && fr % 2 === 0) { var any = 0; for (k = 0; k < C; k++) if (H[k]) { G.copyWithin(k * R, k * R + 1, k * R + H[k]); H[k]--; any = 1; } if (!any) drain = 0; }
        for (k = 0; k < C; k++) for (j = 0; j < H[k]; j++) { c.fillStyle = j === H[k] - 1 ? INK : GREY; c.fillText(A[G[k * R + j]], x0 + k * cw, a.h - (j + 1) * cw); }
      }
    };
  }

  /* 05 — Compass: a field of letters that turn (and thicken) to face the pointer; click to flip */
  function compass(a) {
    var tx = -1, ty = -1, flip = 0, W = "BIZAZA";
    return {
      down: function () { flip = 1 - flip; },
      frame: function (t) {
        var c = a.ctx, n = 6, cs = a.w / n; bg(a); if (!(cs > 0)) return;
        var rows = Math.ceil(a.h / cs), oy = (a.h - rows * cs) / 2;
        var gx = a.mx >= 0 ? a.mx : a.w / 2 + Math.cos(t * .55) * a.w * .36, gy = a.mx >= 0 ? a.my : a.h / 2 + Math.sin(t * .8) * a.h * .34;
        if (tx < 0) { tx = gx; ty = gy; } tx += (gx - tx) * .12; ty += (gy - ty) * .12;
        c.textAlign = "center"; c.textBaseline = "middle";
        for (var j = 0; j < rows; j++) for (var i = 0; i < n; i++) {
          var x = (i + .5) * cs, y = oy + (j + .5) * cs, dx = tx - x, dy = ty - y, d = Math.sqrt(dx * dx + dy * dy), s = Math.min(1, d / (a.w * .7));
          c.save(); c.translate(x, y); c.rotate(Math.atan2(dy, dx) + Math.PI / 2 + flip * Math.PI);
          c.font = (Math.round(9 - s * 7) * 100) + " " + (cs * (.95 - s * .4)).toFixed(1) + "px " + SANS;
          c.fillStyle = d < cs * .9 ? RED : "rgba(233,232,228," + (1 - s * .65).toFixed(2) + ")";
          c.fillText(W[(i + j) % 6], 0, 0); c.restore();
        }
      }
    };
  }

  /* 06 — Ash: the word erodes where the pointer passes, embers drift up, then it re-forms; click to blow it away */
  function ash(a) {
    var N = 0, X, Y, HX, HY, VX, VY, T, again = 1, dtf = clock();
    function build() {
      var s = Math.max(3, Math.round(Math.sqrt(a.w * a.h / 4200))), M = mask(a, ["DIS", "SOL", "VE"], 900, s); if (!M) return;
      var pts = [], i; for (i = 0; i < M.m.length; i++) if (M.m[i]) pts.push(i);
      var n = Math.min(1500, pts.length), st = pts.length / Math.max(1, n), old = N, oX = X, oY = Y;
      X = new Float32Array(n); Y = new Float32Array(n); HX = new Float32Array(n); HY = new Float32Array(n); VX = new Float32Array(n); VY = new Float32Array(n); T = new Float32Array(n);
      for (i = 0; i < n; i++) {
        var p = pts[(i * st) | 0]; HX[i] = (p % M.cols) * s; HY[i] = ((p / M.cols) | 0) * s;
        X[i] = i < old ? oX[i] : Math.random() * a.w; Y[i] = i < old ? oY[i] : a.h + Math.random() * 60;
      }
      N = n;
    }
    return {
      resize: build,
      down: function () { for (var i = 0; i < N; i++) { T[i] = .6 + Math.random() * 2.4; VX[i] = (Math.random() - .5) * 6; VY[i] = -Math.random() * 6; } },
      frame: function (t) {
        var c = a.ctx, dt = dtf(t), last = ""; c.fillStyle = "rgba(0,0,0,.42)"; c.fillRect(0, 0, a.w, a.h);
        if (again && t > 1.2) { again = 0; build(); }
        var ex = a.mx, ey = a.my, rr = 1600;
        if (ex < 0) { ex = a.w * (.5 + .45 * Math.sin(t * .37)); ey = a.h * (.5 + .4 * Math.sin(t * .61 + 1)); rr = 420; }
        for (var i = 0; i < N; i++) {
          var dx = X[i] - ex, dy = Y[i] - ey;
          if (T[i] <= 0 && dx * dx + dy * dy < rr) { T[i] = 1.2 + Math.random() * 1.6; VX[i] = dx * .04 + (Math.random() - .5); VY[i] = -1 - Math.random() * 1.5; }
          if (T[i] > 0) { T[i] -= dt; VX[i] = (VX[i] + Math.sin(Y[i] * .025 + t * 1.3) * .06) * .98; VY[i] = (VY[i] - .02) * .98; }
          else { VX[i] = (VX[i] + (HX[i] - X[i]) * .035) * .84; VY[i] = (VY[i] + (HY[i] - Y[i]) * .035) * .84; }
          X[i] += VX[i]; Y[i] += VY[i];
          var col = T[i] > 1.5 ? RED : T[i] > 0 ? GREY : INK; if (col !== last) { c.fillStyle = col; last = col; }
          c.fillRect(X[i], Y[i], 2, 2);
        }
      }
    };
  }

  /* 07 — Decode: project names sit encrypted; rows near the pointer resolve, a click re-encrypts */
  function decode(a) {
    var W = ["POLITIKA360", "LOGIN PAGES", "ALAN BIRTH", "SECOND BRAIN", "CLAUDE PURPLETEAM", "BIZAZA DEVS", "V5 / LAB", "TYPE & TEXT"], G = "#%&/\\<>[]{}=+*^?!01", L = new Float32Array(W.length);
    return {
      down: function () { for (var i = 0; i < L.length; i++) L[i] = 0; },
      frame: function (t) {
        var c = a.ctx, n = W.length, s = Math.min(20, a.w * .9 / 12), cw = s * .6, gap = a.h / (n + 1), x0 = (a.w - 20 * cw) / 2, sweep = ((t * .2) % 1.6 - .3) * a.h;
        bg(a); c.font = "500 " + s + "px " + MONO; c.textBaseline = "middle"; c.textAlign = "left";
        for (var r = 0; r < n; r++) {
          var y = gap * (r + 1), ref = a.mx >= 0 ? a.my : sweep, on = Math.abs(ref - y) < gap * .9 ? 1 : 0, str = W[r];
          L[r] += (on - L[r]) * (on ? .05 : .015);
          c.fillStyle = on ? RED : "#3d3d3b"; c.fillText((r < 9 ? "0" : "") + (r + 1), x0, y);
          var edge = L[r] * (str.length + 2);
          for (var i = 0; i < str.length; i++) {
            var ch = str[i]; if (ch === " ") continue;
            if (i < edge - 2) c.fillStyle = INK;
            else { c.fillStyle = i < edge ? RED : "#4a4a48"; ch = G[(hash(Math.floor(t * (5 + hash(i + r * 9) * 14)) + i * 13 + r * 71) * G.length) | 0]; }
            c.fillText(ch, x0 + (i + 3) * cw, y);
          }
        }
      }
    };
  }

  /* 08 — Weight: a field of letters breathing through Archivo's 100–900 axis; the pointer adds mass, hold to subtract */
  function weight(a) {
    var W = "BIZAZA", px = 0, py = 0, inf = 0, inv = 0;
    return {
      down: function () { inv = 1; }, up: function () { inv = 0; },
      frame: function (t) {
        var c = a.ctx, n = 6, cw = a.w / n, rh = cw * .92; bg(a); if (!(cw > 0)) return;
        var rows = Math.max(1, Math.floor(a.h / rh)), oy = (a.h - rows * rh) / 2 + rh / 2, on = a.mx >= 0 ? 1 : 0;
        inf += (on - inf) * .08; if (on) { px += (a.mx - px) * .2; py += (a.my - py) * .2; }
        c.textAlign = "center"; c.textBaseline = "middle";
        for (var j = 0; j < rows; j++) for (var i = 0; i < n; i++) {
          var x = (i + .5) * cw, y = oy + j * rh, v = .5 + .5 * Math.sin(t * 1.8 - i * .55 - j * .4);
          var dx = x - px, dy = y - py, p = Math.exp(-(dx * dx + dy * dy) / (cw * cw * 3)) * inf;
          v = inv ? v * (1 - p) : v + (1 - v) * p;
          c.font = (100 + Math.round(v * 16) * 50) + " " + (rh * 1.02).toFixed(1) + "px " + SANS;
          c.fillStyle = p > .55 ? RED : "rgba(233,232,228," + (.35 + v * .65).toFixed(2) + ")";
          c.fillText(W[(i + j) % 6], x, y);
        }
      }
    };
  }

  /* 09 — Split-Flap: a departures board cycling project names; hover a cell to flick it, click for the next */
  function flap(a) {
    var CS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-/", NL = CS.length, NC = 8, NR = 6, N = NC * NR, dtf = clock(),
      MSG = ["BIZAZA|DEVS/LAB", "POLITIKA|360", "LOGIN|PAGES", "ALAN|BIRTH", "SECOND|BRAIN", "CLAUDE|PURPLE|TEAM"],
      cur = new Int8Array(N), pv = new Int8Array(N), tg = new Int8Array(N), ph = new Float32Array(N).fill(1), nx = new Float32Array(N), msg = -1, next = 0;
    function show(m, t) {
      msg = m; tg.fill(0); var ls = MSG[m].split("|"), r0 = Math.floor((NR - ls.length) / 2);
      ls.forEach(function (s, j) { var c0 = Math.floor((NC - s.length) / 2); for (var i = 0; i < s.length; i++) tg[(r0 + j) * NC + c0 + i] = Math.max(0, CS.indexOf(s[i])); });
      for (var k = 0; k < N; k++) nx[k] = t + (k % NC) * .04 + ((k / NC) | 0) * .07;
    }
    return {
      down: function () { next = 0; },
      frame: function (t) {
        var c = a.ctx, dt = dtf(t), cw = a.w * .9 / NC, chh = cw * 1.36, ox = (a.w - cw * NC) / 2, oy = (a.h - chh * NR) / 2, hk = -1;
        bg(a); if (t >= next) { show((msg + 1) % MSG.length, t); next = t + 5.5; }
        if (a.mx >= 0) { var hi = Math.floor((a.mx - ox) / cw), hj = Math.floor((a.my - oy) / chh); if (hi >= 0 && hi < NC && hj >= 0 && hj < NR) hk = hj * NC + hi; }
        if (hk >= 0 && cur[hk] === tg[hk] && ph[hk] >= 1) { pv[hk] = cur[hk]; cur[hk] = (tg[hk] + NL - 6) % NL; ph[hk] = 0; nx[hk] = t; }
        c.font = "700 " + (chh * .62).toFixed(1) + "px " + SANS; c.textAlign = "center"; c.textBaseline = "middle";
        for (var k = 0; k < N; k++) {
          if (ph[k] < 1) ph[k] = Math.min(1, ph[k] + dt / .07);
          else if (cur[k] !== tg[k] && t >= nx[k]) { pv[k] = cur[k]; cur[k] = (cur[k] + 1) % NL; ph[k] = 0; }
          var x = ox + (k % NC) * cw, y = oy + ((k / NC) | 0) * chh, ch = CS[ph[k] < .5 ? pv[k] : cur[k]];
          c.fillStyle = "#121212"; c.fillRect(x + 1.5, y + 1.5, cw - 3, chh - 3);
          if (ch !== " ") {
            c.save(); c.translate(x + cw / 2, y + chh / 2); c.scale(1, Math.max(.02, Math.abs(Math.cos(ph[k] * Math.PI))));
            c.fillStyle = cur[k] !== tg[k] || ph[k] < 1 ? "#9a9995" : INK; c.fillText(ch, 0, 0); c.restore();
          }
          c.fillStyle = "#000"; c.fillRect(x + 1.5, y + chh / 2 - .5, cw - 3, 1);
        }
        if (hk >= 0) { c.strokeStyle = RED; c.lineWidth = 1; c.strokeRect(ox + (hk % NC) * cw + 1, oy + ((hk / NC) | 0) * chh + 1, cw - 2, chh - 2); }
        c.font = "400 10px " + MONO; c.textAlign = "left"; c.fillStyle = GREY; c.fillText("0" + (msg + 1) + " / 0" + MSG.length, ox, oy + chh * NR + 16);
        c.fillStyle = RED; c.fillRect(ox + cw * NC - 6, oy + chh * NR + 13, 6, 6);
      }
    };
  }

  /* 10 — Typewriter: a terminal that keeps typing project names; hover to hurry it, click to erase and retype */
  function typer(a) {
    var NAMES = ["Politika360", "Login Pages", "ALAN BIRTH", "Second Brain", "Claude PurpleTeam", "bizaza-devs.github.io"],
      hist = [], cur = "", n = 0, mode = 0, wait = .8, last = -1, dtf = clock();
    function pick() { var k; do { k = (Math.random() * NAMES.length) | 0; } while (k === last); last = k; cur = NAMES[k]; n = 0; mode = 0; }
    pick();
    return {
      down: function () { if (mode !== 2) { mode = 2; wait = 0; } },
      frame: function (t) {
        var c = a.ctx, s = Math.max(11, Math.min(20, a.w / 17)), lh = s * 1.7, x0 = s * 1.2, y0 = a.h * .6;
        wait -= dtf(t) * (a.mx >= 0 ? 2.2 : 1);
        if (wait <= 0) {
          if (mode === 0) { if (n < cur.length) { n++; wait = .045 + Math.random() * .11 + (cur[n - 1] === " " ? .12 : 0); } else { mode = 1; wait = 1.4; } }
          else if (mode === 1) { hist.push(cur); if (hist.length > 14) hist.shift(); pick(); wait = .35; }
          else if (n > 0) { n--; wait = .025; } else { pick(); wait = .3; }
        }
        bg(a); c.font = "400 " + s + "px " + MONO; c.textBaseline = "middle"; c.textAlign = "left";
        var cw = c.measureText("M").width || s * .6;
        for (var i = hist.length - 1, k = 1; i >= 0; i--, k++) {
          var y = y0 - k * lh; if (y < s * 2) break;
          c.fillStyle = "rgba(233,232,228," + Math.max(.08, .55 - k * .07).toFixed(2) + ")"; c.fillText("› " + hist[i], x0, y);
        }
        c.fillStyle = RED; c.fillText("›", x0, y0); c.fillStyle = INK; c.fillText(cur.slice(0, n), x0 + cw * 2, y0);
        if (mode !== 1 || (t * 2.2) % 1 < .55) { c.fillStyle = mode === 2 ? RED : INK; c.fillRect(x0 + cw * (2 + n), y0 - s * .62, cw, s * 1.24); }
        c.font = "400 10px " + MONO; c.fillStyle = GREY; c.fillText("TTY/A10  " + (mode === 2 ? "ERASE" : mode ? "IDLE" : "TYPING"), x0, a.h - s);
      }
    };
  }

  /* 11 — Vortex: a logarithmic spiral of text flowing endlessly outward; it follows the pointer, a click reverses it */
  function vortex(a) {
    var S = "BIZAZA · SECOND BRAIN · POLITIKA360 · ALAN BIRTH · LOGIN PAGES · CLAUDE PURPLETEAM · ",
      PER = 44, K = Math.log(1.4) / (Math.PI * 2), dth = Math.PI * 2 / PER, cx = -1, cy = -1, dir = 1, ph = 0, dtf = clock();
    return {
      down: function () { dir = -dir; },
      frame: function (t) {
        var c = a.ctx, D = a.dpr || 1, rmax = Math.hypot(a.w, a.h) * .62, lastFs = -1, lastCol = "";
        ph += dtf(t) * dir * 2.4; bg(a);
        var gx = a.mx >= 0 ? a.mx : a.w / 2, gy = a.mx >= 0 ? a.my : a.h / 2; if (cx < 0) { cx = gx; cy = gy; }
        cx += (gx - cx) * .08; cy += (gy - cy) * .08;
        var base = Math.floor(ph), fr = ph - base, rot = t * .15;
        c.save(); c.textAlign = "center"; c.textBaseline = "middle";
        for (var i = 0; i < 900; i++) {
          var th = (i + fr) * dth, r = 3 * Math.exp(K * th); if (r > rmax) break; if (r < 5) continue;
          var ch = S[((i - base) % S.length + S.length) % S.length]; if (ch === " ") continue;
          var ang = th + rot, x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r, co = Math.cos(ang + Math.PI / 2) * D, si = Math.sin(ang + Math.PI / 2) * D;
          var fs = Math.max(4, Math.round(r * .22)); if (fs !== lastFs) { c.font = "700 " + fs + "px " + SANS; lastFs = fs; }
          var col = ch === "·" ? RED : INK; if (col !== lastCol) { c.fillStyle = col; lastCol = col; }
          c.globalAlpha = Math.min(1, r / 60); c.setTransform(co, si, -si, co, x * D, y * D); c.fillText(ch, 0, 0);
        }
        c.restore();
      }
    };
  }

  /* 12 — Morse: words keyed out as light on a moving tape; hold the pointer to key your own */
  function morse(a) {
    var T = {}, WORDS = ["BIZAZA", "LAB", "TYPE", "SIGNAL"], U = .11, PPS = 90, q = [], wi = -1, li = 0, on = 0, until = 0, clk = 0, prev = 0, segs = [], dtf = clock();
    "A.- B-... C-.-. D-.. E. F..-. G--. H.... I.. J.--- K-.- L.-.. M-- N-. O--- P.--. Q--.- R.-. S... T- U..- V...- W.-- X-..- Y-.-- Z--..".split(" ").forEach(function (s) { T[s[0]] = s.slice(1); });
    function queue() {
      wi = (wi + 1) % WORDS.length; q = [];
      WORDS[wi].split("").forEach(function (ch, i) { var code = T[ch]; for (var k = 0; k < code.length; k++) { q.push([1, code[k] === "." ? 1 : 3, i]); q.push([0, k < code.length - 1 ? 1 : 3, i]); } });
      q[q.length - 1][1] = 7;
    }
    return {
      frame: function (t) {
        var c = a.ctx, dt = dtf(t), w = WORDS[Math.max(0, wi)], y = a.h * .62, hx = a.w * .72, i;
        if (!a.down) clk += dt;
        while (clk >= until) { if (!q.length) queue(); var e = q.shift(); on = e[0]; li = e[2]; until += e[1] * U; w = WORDS[wi]; }
        var sig = a.down ? 1 : on, user = a.down ? 1 : 0, ls = segs[segs.length - 1];
        if (sig) { if (prev && ls && ls.u === user) ls.e = t; else segs.push({ s: t, e: t, u: user }); }
        prev = sig; while (segs.length && (t - segs[0].e) * PPS > hx + 10) segs.shift();
        bg(a); c.textAlign = "center"; c.textBaseline = "middle";
        c.font = "900 " + (Math.min(a.w * .42, a.h * .34)).toFixed(1) + "px " + SANS; c.fillStyle = a.down ? GREY : on ? RED : INK; c.fillText(w[li], a.w / 2, a.h * .3);
        c.font = "500 16px " + MONO; c.fillStyle = GREY; c.fillText(T[w[li]].split("").join(" ").replace(/\./g, "·").replace(/-/g, "—"), a.w / 2, a.h * .3 + Math.min(a.w * .42, a.h * .34) * .55);
        c.fillStyle = DIM; c.fillRect(0, y + 3.5, a.w, 1);
        for (i = 0; i < segs.length; i++) { var x1 = hx - (t - segs[i].s) * PPS, x2 = hx - (t - segs[i].e) * PPS; c.fillStyle = segs[i].u ? RED : INK; c.fillRect(x1, y, Math.max(2, x2 - x1), 8); }
        c.fillStyle = sig ? RED : "#222"; c.beginPath(); c.arc(hx, y + 4, 5, 0, 7); c.fill();
        if (sig) { c.strokeStyle = "rgba(225,37,27,.4)"; c.lineWidth = 1; c.beginPath(); c.arc(hx, y + 4, 12, 0, 7); c.stroke(); }
        var sz = Math.min(24, a.w / (w.length + 3)); c.font = "600 " + sz + "px " + SANS;
        for (i = 0; i < w.length; i++) { c.fillStyle = i === li && !a.down ? RED : GREY; c.fillText(w[i], a.w / 2 + (i - (w.length - 1) / 2) * sz * 1.1, a.h * .82); }
        c.font = "400 10px " + MONO; c.textAlign = "left"; c.fillStyle = a.down ? RED : GREY; c.fillText(a.down ? "TX  MANUAL" : "TX  AUTO", 14, a.h - 16);
      }
    };
  }

  LAB.add({ id: "a-linetype", name: "Line Type", hint: "Move to bend, hold to push", make: lineType });
  LAB.add({ id: "a-blocks", name: "Blocks", hint: "Drag and throw a letter", make: blocks });
  LAB.add({ id: "a-glitch", name: "Glitch", hint: "Move to tear, click to burst", make: glitch });
  LAB.add({ id: "a-rain", name: "Letter Rain", hint: "Move to shelter, click to drain", make: rain });
  LAB.add({ id: "a-compass", name: "Compass", hint: "Move to steer, click to flip", make: compass });
  LAB.add({ id: "a-ash", name: "Ash", hint: "Move to erode, click to scatter", make: ash });
  LAB.add({ id: "a-decode", name: "Decode", hint: "Hover a row, click to re-encrypt", make: decode });
  LAB.add({ id: "a-weight", name: "Weight", hint: "Move to add weight, hold to lose it", make: weight });
  LAB.add({ id: "a-flap", name: "Split-Flap", hint: "Hover a cell, click for next", make: flap });
  LAB.add({ id: "a-typewriter", name: "Typewriter", hint: "Hover to hurry, click to retype", make: typer });
  LAB.add({ id: "a-vortex", name: "Vortex", hint: "Move to steer, click to reverse", make: vortex });
  LAB.add({ id: "a-morse", name: "Morse", hint: "Hold to key your own", make: morse });
})();
