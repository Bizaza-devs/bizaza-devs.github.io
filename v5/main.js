/* ============================================================
   v5 — "Remix": everything renders from assets/js/data.js.
   Boot + pixel dissolve, block-cursor typing, the shuffle,
   list / grid views, case view. Shader: v5/gl.js · Lab: v5/lab.js
   ============================================================ */
(function () {
  "use strict";
  var D = window.PORTFOLIO;
  var root = document.documentElement;
  var calm = root.classList.contains("calm");
  var shot = root.classList.contains("shot");
  if (!D) { root.classList.remove("js"); return; }

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var pad = function (n, l) { n = String(n); while (n.length < (l || 2)) n = "0" + n; return n; };
  var rnd = function (n) { return Math.random() * n | 0; };

  var works = D.projects.filter(function (p) { return !p.archived; });
  var LETTER = { Web: "W", Systems: "S", Brand: "B", AI: "A" };
  function letter(p) { return LETTER[(p.tags || [])[0]] || "W"; }
  function year(p) { return String(p.date || p.year || "").slice(0, 4); }
  function type(p) { return String(p.kind || "").split("·")[0].trim(); }
  function live(p) {
    if (p.links && p.links.length) return { url: p.links[0].url, label: "See live" };
    if (p.repo) return { url: "https://github.com/" + D.github + "/" + p.repo, label: "GitHub" };
    return null;
  }
  function age() {
    var b = new Date(D.person.born), n = new Date(), a = n.getFullYear() - b.getFullYear();
    if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
    return a;
  }

  /* =========================================================
     BLOCK-CURSOR TYPING (studioblunt)
     ========================================================= */
  // types `text` into el; returns a promise. Erases the old text first when erase = true.
  function typeInto(el, text, opt) {
    opt = opt || {};
    var speed = opt.speed || 22, old = opt.erase ? el.textContent : "";
    if (calm || shot) { el.textContent = text; el.classList.add("typed"); return Promise.resolve(); }
    return new Promise(function (done) {
      var i = old.length, phase = old.length ? "erase" : "type", j = 0;
      el.classList.add("typed", "typing");
      (function step() {
        if (phase === "erase") {
          i = Math.max(0, i - Math.max(1, Math.ceil(old.length / 6)));
          el.innerHTML = esc(old.slice(0, i)) + '<i class="cur"></i>';
          if (i === 0) phase = "type";
          return setTimeout(step, speed);
        }
        j = Math.min(text.length, j + (opt.chunk || 1));
        el.innerHTML = esc(text.slice(0, j)) + (j < text.length ? '<i class="cur"></i>' : "");
        if (j < text.length) setTimeout(step, speed + rnd(speed));
        else { el.classList.remove("typing"); el.textContent = text; done(); }
      })();
    });
  }
  function typeOnView(el) {
    var text = el.textContent.trim();
    el.textContent = text;
    var go = function () { typeInto(el, text, { speed: 18, chunk: 2 }); };
    if (!("IntersectionObserver" in window) || calm || shot) { el.classList.add("typed"); return; }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); go(); } }, { threshold: .4 });
    io.observe(el);
  }

  /* =========================================================
     LETTER SHUFFLE on the wordmarks (hover = scramble, settle)
     ========================================================= */
  var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=?";
  function shuffleWord(el) {
    var word = el.getAttribute("data-shuffle");
    el.innerHTML = word.split("").map(function (c) { return "<span>" + c + "</span>"; }).join("");
    var spans = $$("span", el), busy = false;
    function run() {
      if (busy || calm) return; busy = true;
      var t0 = performance.now();
      (function f(t) {
        var k = (t - t0) / 700, doneAll = true;
        spans.forEach(function (s, i) {
          var settle = .25 + i * .11;
          if (k < settle) { s.textContent = GLYPHS[rnd(GLYPHS.length)]; doneAll = false; } else s.textContent = word[i];
        });
        if (!doneAll) requestAnimationFrame(f); else busy = false;
      })(t0);
    }
    return run;
  }
  var heroShuffle = shuffleWord($(".signal .word"));
  var footShuffle = shuffleWord($(".ftr__word"));
  $(".ftr__word").addEventListener("mouseenter", footShuffle);
  $("#top").addEventListener("pointerdown", heroShuffle);

  /* =========================================================
     IMAGE TRAIL (studioblunt): my sites follow the pointer
     ========================================================= */
  var TRAIL = [
    ["politika360-home", "Politika360"], ["login-signin", "Login Pages"], ["alanbirth", "ALAN BIRTH"], ["portfolio-v4", "Portfolio v4"],
    ["politika360-schools", "Politika360"], ["login-create", "Login Pages"], ["portfolio-v3", "Portfolio v3"], ["politika360-wide", "Politika360", 1],
    ["login-reset", "Login Pages"], ["portfolio-v2", "Portfolio v2"], ["alanbirth-wide", "ALAN BIRTH", 1], ["portfolio-v1", "Portfolio v1"]
  ];
  (function trail() {
    var layer = $("#trail"), sig = $("#top");
    if (!layer || calm || shot) return;
    // shuffle the deck once, then deal in order so neighbours differ
    for (var i = TRAIL.length - 1; i > 0; i--) { var j = rnd(i + 1), tmp = TRAIL[i]; TRAIL[i] = TRAIL[j]; TRAIL[j] = tmp; }
    TRAIL.forEach(function (c) { var im = new Image(); im.src = "v5/img/trail/" + c[0] + ".webp"; });
    var lx = null, ly = null, acc = 0, k = 0, z = 1, alive = 0;
    var GAP = matchMedia("(pointer: coarse)").matches ? 70 : 110;
    function spawn(x, y) {
      if (alive > 14) return;
      var c = TRAIL[k++ % TRAIL.length], el = document.createElement("div");
      el.className = "trail__card" + (c[2] ? " trail__card--wide" : "");
      el.innerHTML = '<img src="v5/img/trail/' + c[0] + '.webp" alt=""><span>' + esc(c[1]) + "</span>";
      el.style.zIndex = z++;
      layer.appendChild(el); alive++;
      var w = el.offsetWidth, h = el.offsetHeight;
      el.style.transform = "translate(" + (x - w / 2) + "px," + (y - h / 2) + "px) rotate(" + (Math.random() * 6 - 3).toFixed(1) + "deg)";
      setTimeout(function () { el.classList.add("out"); }, 900);
      setTimeout(function () { el.remove(); alive--; }, 1450);
    }
    sig.addEventListener("pointermove", function (e) {
      if (e.target.closest && e.target.closest("button")) return;
      var r = sig.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (lx === null) { lx = x; ly = y; return; }
      acc += Math.hypot(x - lx, y - ly); lx = x; ly = y;
      if (acc > GAP) { acc = 0; spawn(x, y); }
    }, { passive: true });
    sig.addEventListener("pointerleave", function () { lx = ly = null; });
  })();

  /* =========================================================
     PIXEL DISSOLVE (mayakhalil)
     ========================================================= */
  var dz = $("#dissolve"), dctx = dz.getContext("2d");
  function cells(size) {
    var w = innerWidth, h = innerHeight, cols = Math.ceil(w / size), rows = Math.ceil(h / size), list = [];
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) list.push([x * size, y * size]);
    for (var i = list.length - 1; i > 0; i--) { var j = rnd(i + 1), t = list[i]; list[i] = list[j]; list[j] = t; }
    return list;
  }
  // mode "in": squares appear until the screen is covered; "out": a covered screen clears square by square
  function pixels(mode, color, dur) {
    if (calm || shot) return Promise.resolve();
    return new Promise(function (done) {
      var size = Math.max(18, Math.round(Math.min(innerWidth, innerHeight) / 22));
      dz.width = innerWidth; dz.height = innerHeight; dz.style.display = "block";
      var list = cells(size), n = list.length, drawn = 0, t0 = performance.now();
      dctx.fillStyle = color;
      if (mode === "out") dctx.fillRect(0, 0, dz.width, dz.height);
      (function f(t) {
        var k = Math.min(1, (t - t0) / dur), want = Math.floor(k * n);
        for (; drawn < want; drawn++) {
          var c = list[drawn];
          if (mode === "in") dctx.fillRect(c[0], c[1], size, size); else dctx.clearRect(c[0], c[1], size, size);
        }
        if (k < 1) requestAnimationFrame(f);
        else { if (mode === "out") dz.style.display = "none"; done(); }
      })(t0);
    });
  }
  function hideDissolve() { dz.style.display = "none"; }

  /* =========================================================
     BOOT: system check (mayakhalil)
     ========================================================= */
  var boot = $("#boot");
  var seen = false;
  try { seen = sessionStorage.getItem("v5-boot") === "1"; sessionStorage.setItem("v5-boot", "1"); } catch (e) {}
  function startPage() {
    $$("[data-type]").forEach(typeOnView);
    if (!calm && !shot) setTimeout(heroShuffle, 200);
  }
  if (calm || shot || seen) {
    root.classList.add("no-boot"); startPage();
  } else {
    var log = $("#bootLog"), pctEl = $("#bootPct"), bar = $("#bootBar");
    bar.innerHTML = new Array(25).join("<i></i>");
    var segs = $$("i", bar);
    var ms = 200 + rnd(240);
    var lines = ["<b>System check</b>", "Type: Silkscreen, Geist", "Shader: thermal / 3 channels", "Projects: " + works.length + " loaded", ms + " ms", '<span class="ok">Ready_</span>'];
    lines.forEach(function (l, i) { setTimeout(function () { log.insertAdjacentHTML("beforeend", "<div>" + l + "</div>"); }, 120 + i * 190); });
    var t0 = performance.now(), dur = 1400, ended = false;
    var end = function () {
      if (ended) return; ended = true;
      // cover with black squares is already there (the boot); swap to the dissolve canvas and clear it
      pixels("out", "#000", 650).then(hideDissolve);
      boot.style.display = "none";
      startPage();
    };
    (function f(t) {
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 2);
      pctEl.textContent = Math.round(e * 100);
      segs.forEach(function (s, i) { s.classList.toggle("on", i / segs.length < e); });
      if (k < 1) requestAnimationFrame(f); else setTimeout(end, 260);
    })(t0);
    setTimeout(end, 3200); // never hang (background tabs throttle rAF)
  }

  /* =========================================================
     HEADER: clock + seconds alive
     ========================================================= */
  var born = new Date(D.person.born + "T00:00:00+02:00").getTime();
  function tick() {
    var s;
    try { s = new Date().toLocaleTimeString("en-GB", { timeZone: D.timezone, hour12: false }); }
    catch (e) { var n = new Date(); s = pad(n.getHours()) + ":" + pad(n.getMinutes()) + ":" + pad(n.getSeconds()); }
    $$(".js-clock").forEach(function (c) { c.textContent = s; });
    $("#alive").textContent = pad(Math.floor((Date.now() - born) / 1000), 10);
  }
  tick(); setInterval(tick, 1000);

  /* =========================================================
     PROJECTS: list
     ========================================================= */
  $("#legend").innerHTML = "<b>W</b><b>S</b><b>B</b><b>A</b><span>Web · Systems · Brand · AI</span>";

  var COLS = ["letter", "type", "name", "year"];
  var base = works.map(function (p, i) { return { i: i, letter: letter(p), type: type(p), name: p.name, year: year(p) }; });
  var rowsEl = $("#rows");
  rowsEl.innerHTML = works.map(function (p, i) {
    var img = p.cover ? '<span class="thumb"><img src="' + esc(p.cover) + '" alt="" loading="lazy"></span>' : "";
    return '<li><a href="#p/' + esc(p.id) + '" data-i="' + i + '">' +
      '<span class="c c-letter">' + esc(base[i].letter) + "</span>" +
      '<span class="c c-type">' + esc(base[i].type) + "</span>" +
      '<span class="c c-name">' + esc(base[i].name) + "</span>" +
      '<span class="c c-year">' + esc(base[i].year) + "</span>" +
      '<span class="c-ln" aria-hidden="true">↗</span>' + img + "</a></li>";
  }).join("");
  var rowLinks = $$("a", rowsEl);

  // Toolkit column, from data.stack
  var tools = [];
  (D.stack || []).forEach(function (g) {
    if (/Languages/.test(g.group)) return;
    g.items.slice(0, 2).forEach(function (it) { tools.push({ letter: g.group.charAt(0), role: g.group, name: it.name }); });
  });
  var toolsEl = $("#tools");
  toolsEl.innerHTML = tools.map(function (t) {
    return '<li><span class="r"><span class="c c-letter">' + esc(t.letter) + '</span><span class="c c-role">' + esc(t.role) + '</span><span class="c c-name2">' + esc(t.name) + "</span></span></li>";
  }).join("");

  function perm(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); for (i = n - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // random = every column shuffled on its own, re-typed with a block cursor
  var random = false;
  function applyOrder() {
    var colPerm = {};
    COLS.forEach(function (c) { colPerm[c] = random ? perm(base.length) : perm(0).concat(base.map(function (b) { return b.i; })); });
    rowLinks.forEach(function (a, r) {
      COLS.forEach(function (c, ci) {
        var src = base[colPerm[c][r]], el = $(".c-" + c, a), val = src[c];
        if (el.textContent !== val) setTimeout(function () { typeInto(el, val, { erase: true, speed: 16 }); }, r * 40 + ci * 30 + rnd(80));
        if (c === "name") { a.setAttribute("href", "#p/" + works[src.i].id); a.setAttribute("data-i", src.i); var th = $(".thumb img", a); if (th && works[src.i].cover) th.src = works[src.i].cover; }
      });
    });
    var tp = random ? perm(tools.length) : tools.map(function (t, i) { return i; });
    var tr = random ? perm(tools.length) : tp;
    $$(".r", toolsEl).forEach(function (r, i) {
      var a = $(".c-letter", r), b = $(".c-role", r), c = $(".c-name2", r);
      [[a, tools[tp[i]].letter], [b, tools[tr[i]].role], [c, tools[(random ? (tp[i] + 3) % tools.length : i)].name]].forEach(function (pair, k) {
        if (pair[0].textContent !== pair[1]) setTimeout(function () { typeInto(pair[0], pair[1], { erase: true, speed: 14 }); }, i * 30 + k * 25 + rnd(60));
      });
    });
    $("#orderLbl").textContent = random ? "Random" : "Order";
    $("#orderBtn").setAttribute("aria-pressed", random);
  }
  $("#orderBtn").addEventListener("click", function () { random = !random; applyOrder(); });

  /* =========================================================
     PROJECTS: grid (drag + inertia + jelly)
     ========================================================= */
  var track = $("#track");
  track.innerHTML = works.map(function (p) {
    var img = p.cover ? '<img src="' + esc(p.cover) + '" alt="' + esc(p.name) + '" loading="lazy" draggable="false">' : '<div class="ph">' + esc(p.name.charAt(0)) + "</div>";
    return '<article class="card"><a href="#p/' + esc(p.id) + '" draggable="false"><div class="card__img">' + img + '</div>' +
      '<div class="card__row"><span>' + esc(p.name) + "</span><span>" + esc(year(p)) + "</span></div>" +
      '<ul class="card__tags">' + (p.tags || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></a></article>";
  }).join("");
  var grid = $("#pjGrid"), x = 0, vx = 0, dragging = false, moved = 0, lastX = 0, gridRaf = 0;
  var cardImgs = $$(".card__img", track);
  function bounds() { return Math.min(0, grid.clientWidth - track.scrollWidth); }
  function gridLoop() {
    gridRaf = 0;
    if (!dragging) { x += vx; vx *= .93; }
    var min = bounds();
    if (x > 0) { x += (0 - x) * .15; vx *= .5; }
    if (x < min) { x += (min - x) * .15; vx *= .5; }
    track.style.transform = "translate3d(" + x.toFixed(2) + "px,0,0)";
    var sk = Math.max(-12, Math.min(12, vx * .6));
    cardImgs.forEach(function (c) { c.style.transform = "skewX(" + (-sk).toFixed(2) + "deg) scaleY(" + (1 - Math.abs(sk) / 140).toFixed(3) + ")"; });
    if (dragging || Math.abs(vx) > .05 || x > .5 || x < min - .5) gridRaf = requestAnimationFrame(gridLoop);
    else cardImgs.forEach(function (c) { c.style.transform = ""; });
  }
  function kick() { if (!gridRaf) gridRaf = requestAnimationFrame(gridLoop); }
  grid.addEventListener("pointerdown", function (e) { dragging = true; moved = 0; lastX = e.clientX; vx = 0; grid.classList.add("drag"); kick(); });
  addEventListener("pointermove", function (e) { if (!dragging) return; var d = e.clientX - lastX; lastX = e.clientX; x += d; vx = d; moved += Math.abs(d); });
  addEventListener("pointerup", function () { if (!dragging) return; dragging = false; grid.classList.remove("drag"); kick(); });
  grid.addEventListener("click", function (e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
  grid.addEventListener("wheel", function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); x -= e.deltaX; vx = -e.deltaX * .3; kick(); } }, { passive: false });

  /* view switch (header + keyboard-free) */
  var listEl = $("#pjList");
  function setView(v) {
    var toGrid = v === "grid";
    if (toGrid === !grid.hidden) return;
    var swap = function () {
      grid.hidden = !toGrid; listEl.hidden = toGrid; $("#orderBtn").hidden = toGrid;
      $$("[data-view]").forEach(function (a) { a.classList.toggle("is-on", a.getAttribute("data-view") === v); });
      if (toGrid) { x = 0; vx = -18; kick(); }
    };
    pixels("in", "#18191b", 280).then(function () { swap(); return pixels("out", "#18191b", 320); });
    if (calm || shot) swap();
  }
  $$("[data-view]").forEach(function (a) { a.addEventListener("click", function () { setView(a.getAttribute("data-view")); }); });

  /* =========================================================
     CASE VIEW (propagande)
     ========================================================= */
  var cv = $("#case"), cur = -1, lastFocus = null;
  function fillCase(i) {
    var p = works[i], l = live(p);
    $("#casePos").textContent = pad(i + 1) + "/" + pad(works.length);
    $("#caseTitle").textContent = p.name;
    $("#caseSum").textContent = p.summary;
    $("#caseMeta").innerHTML =
      "<div><dt>Year</dt><dd>" + esc(p.year) + "</dd></div>" +
      "<div><dt>Type</dt><dd>" + esc(p.kind) + "</dd></div>" +
      "<div><dt>Role</dt><dd>" + esc(p.role) + "</dd></div>" +
      "<div><dt>Stack</dt><dd>" + esc((p.stack || []).join(", ")) + "</dd></div>" +
      "<div>" + (l ? '<dt class="sr">Link</dt><dd><a class="live" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + l.label + ' <i aria-hidden="true">↗</i></a></dd>' : "<dt>Link</dt><dd>Private</dd>") + "</div>";
    var imgs = (p.images || []).length ? p.images : (p.cover ? [{ src: p.cover, alt: p.name, w: 1200, h: 1800 }] : []);
    $("#caseMedia").innerHTML = imgs.map(function (im) { return '<img src="' + esc(im.src) + '" alt="' + esc(im.alt) + '" width="' + (im.w || "") + '" height="' + (im.h || "") + '" loading="lazy">'; }).join("");
    $("#caseScroll").scrollTop = 0;
  }
  function openCase(i, fromHash) {
    if (i < 0 || i >= works.length) return;
    var first = cv.hidden;
    if (first) lastFocus = document.activeElement;
    var show = function () {
      cur = i; fillCase(i); cv.hidden = false; document.body.style.overflow = "hidden";
      $("#caseClose").focus({ preventScroll: true });
      if (!fromHash) history.replaceState(null, "", "#p/" + works[i].id);
    };
    pixels("in", "#18191b", 260).then(function () { show(); return pixels("out", "#18191b", 300); });
    if (calm || shot) show();
  }
  function closeCase() {
    if (cv.hidden) return;
    var hide = function () {
      cv.hidden = true; document.body.style.overflow = ""; cur = -1;
      history.replaceState(null, "", location.pathname + location.search + "#projects");
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    };
    pixels("in", "#18191b", 220).then(function () { hide(); return pixels("out", "#18191b", 280); });
    if (calm || shot) hide();
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#p/"]');
    if (!a) return;
    e.preventDefault();
    var id = a.getAttribute("href").slice(3);
    openCase(works.findIndex(function (p) { return p.id === id; }));
  });
  $("#caseClose").addEventListener("click", closeCase);
  $("#casePrev").addEventListener("click", function () { openCase((cur - 1 + works.length) % works.length); });
  $("#caseNext").addEventListener("click", function () { openCase((cur + 1) % works.length); });
  addEventListener("keydown", function (e) {
    if (cv.hidden) return;
    if (e.key === "Escape") closeCase();
    if (e.key === "ArrowRight") openCase((cur + 1) % works.length);
    if (e.key === "ArrowLeft") openCase((cur - 1 + works.length) % works.length);
  });
  function fromHash() {
    var m = location.hash.match(/^#p\/([\w-]+)/);
    if (m) { var i = works.findIndex(function (p) { return p.id === m[1]; }); if (i > -1) openCase(i, true); }
  }
  addEventListener("hashchange", fromHash);
  fromHash();

  /* =========================================================
     ABOUT + CONTACT
     ========================================================= */
  $("#aboutText").textContent = (D.person.about || "").replace("{age}", age());
  var using = [];
  (D.stack || []).forEach(function (g) { if (!/Languages|Brand/.test(g.group)) g.items.forEach(function (it) { if (it.level === "using") using.push(it.name); }); });
  $("#toolkit").innerHTML = using.slice(0, 12).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
  $("#skills").innerHTML = ["Front-end development", "Shopify theme development", "Creative coding & shaders", "Motion & interaction", "Brand identity", "Systems & automation", "AI tooling", "Prototyping"].map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
  $("#stats").innerHTML = (D.stats || []).map(function (s) {
    var v = s.value === "age" ? age() : s.value;
    if (s.label === "Projects") v = works.length;
    return '<div class="stat"><b>' + esc(v) + "</b><span>" + esc(s.label) + " — " + esc(s.note) + "</span></div>";
  }).join("");
  $("#timeline").innerHTML = (D.timeline || []).filter(function (t) { return !/vivaldi/i.test(t.title); }).slice().reverse().map(function (t) {
    return '<li class="' + (t.now ? "now" : "") + '"><time>' + esc(t.when) + "</time><p><b>" + esc(t.title) + "</b><span>" + esc(t.detail) + "</span></p></li>";
  }).join("");
  $$(".cv-link").forEach(function (a) { a.href = D.cvPdf; });

  var mail = D.contact && D.contact.email;
  if (mail) { $("#mail").textContent = mail; $("#mail").href = "mailto:" + mail; }
  $("#copyMail").addEventListener("click", function () {
    if (navigator.clipboard) navigator.clipboard.writeText(mail).then(function () { toast("Email copied"); }, function () { location.href = "mailto:" + mail; });
    else location.href = "mailto:" + mail;
  });
  $("#socials").innerHTML = '<span class="lbl">Elsewhere</span>' + (D.contact.links || []).map(function (l) {
    return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + " ↗</a>";
  }).join("") + '<a href="' + esc(D.cvPdf) + '" download>CV (PDF) ↓</a>';
  $("#year").textContent = new Date().getFullYear();

  var tt;
  function toast(msg) { var t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("on"); }, 1800); }

  /* mobile menu */
  var menu = $("#menu"), mb = $("#menuBtn");
  function setMenu(open) { menu.hidden = !open; mb.setAttribute("aria-expanded", open); mb.textContent = open ? "Close" : "Menu"; document.body.style.overflow = open ? "hidden" : ""; }
  mb.addEventListener("click", function () { setMenu(menu.hidden); });
  $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) setMenu(false); });
})();
