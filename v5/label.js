/* ============================================================
   v5 landing — one long scroll scene:
   0.00–0.30  the woven label unstitches and drops away
   0.00–0.42  the dotted moon (moon.js) grows until it fills the view
   0.34–1.00  it becomes a curved surface (after labs.griflan.com):
              my work lies on it in clusters and we fly over it
   Every visit picks a label colourway, a lot number and a barcode.
   ============================================================ */
(function () {
  "use strict";
  var root = document.documentElement;
  var calm = root.classList.contains("calm"), shot = root.classList.contains("shot");
  var sec = document.getElementById("top"), hang = document.getElementById("tagHang"), label = document.getElementById("label");
  if (!sec || !hang || !label) return;
  var R = Math.random;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var smooth = function (v) { v = clamp(v); return v * v * (3 - 2 * v); };

  /* ---- label: colourway, lot, style no, barcode ---- */
  var WAYS = ["", "label--bone", "label--red", "label--navy", "label--olive"];
  var way = WAYS[R() * WAYS.length | 0];
  if (way) label.classList.add(way);
  var lot = 1 + (R() * 98 | 0), lotTxt = (lot < 10 ? "0" : "") + lot;
  document.getElementById("lotNo").textContent = lotTxt;
  document.getElementById("styleNo").textContent = "ZB-FW26-00" + lotTxt;
  var x = 0, stops = [];
  while (x < 100) { var w = .6 + R() * 2.4, gap = .6 + R() * 2; stops.push("var(--thread) " + x.toFixed(1) + "% " + (x + w).toFixed(1) + "%", "transparent " + (x + w).toFixed(1) + "% " + (x + w + gap).toFixed(1) + "%"); x += w + gap; }
  label.style.setProperty("--barcode", "linear-gradient(90deg," + stops.join(",") + ")");
  sec.style.setProperty("--thread", getComputedStyle(label).getPropertyValue("--thread"));

  var rows = Array.prototype.slice.call(label.querySelectorAll(".label__row"));
  var fold = label.querySelector(".label__fold"), hint = document.getElementById("tagHint");
  var svg = document.getElementById("tagThreads"), NS = "http://www.w3.org/2000/svg", threads = [];
  for (var i = 0; i < 7; i++) { var pth = document.createElementNS(NS, "path"); svg.appendChild(pth); threads.push({ el: pth, u: .08 + i * .14 + (R() - .5) * .05, k: .6 + R() * .8, ph: R() * 6 }); }

  /* ---- surface: a cylinder of grid rows, my work in clusters ---- */
  var surf = document.getElementById("surface"), cyl = document.getElementById("cyl");
  var P = window.PORTFOLIO || { projects: [] };
  var pool = [];
  (P.projects || []).filter(function (p) { return !p.archived; }).forEach(function (p) {
    var imgs = (p.images || []).map(function (im) { return im.src; });
    if (p.cover) imgs.unshift(p.cover);
    pool.push({ name: p.name, year: String(p.date || p.year || "").slice(0, 4), imgs: imgs });
  });
  var EXTRA = { "Politika360": ["v5/img/trail/politika360-home.webp", "v5/img/trail/politika360-schools.webp"], "Login Pages": ["v5/img/trail/login-create.webp", "v5/img/trail/login-reset.webp"], "This portfolio": ["v5/img/trail/portfolio-v1.webp", "v5/img/trail/portfolio-v2.webp", "v5/img/trail/portfolio-v3.webp"], "ALAN BIRTH": ["v5/img/trail/alanbirth-wide.webp"], "Claude PurpleTeam": ["v5/img/lab-signal.webp"] };
  pool.forEach(function (p) { (EXTRA[p.name] || []).forEach(function (s) { p.imgs.push(s); }); });
  var NR = 20, RH = 320, RAD = NR * RH / (2 * Math.PI), STEP = 360 / NR;
  var ci = 0;
  if (surf && cyl && pool.length) {
    var html = "";
    for (var r = 0; r < NR; r++) {
      var cl = "";
      [-1080, -480, 120, 720].forEach(function (cx, k) {
        if ((r + k) % 3 === 2) return;                       // leave gaps, like fields
        var p = pool[ci++ % pool.length], pics = "";
        for (var q = 0; q < 4; q++) pics += '<img src="' + p.imgs[(q + r) % p.imgs.length] + '" alt="" loading="lazy" decoding="async">';
        cl += '<div class="scl" style="left:' + (cx + 1300 + (r * 37 % 90)) + 'px">' + pics + "<span>" + p.name + " · " + p.year + "</span></div>";
      });
      html += '<div class="srow" style="transform:rotateX(' + (r * STEP).toFixed(3) + "deg) translateZ(" + RAD.toFixed(1) + 'px)">' + cl + "</div>";
    }
    cyl.innerHTML = html;
    var tick = document.createElement("p");
    tick.className = "surface__tick";
    tick.textContent = "Bird's-eye view · " + pool.length + " projects · keep scrolling";
    surf.appendChild(tick);
  }

  if (calm || shot) { hang.style.transform = "rotateZ(-2deg)"; window.__hero = { z: 0, fade: 1 }; return; }

  var tx = 0, ty = 0, mx = 0, my = 0, p = 0, pt = 0, raf = 0, visible = true;
  sec.addEventListener("pointermove", function (e) { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; kick(); }, { passive: true });
  sec.addEventListener("pointerleave", function () { tx = ty = 0; });
  function progress() { var rc = sec.getBoundingClientRect(), len = sec.offsetHeight - innerHeight; return clamp(-rc.top / Math.max(1, len)); }
  addEventListener("scroll", function () { pt = progress(); kick(); }, { passive: true });

  function frame(t) {
    raf = 0;
    var s = t / 1000;
    mx += (tx - mx) * .06; my += (ty - my) * .06; p += (pt - p) * .14;
    var e = smooth(p / .28);                                 // unstitch
    var gone = clamp((p - .2) / .1);
    window.__hero = { z: clamp(p / .42), fade: 1 - clamp((p - .36) / .1) };

    /* label: hangs from its stitch, swings, then drops away */
    var rz = Math.sin(s * .9) * 1.6 + mx * 6 - 2 - e * 12;
    var ry = mx * 16, rx = -my * 10 + e * 48;
    hang.style.transform = "translate3d(0," + (e * 34).toFixed(2) + "vh," + (-e * 220).toFixed(1) + "px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) rotateZ(" + rz.toFixed(2) + "deg)";
    hang.style.opacity = (1 - gone).toFixed(3);
    hang.style.visibility = gone >= 1 ? "hidden" : "";
    rows.forEach(function (row, n) {
      var dir = n % 2 ? 1 : -1, amt = Math.max(0, e * 1.3 - n * .06);
      row.style.transform = amt > 0 ? "translateX(" + (dir * amt * (24 + n * 10)).toFixed(1) + "px) rotate(" + (dir * amt * 3).toFixed(2) + "deg)" : "";
      row.style.opacity = (1 - Math.max(0, amt - .35) * 1.1).toFixed(3);
    });
    fold.style.opacity = (1 - e * 2).toFixed(3);
    label.style.setProperty("--st", (1 - e * 1.6).toFixed(3));
    if (hint) hint.style.opacity = (1 - clamp(p / .05)).toFixed(3);

    /* threads pulled out from the frayed edge */
    if (gone < 1) {
      var lr = label.getBoundingClientRect(), sr = svg.getBoundingClientRect(), Hs = sr.height;
      threads.forEach(function (th) {
        var x0 = lr.left - sr.left + lr.width * th.u, y0 = lr.bottom - sr.top - 2;
        var len = 30 + e * (Hs - y0 + 80) * th.k, sw = Math.sin(s * 1.3 + th.ph) * (10 + e * 40);
        th.el.setAttribute("d", "M" + x0.toFixed(1) + "," + y0.toFixed(1) + " C" + (x0 + sw).toFixed(1) + "," + (y0 + len * .35).toFixed(1) + " " + (x0 - sw * 1.4).toFixed(1) + "," + (y0 + len * .7).toFixed(1) + " " + (x0 + sw * .6).toFixed(1) + "," + (y0 + len).toFixed(1));
        th.el.style.opacity = (Math.min(.85, .15 + e * 2) * (1 - gone)).toFixed(3);
      });
    }

    /* the surface: fly over the curved field of work */
    if (surf) {
      var so = clamp((p - .34) / .1), fly = clamp((p - .34) / .66);
      surf.style.opacity = so.toFixed(3);
      if (so > 0) {
        var Hh = innerHeight, rot = -78 + fly * 150 + mx * 3;
        cyl.style.transform = "translate3d(" + (mx * -40).toFixed(1) + "px," + (Hh * .24 + RAD).toFixed(1) + "px," + (-RAD * .35 + (1 - so) * -900).toFixed(1) + "px) rotateX(" + rot.toFixed(2) + "deg) scale(" + Math.max(.5, Math.min(1, innerWidth / 1100)).toFixed(3) + ")";
      }
    }
    if (visible) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) kick(); }).observe(sec);
  pt = progress(); p = pt; kick();
})();
