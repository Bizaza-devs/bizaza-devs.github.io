/* ============================================================
   v4 — "Studio": renders everything from assets/js/data.js.
   No libraries. The WebGL hero lives in v4/gl.js.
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
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };

  /* ---------- small data helpers ---------- */
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  // "2026-11-30" -> ["2026", "11.30"]; "2025" -> ["2025", ""]
  function dparts(d) {
    if (!d) return ["", ""];
    var m = String(d).split("-");
    return [m[0], m[1] ? m[1] + (m[2] ? "." + m[2] : "") : ""];
  }
  function age() {
    var b = new Date(D.person.born), n = new Date();
    var a = n.getFullYear() - b.getFullYear();
    if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
    return a;
  }
  function liveUrl(p) {
    if (p.links && p.links.length) return { url: p.links[0].url, label: "See live" };
    if (p.repo) return { url: "https://github.com/" + D.github + "/" + p.repo, label: "GitHub" };
    return null;
  }
  var works = D.projects.filter(function (p) { return !p.archived; });

  /* ---------- grain texture (one small canvas, reused as a CSS background) ---------- */
  (function grain() {
    try {
      var c = document.createElement("canvas"); c.width = c.height = 128;
      var x = c.getContext("2d"), img = x.createImageData(128, 128);
      for (var i = 0; i < img.data.length; i += 4) {
        var v = Math.random() * 255 | 0;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
      }
      x.putImageData(img, 0, 0);
      root.style.setProperty("--grain", "url(" + c.toDataURL() + ")");
    } catch (e) {}
  })();

  /* ---------- hero ---------- */
  $$(".word > span").forEach(function (s, i) { s.style.setProperty("--i", i); });

  /* ---------- studio: now + log ---------- */
  $("#now").innerHTML = (D.person.status || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");

  var LOG = [
    { d: "2026-12-01", t: "Portfolio v4 — the studio edition goes up", u: "#top" },
    { d: "2026-11-30", t: "Politika360 is live on GitHub Pages", u: "https://bizaza-devs.github.io/politika360/" },
    { d: "2026-11-28", t: "Claude PurpleTeam published — 53 skills", u: "https://github.com/Bizaza-devs/Claude-PurpleTeam" },
    { d: "2026-11-24", t: "Login Pages shipped, zero dependencies", u: "https://bizaza-devs.github.io/login-pages/" },
    { d: "2026-11-24", t: "Portfolio v2 goes live" },
    { d: "2026-09", t: "Started 11th grade at Creascola, Budaörs" },
    { d: "2025", t: "Founded ALAN BIRTH", u: "https://alanbirth.com" }
  ];
  $("#log").innerHTML = LOG.map(function (l) {
    var p = dparts(l.d), when = "<time>" + p[0] + (p[1] ? " " + p[1] : "") + "</time>";
    var ext = l.u && l.u.charAt(0) !== "#";
    return "<li>" + (l.u
      ? '<a href="' + esc(l.u) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + when + "<span>" + esc(l.t) + (ext ? " ↗" : "") + "</span></a>"
      : '<span class="row">' + when + "<span>" + esc(l.t) + "</span></span>") + "</li>";
  }).join("");

  /* statement: split into words, light them up while scrolling */
  var st = $("#statement");
  st.innerHTML = st.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w">' + esc(w) + "</span>"; }).join(" ");
  var stWords = $$(".w", st);

  /* ---------- works: stacked cases ---------- */
  $("#worksCount").textContent = "(" + pad(works.length) + ")";
  $("#cases").innerHTML = works.map(function (p, i) {
    var dp = dparts(p.date || p.year), live = liveUrl(p);
    var desk = (p.images || []).filter(function (im) { return im.w > im.h; })[0];
    var mob = (p.images || []).filter(function (im) { return im.h > im.w; })[0];
    var bg = p.cover
      ? '<img src="' + esc((desk || {}).src || p.cover) + '" alt="" loading="' + (i ? "lazy" : "eager") + '" decoding="async">'
      : '<div class="case__type"><span>' + esc((p.metrics && p.metrics[0] && p.metrics[0].v) || p.name.charAt(0)) + "</span></div>";
    var shots = (desk || mob) ? '<div class="case__shots" aria-hidden="true">' +
      (desk ? '<img class="s-d" src="' + esc(desk.src) + '" alt="" loading="lazy" decoding="async">' : "") +
      (mob ? '<img class="s-m" src="' + esc(mob.src) + '" alt="" loading="lazy" decoding="async">' : "") + "</div>" : "";
    var name = live ? '<a href="' + esc(live.url) + '" target="_blank" rel="noopener">' + esc(p.name) + "</a>" : esc(p.name);
    var tags = (p.tags || []).concat((p.stack || []).slice(0, 4));
    return '<article class="case" id="work-' + esc(p.id) + '" aria-labelledby="cn-' + esc(p.id) + '">' +
      '<div class="case__bg">' + bg + "</div>" + shots +
      '<div class="case__top"><p class="case__date"><b>' + esc(dp[0]) + "</b>" + esc(dp[1] || (p.status === "building" ? "ongoing" : "")) + "</p>" +
      '<span class="case__no">' + pad(i + 1) + " / " + pad(works.length) + "</span></div>" +
      '<div class="case__body">' +
      '<h3 class="case__name" id="cn-' + esc(p.id) + '">' + name + "</h3>" +
      '<p class="case__sum">' + esc(p.summary) + "</p>" +
      '<ul class="tags">' + tags.map(function (t) { return '<li class="tag">' + esc(t) + "</li>"; }).join("") + "</ul>" +
      '<dl class="meta">' +
      "<div><dt>Year</dt><dd>" + esc(p.year) + "</dd></div>" +
      "<div><dt>Type</dt><dd>" + esc(p.kind) + "</dd></div>" +
      "<div><dt>Role</dt><dd>" + esc(p.role) + "</dd></div>" +
      "<div><dt>Status</dt><dd>" + (p.status === "live" ? "Live" : "Building") + "</dd></div>" +
      "<div>" + (live ? '<dt class="sr">Link</dt><dd><a class="live" href="' + esc(live.url) + '" target="_blank" rel="noopener">' + live.label + ' <i aria-hidden="true">↗</i></a></dd>' : "<dt>Link</dt><dd>Private</dd>") + "</div>" +
      "</dl></div></article>";
  }).join("");

  /* ---------- works: index list ---------- */
  $("#indexList").innerHTML = works.map(function (p) {
    var dp = dparts(p.date || p.year), live = liveUrl(p);
    var href = live ? live.url : "#work-" + p.id;
    var ext = !!live;
    var img = p.cover || "";
    return '<li><a href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ' data-peek="' + esc(img) + '">' +
      "<span>" + esc(dp[0] + (dp[1] ? " " + dp[1] : "")) + "</span>" +
      '<span class="nm">' + esc(p.name) + "</span>" +
      '<span class="tg">' + esc((p.tags || []).join(" · ")) + "</span>" +
      '<span class="ln">' + (live ? (live.label === "GitHub" ? "GitHub ↗" : "Live ↗") : "Private") + "</span></a></li>";
  }).join("");

  /* floating preview */
  var peek = $("#peek"), peekImg = $("img", peek), px = 0, py = 0, tx = 0, ty = 0, peekOn = false;
  if (matchMedia("(hover: hover)").matches) {
    $$("#indexList a").forEach(function (a) {
      a.addEventListener("mouseenter", function () {
        var s = a.getAttribute("data-peek");
        if (!s) return;
        peekImg.src = s; peek.classList.add("on"); peekOn = true;
      });
      a.addEventListener("mouseleave", function () { peek.classList.remove("on"); peekOn = false; });
    });
    addEventListener("mousemove", function (e) { tx = e.clientX; ty = e.clientY; }, { passive: true });
    (function loop() {
      px += (tx - px) * .16; py += (ty - py) * .16;
      if (peekOn) peek.style.transform = "translate(" + (px - 150) + "px," + (py - 187) + "px)";
      requestAnimationFrame(loop);
    })();
    peek.style.transform = "translate(-400px,-400px)";
  }

  /* ---------- about ---------- */
  $("#aboutText").textContent = (D.person.about || "").replace("{age}", age());
  $("#stats").innerHTML = (D.stats || []).map(function (s) {
    var v = s.value === "age" ? age() : s.value;
    if (s.label === "Projects") v = works.length;
    return '<div class="stat"><b data-count="' + v + '">' + v + (s.unit ? "<small>" + esc(s.unit) + "</small>" : "") + "</b><span>" + esc(s.label) + " — " + esc(s.note) + "</span></div>";
  }).join("");
  $("#timeline").innerHTML = (D.timeline || []).filter(function (t) { return !/vivaldi/i.test(t.title); }).map(function (t) {
    return '<li class="' + (t.now ? "now" : "") + '"><time>' + esc(t.when) + "</time><h4>" + esc(t.title) + "</h4><p>" + esc(t.detail) + "</p></li>";
  }).join("");
  $$(".cv-link").forEach(function (a) { a.href = D.cvPdf; });

  /* ---------- services ---------- */
  var SVC = [
    { t: "Front end", d: "Hand-built HTML, CSS & JavaScript — accessible, fast, responsive. Next.js when the project needs it." },
    { t: "E‑commerce", d: "Custom Shopify OS 2.0 themes in Liquid, from brand to cart. 26 shipped versions on alanbirth.com." },
    { t: "Motion & WebGL", d: "Scroll choreography, micro-interactions and real-time shaders — like the prism on this page." },
    { t: "Systems", d: "Automation, data pipelines and knowledge systems: hooks, scripts, Git-versioned everything." },
    { t: "AI tooling", d: "Claude Code skills, plugins and agents; AI features that cite their sources." }
  ];
  $("#svc").innerHTML = SVC.map(function (s, i) {
    return '<li class="rv"><div class="in"><span class="n">' + pad(i + 1) + "</span><h3>" + esc(s.t) + "</h3><p>" + esc(s.d) + "</p></div></li>";
  }).join("");
  var words = [];
  (D.stack || []).forEach(function (g) { g.items.forEach(function (it) { if (!/—/.test(it.name)) words.push(it.name); }); });
  var line = words.map(function (w) { return "<span>" + esc(w) + "</span>"; }).join("");
  $("#marquee").innerHTML = line + line;

  /* ---------- contact + footer ---------- */
  var mail = D.contact && D.contact.email;
  if (mail) { $("#mail").textContent = mail; $("#mail").href = "mailto:" + mail; }
  $("#copyMail").addEventListener("click", function () {
    var done = function () { toast("Email copied"); };
    if (navigator.clipboard) navigator.clipboard.writeText(mail).then(done, function () { location.href = "mailto:" + mail; });
    else location.href = "mailto:" + mail;
  });
  $("#socials").innerHTML = "<span>Elsewhere</span>" + (D.contact.links || []).map(function (l) {
    return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + " ↗</a>";
  }).join("") + '<a class="cv-link" href="' + esc(D.cvPdf) + '" download>CV (PDF) ↓</a>';
  $("#year").textContent = new Date().getFullYear();
  $(".ftr__word").innerHTML = "BIZAZA".split("").map(function (c) { return "<span>" + c + "</span>"; }).join("");

  var tt;
  function toast(msg) {
    var t = $("#toast"); t.textContent = msg; t.classList.add("on");
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("on"); }, 1800);
  }

  /* ---------- clock (Budapest) ---------- */
  var clocks = $$(".js-clock");
  function tick() {
    var s;
    try { s = new Date().toLocaleTimeString("en-GB", { timeZone: D.timezone, hour12: false }); }
    catch (e) { var n = new Date(); s = pad(n.getHours()) + ":" + pad(n.getMinutes()) + ":" + pad(n.getSeconds()); }
    clocks.forEach(function (c) { c.textContent = s; });
  }
  tick(); setInterval(tick, 1000);

  /* ---------- mobile menu ---------- */
  var menu = $("#menu"), mb = $("#menuBtn");
  function setMenu(open) {
    menu.hidden = !open; mb.setAttribute("aria-expanded", open); mb.textContent = open ? "Close" : "Menu";
    document.body.style.overflow = open ? "hidden" : "";
  }
  mb.addEventListener("click", function () { setMenu(menu.hidden); });
  $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) setMenu(false); });

  /* ---------- reveals ---------- */
  $$(".sec-head, .studio__cols .col, .about__mission, .about__text, .timeline, .contact__big, .contact__mail, .index").forEach(function (el) { el.classList.add("rv"); });
  if ("IntersectionObserver" in window && !calm && !shot) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    $$(".rv").forEach(function (el) { io.observe(el); });
  } else {
    $$(".rv").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* count-up for the stats */
  function countUp(el) {
    var to = +el.getAttribute("data-count"), small = el.querySelector("small"), t0 = performance.now();
    if (!isFinite(to) || calm || shot) return;
    (function f(t) {
      var k = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - k, 4);
      el.firstChild.nodeValue = Math.round(to * e);
      if (k < 1) requestAnimationFrame(f);
    })(t0);
    void small;
  }
  if ("IntersectionObserver" in window) {
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); co.unobserve(e.target); } });
    }, { threshold: .6 });
    $$(".stat b").forEach(function (b) { co.observe(b); });
  }

  /* ---------- scroll: statement fill, rail + nav state ---------- */
  var secs = ["top", "works", "about", "services", "contact"].map(function (id) { return document.getElementById(id); });
  var railLinks = $$(".rail a"), navLinks = $$(".hdr__nav a");
  var ticking = false;
  function onScroll() {
    ticking = false;
    var vh = innerHeight;
    // statement: words light up between 85% and 35% of the viewport
    if (!calm && !shot) {
      var r = st.getBoundingClientRect();
      var k = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .5)));
      var n = Math.round(k * stWords.length);
      for (var i = 0; i < stWords.length; i++) stWords[i].classList.toggle("on", i < n);
    }
    // active section
    var cur = "top";
    secs.forEach(function (s) { if (s && s.getBoundingClientRect().top < vh * .45) cur = s.id; });
    if (document.getElementById("studio").getBoundingClientRect().top < vh * .45 && cur === "top") cur = "top";
    railLinks.forEach(function (a) { a.classList.toggle("is-on", a.getAttribute("data-rail") === cur); });
    navLinks.forEach(function (a) { a.classList.toggle("is-on", a.getAttribute("data-nav") === cur); });
    root.style.setProperty("--scroll", Math.min(1, scrollY / vh).toFixed(3));
  }
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ---------- loader -> hero intro ---------- */
  var hero = $(".hero"), loader = $("#loader");
  function intro() { hero.classList.add("is-in"); }
  var seen = false;
  try { seen = sessionStorage.getItem("v4-seen") === "1"; sessionStorage.setItem("v4-seen", "1"); } catch (e) {}
  if (calm || shot || seen || !loader) {
    root.classList.add("no-loader"); intro();
  } else {
    var cnt = $("#loaderCount"), bar = $("#loaderBar"), t0 = performance.now(), dur = 1300, gone = false;
    var finish = function () { if (gone) return; gone = true; loader.classList.add("is-done"); setTimeout(intro, 250); };
    setTimeout(finish, 2600); // never let the loader hang (background tabs throttle rAF)
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      cnt.textContent = ("00" + Math.round(e * 100)).slice(-3);
      bar.style.width = (e * 100) + "%";
      if (k < 1) requestAnimationFrame(step);
      else setTimeout(finish, 160);
    })(t0);
  }
})();
