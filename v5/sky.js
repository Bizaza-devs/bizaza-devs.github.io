/* ============================================================
   v5 sky — the theme follows the visitor's time of day
   (night 21–5, dawn 5–8, day 8–17, dusk 17–21), like flyshare.design.
   The header button pins Day or Night, or goes back to Auto.
   ============================================================ */
(function () {
  "use strict";
  var root = document.documentElement, btn = document.getElementById("skyBtn");
  var ICON = { night: "☾", dawn: "◐", day: "☀", dusk: "◑" };
  function hours() { var n = new Date(); return n.getHours() + n.getMinutes() / 60; }
  function autoPhase() { var h = hours(); return h >= 21 || h < 5 ? "night" : h < 8 ? "dawn" : h < 17 ? "day" : "dusk"; }
  function mode() { return root.getAttribute("data-sky-mode") || "auto"; }
  function apply(m) {
    root.setAttribute("data-sky-mode", m);
    var ph = m === "auto" ? autoPhase() : m;
    var changed = root.getAttribute("data-sky") !== ph;
    root.setAttribute("data-sky", ph);
    try { if (m === "auto") localStorage.removeItem("sky"); else localStorage.setItem("sky", m); } catch (e) {}
    var cap = ph.charAt(0).toUpperCase() + ph.slice(1);
    if (btn) { btn.textContent = ICON[ph] + " " + cap + (m === "auto" ? " · Auto" : ""); btn.setAttribute("aria-label", "Colour theme: " + cap + (m === "auto" ? ", follows your time of day" : ", pinned") + ". Click to change."); }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", getComputedStyle(root).getPropertyValue("--bg").trim() || "#18191b");
    if (changed) dispatchEvent(new Event("skychange"));
  }
  if (btn) btn.addEventListener("click", function () { var m = mode(); apply(m === "auto" ? "day" : m === "day" ? "night" : "auto"); });
  apply(mode());
  // follow the clock while the page stays open
  setInterval(function () { if (mode() === "auto") apply("auto"); }, 60000);
})();
