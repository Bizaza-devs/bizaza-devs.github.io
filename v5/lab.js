/* ============================================================
   v5 Lab — runner. Experiments register themselves in v5/lab/*.js
   (see v5/lab/core.js). Every visit shows 4 random ones; "4 others"
   draws a new hand. Each tile runs only while it is on screen.
   ============================================================ */
(function () {
  "use strict";
  var root = document.documentElement;
  var still = root.classList.contains("calm") || root.classList.contains("shot");
  var grid = document.getElementById("labGrid");
  if (!grid || !window.LAB) return;

  // the generated poster counts as a lab piece too
  LAB.add({ id: "poster-signal", name: "Signal poster", hint: "Generated with Higgsfield", img: "v5/img/lab-signal.webp", alt: "A generated poster: iridescent contour lines dissolving into pixels" });

  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };

  function setup(fig, def) {
    var cv = fig.querySelector("canvas"), ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2);
    var a = { cv: cv, ctx: ctx, w: 0, h: 0, mx: -1, my: -1, down: false, dpr: dpr };
    var exp, dead = false;
    try { exp = def.make(a); } catch (e) { console.warn("lab:", def.id, e); return function () {}; }
    function safe(fn) { try { fn(); } catch (e) { console.warn("lab:", def.id, e); dead = true; } }
    function resize() {
      a.w = cv.clientWidth; a.h = cv.clientHeight;
      cv.width = Math.max(1, a.w * dpr); cv.height = Math.max(1, a.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (exp.resize) safe(function () { exp.resize(); });
    }
    function pos(e) { var r = cv.getBoundingClientRect(); a.mx = e.clientX - r.left; a.my = e.clientY - r.top; }
    var on = {
      pointermove: function (e) { pos(e); if (exp.move) safe(function () { exp.move(); }); },
      pointerdown: function (e) { pos(e); a.down = true; try { cv.setPointerCapture(e.pointerId); } catch (x) {} if (exp.down) safe(function () { exp.down(); }); },
      pointerup: function () { a.down = false; if (exp.up) safe(function () { exp.up(); }); },
      pointerleave: function () { a.mx = a.my = -1; }
    };
    Object.keys(on).forEach(function (k) { cv.addEventListener(k, on[k]); });
    resize(); addEventListener("resize", resize);
    var visible = false, raf = 0, t0 = performance.now(), io = null;
    function loop(t) { raf = 0; if (!visible || dead) return; safe(function () { exp.frame((t - t0) / 1000); }); raf = requestAnimationFrame(loop); }
    if (still) safe(function () { exp.frame(3); });
    else {
      io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); });
      io.observe(fig);
    }
    return function destroy() {
      visible = false; dead = true; if (raf) cancelAnimationFrame(raf); if (io) io.disconnect();
      removeEventListener("resize", resize);
    };
  }

  var live = [];
  function deal() {
    live.forEach(function (d) { d(); }); live = [];
    var all = LAB.list.slice(), hand = [];
    for (var i = 0; i < 4 && all.length; i++) hand.push(all.splice(Math.random() * all.length | 0, 1)[0]);
    grid.innerHTML = hand.map(function (d) {
      var n = LAB.list.indexOf(d) + 1;
      var media = d.img ? '<img src="' + esc(d.img) + '" alt="' + esc(d.alt || d.name) + '" loading="lazy" decoding="async">' : '<canvas aria-label="' + esc(d.name + " — " + d.hint) + '"></canvas>';
      return '<figure class="exp' + (d.img ? " exp--img" : "") + '">' + media +
        '<figcaption><b class="px">' + pad(n) + '</b> ' + esc(d.name) + " <span>" + esc(d.hint) + "</span></figcaption></figure>";
    }).join("");
    Array.prototype.forEach.call(grid.children, function (fig, i) { if (!hand[i].img) live.push(setup(fig, hand[i])); });
    var c = document.getElementById("labCount");
    if (c) c.textContent = "4 / " + LAB.list.length;
  }

  var again = document.getElementById("labAgain");
  if (again) again.addEventListener("click", deal);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(deal); else deal();
})();
