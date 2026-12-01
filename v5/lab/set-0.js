/* v5 Lab — set 0: the original three (ASCII, Murmuration, Draw) */
(function () {
  "use strict";
  /* 01 — ASCII: a moving plasma drawn with characters; the pointer is a light */
  function ascii(a) {
    var RAMP = " .,:-=+*#%@", cell = 11;
    return {
      frame: function (t) {
        var c = a.ctx, cols = Math.ceil(a.w / (cell * .62)), rows = Math.ceil(a.h / cell);
        c.fillStyle = "#000"; c.fillRect(0, 0, a.w, a.h);
        c.font = "500 " + cell + "px 'Geist Mono', monospace"; c.textBaseline = "top";
        for (var y = 0; y < rows; y++) {
          for (var x = 0; x < cols; x++) {
            var u = x / cols, v = y / rows;
            var p = Math.sin(u * 7 + t) + Math.sin(v * 9 - t * 1.3) + Math.sin((u + v) * 6 + t * .7) + Math.sin(Math.hypot(u - .5, v - .5) * 14 - t * 2);
            var b = (p + 4) / 8;
            if (a.mx >= 0) { var dx = x * cell * .62 - a.mx, dy = y * cell - a.my; b += Math.exp(-(dx * dx + dy * dy) / 2600) * .9; }
            b = Math.max(0, Math.min(.999, b * b * 1.15));
            var ch = RAMP[(b * RAMP.length) | 0];
            if (ch === " ") continue;
            c.fillStyle = b > .82 ? "#e1251b" : "rgba(233,232,228," + (.25 + b * .75).toFixed(2) + ")";
            c.fillText(ch, x * cell * .62, y * cell);
          }
        }
      }
    };
  }

  /* 02 — Murmuration: particles flock into "ZB"; the pointer pushes, a click scatters */
  function flock(a) {
    var P = [], N = 0;
    function targets() {
      var w = Math.round(a.w), h = Math.round(a.h); if (!w || !h) return [];
      var off = document.createElement("canvas"); off.width = w; off.height = h;
      var o = off.getContext("2d"); o.fillStyle = "#fff"; o.textAlign = "center"; o.textBaseline = "middle";
      o.font = "900 " + Math.min(w * .42, h * .5) + "px 'Archivo', Arial, sans-serif"; o.fillText("ZB", w / 2, h * .46);
      var d = o.getImageData(0, 0, w, h).data, pts = [], step = Math.max(4, Math.round(w / 70));
      for (var y = 0; y < h; y += step) for (var x = 0; x < w; x += step) if (d[(y * w + x) * 4 + 3] > 128) pts.push([x, y]);
      return pts;
    }
    return {
      resize: function () {
        var t = targets(); N = t.length;
        P = t.map(function (p) { return { x: Math.random() * a.w, y: Math.random() * a.h, vx: 0, vy: 0, tx: p[0], ty: p[1] }; });
      },
      down: function () { P.forEach(function (p) { p.vx += (Math.random() - .5) * 26; p.vy += (Math.random() - .5) * 26; }); },
      frame: function (t) {
        var c = a.ctx; c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(0, 0, a.w, a.h);
        for (var i = 0; i < N; i++) {
          var p = P[i];
          var wob = Math.sin(t * 1.4 + i * .37) * 2;
          p.vx += (p.tx + wob - p.x) * .02; p.vy += (p.ty + Math.cos(t + i) * 2 - p.y) * .02;
          if (a.mx >= 0) { var dx = p.x - a.mx, dy = p.y - a.my, d2 = dx * dx + dy * dy; if (d2 < 4200) { var f = (4200 - d2) / 4200 * 2.4; p.vx += dx / Math.sqrt(d2 + 1) * f; p.vy += dy / Math.sqrt(d2 + 1) * f; } }
          p.vx *= .9; p.vy *= .9; p.x += p.vx; p.y += p.vy;
          var sp = Math.min(1, Math.hypot(p.vx, p.vy) / 6);
          c.fillStyle = sp > .5 ? "#e1251b" : "#e9e8e4";
          c.fillRect(p.x, p.y, 1.8, 1.8);
        }
      }
    };
  }

  /* 03 — Draw: speed sets the width, everything fades */
  function draw(a) {
    var lx = -1, ly = -1, hue = 0;
    return {
      down: function () { lx = a.mx; ly = a.my; },
      up: function () { lx = ly = -1; },
      move: function () {
        if (!a.down || lx < 0) return;
        var c = a.ctx, sp = Math.hypot(a.mx - lx, a.my - ly);
        c.strokeStyle = sp > 22 ? "#e1251b" : "#e9e8e4"; c.lineCap = "round";
        c.lineWidth = Math.max(1, 14 - sp * .35);
        c.beginPath(); c.moveTo(lx, ly); c.lineTo(a.mx, a.my); c.stroke();
        lx = a.mx; ly = a.my; hue++;
      },
      frame: function (t) {
        var c = a.ctx; c.fillStyle = "rgba(0,0,0,.035)"; c.fillRect(0, 0, a.w, a.h);
        if (!a.down && a.mx < 0) { // idle: draw a slow lissajous so the tile is never empty
          var x = a.w / 2 + Math.sin(t * .9) * a.w * .32, y = a.h / 2 + Math.sin(t * 1.3) * a.h * .3;
          c.fillStyle = "#e9e8e4"; c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill();
        }
      }
    };
  }


  LAB.add({ id: "ascii", name: "ASCII", hint: "Move over it", make: ascii });
  LAB.add({ id: "murmuration", name: "Murmuration", hint: "Click to scatter", make: flock });
  LAB.add({ id: "draw", name: "Draw", hint: "Drag to draw", make: draw });
})();
