/* ============================================================
   v5 landing — one long scroll scene:
   0.00–0.30  the embroidered mission patch orbits the dotted moon
              (moon.js), then spirals in and lands on it
   0.00–0.42  the moon grows until it fills the view
   0.34–1.00  it becomes a curved field (after labs.griflan.com)
              covered in words — notes from me — and we fly over it.
   The projects live in the sideways reel below, not here.
   ============================================================ */
(function () {
  "use strict";
  var root = document.documentElement;
  var calm = root.classList.contains("calm"), shot = root.classList.contains("shot");
  var sec = document.getElementById("top"), patch = document.getElementById("patch"), spin = document.getElementById("patchSpin");
  if (!sec || !patch) return;
  var R = Math.random;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var smooth = function (v) { v = clamp(v); return v * v * (3 - 2 * v); };
  var D = window.PORTFOLIO || {};

  /* ---- patch colourway, one per visit ---- */
  var WAYS = ["", "patch--black", "patch--red", "patch--olive", "patch--bone"];
  var way = WAYS[R() * WAYS.length | 0];
  if (way) patch.classList.add(way);

  /* ---- the field of words ---- */
  function age() { var b = new Date(D.person ? D.person.born : "2009-10-07"), n = new Date(), a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--; return a; }
  var mi = window.MOONINFO || {};
  var t = new Date(), hh = t.getHours(), mm = t.getMinutes();
  var WORDS = [
    ["big", "Learn by shipping."], ["fact", age() + " years old · Budapest"], ["big", "Hand-written, not generated."],
    ["fact", "Founder of ALAN BIRTH"], ["note", "Every project is a real product with real users."], ["big", "Small on purpose."],
    ["fact", "11th grade · Maths & Informatics"], ["fact", "26 theme versions shipped"], ["note", "Do not tumble-deploy on Fridays."],
    ["big", "Made in Budapest."], ["fact", "Moon tonight · " + (mi.illum != null ? mi.illum + "% · " + mi.name : "—")], ["note", "Design is how it works on a Tuesday."],
    ["fact", "HU · EN B2 · ES A2"], ["big", "Curiosity is the filling."], ["fact", "Next drop · Collection 01 — FW26"],
    ["note", "Iron on low. No force-push."], ["fact", "Your time · " + (hh < 10 ? "0" : "") + hh + ":" + (mm < 10 ? "0" : "") + mm], ["big", "0% templates."],
    ["note", "If it has no users yet, it is a sketch."], ["fact", "Second brain · notes, hooks, skills"]
  ];
  (D.timeline || []).forEach(function (e) { if (!/vivaldi/i.test(e.title)) WORDS.push(["fact", e.when + " · " + e.title]); });
  (D.stack || []).forEach(function (g) { if (!/Languages/.test(g.group)) WORDS.push(["note", g.group + ": " + g.items.slice(0, 4).map(function (i) { return i.name; }).join(", ")]); });

  var surf = document.getElementById("surface"), cyl = document.getElementById("cyl");
  var NR = 24, RH = 260, RAD = NR * RH / (2 * Math.PI), STEP = 360 / NR;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  if (surf && cyl) {
    var html = "", wi = 0;
    for (var r = 0; r < NR; r++) {
      var items = "";
      [-1180, -590, 0, 590].forEach(function (cx, k) {
        if ((r * 7 + k) % 5 === 4) return;
        var w = WORDS[wi++ % WORDS.length];
        items += '<p class="stx stx--' + w[0] + '" style="left:' + (cx + 1300 + (r * 41 % 70)) + 'px">' + esc(w[1]) + "</p>";
      });
      html += '<div class="srow" style="transform:rotateX(' + (r * STEP).toFixed(3) + "deg) translateZ(" + RAD.toFixed(1) + 'px)">' + items + "</div>";
    }
    cyl.innerHTML = html;
    var tick = document.createElement("p");
    tick.className = "surface__tick";
    tick.textContent = "Notes from the surface · keep scrolling for the work →";
    surf.appendChild(tick);
  }

  /* ---- flip on click ---- */
  var flip = 0, flipT = 0;
  patch.addEventListener("click", function () { flipT += 180; });

  if (calm || shot) {
    patch.style.transform = "translate(" + (innerWidth * .18) + "px," + (innerHeight * .28) + "px)";
    window.__hero = { z: 0, fade: 1 };
    return;
  }

  var tx = 0, ty = 0, mx = 0, my = 0, p = 0, pt = 0, raf = 0, visible = true, hint = document.getElementById("tagHint");
  sec.addEventListener("pointermove", function (e) { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; kick(); }, { passive: true });
  sec.addEventListener("pointerleave", function () { tx = ty = 0; });
  function progress() { var rc = sec.getBoundingClientRect(), len = sec.offsetHeight - innerHeight; return clamp(-rc.top / Math.max(1, len)); }
  addEventListener("scroll", function () { pt = progress(); kick(); }, { passive: true });

  function frame(tm) {
    raf = 0;
    var s = tm / 1000;
    mx += (tx - mx) * .06; my += (ty - my) * .06; p += (pt - p) * .14;
    flip += (flipT - flip) * .08;
    var e = smooth(p / .3);
    window.__hero = { z: clamp(p / .42), fade: 1 - clamp((p - .36) / .1) };

    /* where the patch sits: on the moon's orbit (desktop) or under the moon (phone) */
    var M = window.__moon, W = innerWidth, H = innerHeight, size = patch.offsetWidth;
    var x, y, sc = 1 - e * .92, behind = 0;
    if (M && !M.small) {
      var a = Math.PI * .86 + Math.sin(s * .18) * .08 + e * Math.PI * .9;   // left-front, then round the back
      var ex = Math.cos(a) * M.orx, ey = Math.sin(a) * M.ory;
      x = M.cx + ex * Math.cos(M.tilt) - ey * Math.sin(M.tilt);
      y = M.cy + ex * Math.sin(M.tilt) + ey * Math.cos(M.tilt);
      x = x * (1 - e) + M.cx * e; y = y * (1 - e) + M.cy * e;                // spiral in and land
      behind = clamp(-Math.sin(a) * 2);
    } else {
      var mcx = M ? M.cx : W / 2, mcy = M ? M.cy : H * .2;
      x = W / 2 * (1 - e) + mcx * e;
      y = (H * .64 + Math.sin(s * .8) * 6) * (1 - e) + mcy * e;
    }
    var bob = Math.sin(s * 1.1) * 5;
    var ry = Math.sin(s * .45) * 24 + mx * 26 + flip + e * 220, rx = -my * 16 + Math.sin(s * .7) * 4, rz = Math.sin(s * .3) * 6 - 8;
    patch.style.transform = "translate3d(" + (x - size / 2).toFixed(1) + "px," + (y - size / 2 + bob).toFixed(1) + "px,0) scale(" + Math.max(.02, sc).toFixed(3) + ")";
    spin.style.transform = "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) rotateZ(" + rz.toFixed(2) + "deg)";
    patch.style.opacity = (1 - clamp((e - .7) / .3) - behind * e * .6).toFixed(3);
    patch.style.visibility = e >= 1 ? "hidden" : "";
    if (hint) hint.style.opacity = (1 - clamp(p / .05)).toFixed(3);

    /* the surface of words */
    if (surf) {
      var so = clamp((p - .34) / .1), fly = clamp((p - .34) / .66);
      surf.style.opacity = so.toFixed(3);
      if (so > 0) {
        var rot = -78 + fly * 150 + mx * 3;
        cyl.style.transform = "translate3d(" + (mx * -40).toFixed(1) + "px," + (H * .24 + RAD).toFixed(1) + "px," + (-RAD * .35 + (1 - so) * -900).toFixed(1) + "px) rotateX(" + rot.toFixed(2) + "deg) scale(" + Math.max(.5, Math.min(1, W / 1100)).toFixed(3) + ")";
      }
    }
    if (visible) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) kick(); }).observe(sec);
  pt = progress(); p = pt; kick();
})();
