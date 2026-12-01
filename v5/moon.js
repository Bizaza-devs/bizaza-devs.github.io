/* ============================================================
   v5 landing — the dotted moon (after rmoon.me).
   A point cloud on a sphere with craters, lit by the REAL phase
   of the moon today. An orbit with a small satellite. Scrolling
   zooms into it until it becomes the surface (see label.js).
   ============================================================ */
(function () {
  "use strict";
  var cv = document.getElementById("moon");
  if (!cv) return;
  var root = document.documentElement;
  var still = root.classList.contains("calm") || root.classList.contains("shot");
  var ctx = cv.getContext("2d");

  /* today's moon phase: 0 = new, .5 = full (reference new moon 2000-01-06 18:14 UTC) */
  var SYN = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
  var frac = (((Date.now() - ref) / 864e5) % SYN + SYN) % SYN / SYN;
  var illum = Math.round((1 - Math.cos(frac * 2 * Math.PI)) / 2 * 100);
  var NAMES = ["new moon", "waxing crescent", "first quarter", "waxing gibbous", "full moon", "waning gibbous", "last quarter", "waning crescent"];
  var name = NAMES[Math.round(frac * 8) % 8];
  window.MOONINFO = { frac: frac, illum: illum, name: name };
  // light direction from the phase: full moon = lit from the viewer, new moon = from behind
  var ph = frac * 2 * Math.PI, L = [Math.sin(ph), .18, -Math.cos(ph)];
  var ll = Math.hypot(L[0], L[1], L[2]); L = L.map(function (v) { return v / ll; });

  /* point cloud with craters (computed once) */
  var small = matchMedia("(max-width: 700px)").matches;
  var N = small ? 2600 : 5200, P = new Float32Array(N * 4);
  var craters = [];
  for (var c = 0; c < 22; c++) {
    var u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    craters.push([s * Math.cos(t), u, s * Math.sin(t), .08 + Math.random() * (c < 4 ? .32 : .14)]);
  }
  var GA = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < N; i++) {
    var y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), th = GA * i;
    var x = Math.cos(th) * r, z = Math.sin(th) * r, v = .62 + (Math.random() - .5) * .25;
    for (var k = 0; k < craters.length; k++) {
      var C = craters[k], d = Math.acos(Math.max(-1, Math.min(1, x * C[0] + y * C[1] + z * C[2])));
      if (d < C[3]) v -= .42 * (1 - (d / C[3]) * (d / C[3]));
      v += .32 * Math.exp(-Math.pow((d - C[3]) / (C[3] * .16), 2));
    }
    P[i * 4] = x; P[i * 4 + 1] = y; P[i * 4 + 2] = z; P[i * 4 + 3] = Math.max(.05, Math.min(1, v));
  }
  var stars = []; for (var sI = 0; sI < 90; sI++) stars.push([Math.random(), Math.random(), Math.random()]);

  var W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 2), ink = "#e9e8e4";
  function size() { small = matchMedia("(max-width: 700px)").matches; W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function readInk() { ink = getComputedStyle(root).getPropertyValue("--moon").trim() || "#e9e8e4"; }
  size(); readInk();
  addEventListener("resize", function () { size(); if (still) draw(8); });
  addEventListener("skychange", function () { readInk(); if (still) draw(8); });

  var BUCKETS = 10, bx = [], by = [];
  for (var b = 0; b < BUCKETS; b++) { bx.push([]); by.push([]); }
  function draw(time) {
    var hero = window.__hero || { z: 0, fade: 1 };
    var zoom = hero.z, R0 = Math.min(W, H) * (small ? .3 : .36);
    var R = R0 * (1 + zoom * zoom * 7), cx = W * (small ? .5 : .68) - (small ? 0 : (R - R0) * .18), cy = H * (small ? .2 : .44) + (R - R0) * .86;
    ctx.clearRect(0, 0, W, H);
    var alpha = hero.fade;
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    var day = root.getAttribute("data-sky") === "day";
    // stars at night only
    if (!day) {
      ctx.fillStyle = ink;
      stars.forEach(function (s) { ctx.globalAlpha = alpha * (.15 + .5 * s[2] * (.6 + .4 * Math.sin(time * 1.5 + s[0] * 20))); ctx.fillRect(s[0] * W, s[1] * H, 1.2, 1.2); });
      ctx.globalAlpha = alpha;
    }
    // orbit (back half)
    var tilt = -.32, orx = R * 1.42, ory = R * .34, sat = time * .35;
    window.__moon = { cx: cx, cy: cy, R: R, orx: orx, ory: ory, tilt: tilt, small: small };
    ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.setLineDash([2, 5]); ctx.globalAlpha = alpha * .35;
    ctx.beginPath(); ctx.ellipse(cx, cy, orx, ory, tilt, Math.PI, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    // sphere points
    var rot = time * .06 + zoom * 1.2, cr = Math.cos(rot), sr = Math.sin(rot), tx = .32, ctl = Math.cos(tx), stl = Math.sin(tx);
    for (b = 0; b < BUCKETS; b++) { bx[b].length = 0; by[b].length = 0; }
    var ps = Math.max(1.5, R / 220);
    for (var j = 0; j < N; j++) {
      var x = P[j * 4], y = P[j * 4 + 1], z = P[j * 4 + 2];
      var x1 = x * cr + z * sr, z1 = -x * sr + z * cr;           // spin around Y
      var y2 = y * ctl - z1 * stl, z2 = y * stl + z1 * ctl;      // tilt
      if (z2 < -.05) continue;                                   // back side
      var px = cx + x1 * R, py = cy - y2 * R;
      if (px < -4 || px > W + 4 || py < -4 || py > H + 4) continue;
      var lit = Math.max(0, x1 * L[0] + y2 * L[1] + z2 * L[2]);
      var a = Math.min(1, P[j * 4 + 3] * (.12 + 1.25 * Math.pow(lit, .7)) * (.6 + .4 * z2) * (day ? 1.35 : 1.15));
      var bk = Math.min(BUCKETS - 1, a * BUCKETS | 0);
      bx[bk].push(px); by[bk].push(py);
    }
    ctx.fillStyle = ink;
    for (b = 0; b < BUCKETS; b++) {
      if (!bx[b].length) continue;
      ctx.globalAlpha = alpha * (b + .5) / BUCKETS;
      var X = bx[b], Y = by[b];
      for (var q = 0; q < X.length; q++) ctx.fillRect(X[q], Y[q], ps, ps);
    }
    // orbit (front half) + satellite
    ctx.globalAlpha = alpha * .5; ctx.setLineDash([2, 5]);
    ctx.beginPath(); ctx.ellipse(cx, cy, orx, ory, tilt, 0, Math.PI); ctx.stroke(); ctx.setLineDash([]);
    var ex = Math.cos(sat) * orx, ey = Math.sin(sat) * ory, sx = cx + ex * Math.cos(tilt) - ey * Math.sin(tilt), sy = cy + ex * Math.sin(tilt) + ey * Math.cos(tilt);
    if (Math.sin(sat) > 0 || Math.hypot(sx - cx, sy - cy) > R) { ctx.globalAlpha = alpha; ctx.fillStyle = getComputedStyle(root).getPropertyValue("--red").trim() || "#e1251b"; ctx.beginPath(); ctx.arc(sx, sy, 3, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }

  if (still) { draw(8); return; }
  var visible = true, raf = 0, t0 = performance.now();
  function loop(t) { raf = 0; if (!visible || document.hidden) return; draw((t - t0) / 1000); raf = requestAnimationFrame(loop); }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(cv);
  document.addEventListener("visibilitychange", function () { if (!raf) raf = requestAnimationFrame(loop); });
  raf = requestAnimationFrame(loop);
})();
