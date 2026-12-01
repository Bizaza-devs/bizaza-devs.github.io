/* ============================================================
   v5 Lab — registry. Every experiment file calls LAB.add({...}).
   Contract:
     LAB.add({ id, name, hint, make: function (a) { return exp; } })
     a   = { cv, ctx, w, h, mx, my, down, dpr }   (CSS px; mx/my = -1 when the pointer is outside)
           ctx is already scaled by dpr, so draw in CSS pixels.
     exp = { frame(t) required (t = seconds), resize(), down(), up(), move() optional }
   Rules: 2D canvas only, no libraries, no network, no camera/mic,
   black background, palette #e9e8e4 (ink) + #e1251b (red) + greys.
   ============================================================ */
window.LAB = window.LAB || { list: [], add: function (def) { this.list.push(def); } };
