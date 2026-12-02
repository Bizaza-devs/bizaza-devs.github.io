/* ============================================================
   v5.4 landing — the dot-matrix wordmark.
   BIZAZA is sampled into a grid of points. They assemble on load,
   spring back after the pointer pushes them away, a click sends a
   shockwave through them, and scrolling scatters them upwards.
   One canvas, no libraries. Colours follow the time-of-day theme.
   ============================================================ */
(function () {
  "use strict";
  var cv = document.getElementById("heroDots"), sec = document.getElementById("top");
  if (!cv || !sec) return;
  var root = document.documentElement;
  var still = root.classList.contains("calm") || root.classList.contains("shot");
  var ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2);
  var W = 0, H = 0, gap = 7, dot = 4, pts = [], fg = "#e9e8e4", red = "#e1251b";
  var mx = -1e4, my = -1e4, scroll = 0, born = false, lastW = 0, lastH = 0;
  // wait for the boot screen (main.js) so the word assembles where it can be seen
  var ready = still || !!window.__pageStarted;
  addEventListener("pagestart", function () {
    if (ready) return;
    ready = true;
    for (var i = 0; i < pts.length; i++) { var p = pts[i]; p.x = Math.random() * W; p.y = H + Math.random() * H * .6; p.vx = p.vy = 0; }
    kick();
  });

  function colors() {
    var cs = getComputedStyle(root);
    fg = cs.getPropertyValue("--fg").trim() || fg;
    red = cs.getPropertyValue("--red").trim() || red;
  }

  function build() {
    W = cv.clientWidth; H = cv.clientHeight;
    if (!W || !H) return;
    lastW = W; lastH = H;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var small = W < 700;
    gap = small ? 5 : Math.max(7, Math.round(W / 170));
    dot = Math.max(2, Math.round(gap * .5));

    // draw the word off-screen, as wide as the view allows, then sample it
    var o = document.createElement("canvas"); o.width = W; o.height = H;
    var g = o.getContext("2d"), word = "BIZAZA";
    if ("fontStretch" in g) g.fontStretch = "expanded";
    var font = function (s) { return "900 " + s + "px Archivo, 'Helvetica Neue', Arial, sans-serif"; };
    g.font = font(100);
    var fs = Math.min(100 * (W * (small ? .92 : .9)) / g.measureText(word).width, H * .46);
    g.font = font(fs); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#000";
    g.fillText(word, W / 2, H * (small ? .44 : .47));
    var data = g.getImageData(0, 0, W, H).data, prev = pts, next = [];
    for (var y = gap / 2 | 0; y < H; y += gap) {
      for (var x = gap / 2 | 0; x < W; x += gap) {
        if (data[(y * W + x) * 4 + 3] < 128) continue;
        var old = prev[next.length];
        next.push({
          hx: x, hy: y, r: Math.random(),
          // first time: start scattered so the word assembles; on resize: keep moving from where they were
          x: born ? (old ? old.x : x) : Math.random() * W,
          y: born ? (old ? old.y : y) : H + Math.random() * H * .6,
          vx: 0, vy: 0, heat: 0
        });
      }
    }
    pts = next;
    if (still) for (var i = 0; i < pts.length; i++) { pts[i].x = pts[i].hx; pts[i].y = pts[i].hy; }
    born = true;
  }

  function step(t) {
    var R = Math.max(70, Math.min(W, H) * .16), R2 = R * R, s = scroll;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      // home, with a slow breathing wave and the scroll scatter
      var tx = p.hx + (p.hx - W / 2) * s * (.4 + p.r * .8);
      var ty = p.hy + Math.sin(t * 1.6 - p.hx * .012) * 1.4 - s * H * (.15 + p.r * .7);
      p.vx += (tx - p.x) * .055; p.vy += (ty - p.y) * .055;
      var dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
      if (d2 < R2) {
        var d = Math.sqrt(d2) || 1, f = (1 - d / R) * 6;
        p.vx += dx / d * f; p.vy += dy / d * f;
        p.heat = 1;
      }
      p.vx *= .8; p.vy *= .8;
      p.x += p.vx; p.y += p.vy;
      p.heat *= .955;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var a = 1 - scroll * .9;
    if (a <= 0 || !ready) return;
    // two passes: settled dots in the text colour, disturbed ones in red
    ctx.globalAlpha = a; ctx.fillStyle = fg;
    for (var i = 0; i < pts.length; i++) { var p = pts[i]; if (p.heat < .25) ctx.fillRect(p.x, p.y, dot, dot); }
    ctx.fillStyle = red;
    for (i = 0; i < pts.length; i++) { p = pts[i]; if (p.heat >= .25) ctx.fillRect(p.x, p.y, dot, dot); }
    ctx.globalAlpha = 1;
  }

  function shock(x, y) {
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], dx = p.x - x, dy = p.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      var f = 42 * Math.exp(-d / (Math.min(W, H) * .35));
      p.vx += dx / d * f; p.vy += dy / d * f; p.heat = Math.max(p.heat, f / 30);
    }
    kick();
  }

  colors();
  var go = function () { build(); kick(); };
  if (document.fonts && document.fonts.load) document.fonts.load("900 100px Archivo").then(go, go); else go();
  addEventListener("resize", function () {
    // phones resize on every URL-bar move; only rebuild for a real change
    if (Math.abs(cv.clientWidth - lastW) > 2 || Math.abs(cv.clientHeight - lastH) > 120) { build(); kick(); }
  });
  addEventListener("skychange", function () { colors(); kick(); });

  var raf = 0, visible = true, t0 = performance.now(), last = 0, acc = 0;
  function frame(tm) {
    raf = 0;
    // fixed 60 Hz physics steps, so 120 Hz screens and slow devices move at the same pace
    acc += last ? Math.min(6, (tm - last) / (1000 / 60)) : 1; last = tm;
    for (var k = 0; acc >= 1 && k < 6; k++, acc--) if (!still && ready) step((tm - t0) / 1000);
    draw();
    if (!still && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  if (still) return;

  sec.addEventListener("pointermove", function (e) { var b = cv.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; }, { passive: true });
  sec.addEventListener("pointerleave", function () { mx = my = -1e4; });
  sec.addEventListener("pointerdown", function (e) { if (e.target.closest("a,button")) return; var b = cv.getBoundingClientRect(); shock(e.clientX - b.left, e.clientY - b.top); });
  addEventListener("scroll", function () { scroll = Math.max(0, Math.min(1, scrollY / Math.max(1, H))); }, { passive: true });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) kick(); }).observe(sec);
  document.addEventListener("visibilitychange", kick);
})();
