/* ============================================================
   v5 signal — one fragment shader, no libraries.
   Domain-warped noise drawn as contour bands. The pointer bends
   the field, a click melts it. Three channels:
   01 Thermal (iridescent), 02 Smoke (mono), 03 Signal (brand red).
   ============================================================ */
(function () {
  "use strict";
  var canvas = document.getElementById("gl");
  if (!canvas) return;
  var root = document.documentElement;
  var still = root.classList.contains("calm") || root.classList.contains("shot");
  var gl = canvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: still });
  if (!gl) return;

  var FS = [
    "precision highp float;",
    "uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform float uMelt;uniform float uMode;uniform float uScroll;uniform vec2 uSeed;uniform float uBands;uniform float uHue;uniform float uWarp;uniform float uZoom;",
    "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);",
    " return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}",
    "float field(vec2 p,float t){",
    " vec2 q=vec2(fbm(p+vec2(0.,t*.05)),fbm(p+vec2(5.2,1.3)-t*.045));",
    " vec2 r=vec2(fbm(p+uWarp*q+vec2(1.7,9.2)+t*.03),fbm(p+uWarp*q+vec2(8.3,2.8)));",
    " return clamp((fbm(p+uWarp*.9*r)-.18)/.62,0.,1.);}",
    "float BANDS;float lineOf(float v){float g=v*BANDS;float w=max(fwidth(g),.001);float d=abs(fract(g-.5)-.5);return 1.-smoothstep(w*.7,w*1.9,d);}",
    "vec3 pal(float t){return .5+.5*cos(6.2831*(t+vec3(0.,.33,.67)));}",
    "void main(){",
    " vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;",
    " float t=uTime;",
    " vec2 m=(uMouse-.5)*vec2(uRes.x/uRes.y,-1.);",
    // bend: pull the field toward the pointer
    " vec2 d=uv-m;float fall=exp(-dot(d,d)*5.);",
    " float tall=clamp(uRes.y/uRes.x-1.,0.,1.5);",
    " BANDS=uBands/(1.+tall*.8);",
    " vec2 p=(uv*1.05*(1.+tall*.9)+vec2(.35,.1))*uZoom+uSeed-d*fall*.7;",
    // melt: drip down and swirl after a click
    " p.y+=uMelt*(.6+.6*fbm(uv*3.+t))*(.4+uv.y*.3);p+=uMelt*.25*vec2(sin(uv.y*9.+t*3.),0.);",
    " p.y+=uScroll*.8;",
    " float f=field(p,t);",
    " float line=lineOf(f);",
    " vec3 col;",
    " if(uMode<.5){",
    // thermal: white bands with chromatic fringes on black
    "  float fr=field(p+vec2(.007,.002),t),fb=field(p-vec2(.007,.002),t);",
    "  float mask=smoothstep(.04,.3,f);",
    "  vec3 iri=pal(f*2.6+t*.04+uHue);",
    "  col=vec3(lineOf(fr),line,lineOf(fb))*mask;",
    "  col=mix(col,col*iri*1.7,.5*smoothstep(.45,.75,f));",
    "  col+=iri*.42*pow(smoothstep(.45,1.,f),2.);",
    " }else if(uMode<1.5){",
    // smoke: soft grey bands
    "  float s=smoothstep(.3,.85,f);col=vec3(mix(.02,.8,pow(s,1.5)))+line*.05;",
    " }else if(uMode<2.5){",
    // signal: brand red + white on black
    "  col=vec3(.88,.14,.1)*line*smoothstep(.3,.55,f)+vec3(1.)*line*smoothstep(.62,.8,f);",
    " }else if(uMode<3.5){",
    // ink: clean white contour lines only
    "  col=vec3(.92)*line*smoothstep(.05,.3,f)+vec3(.06)*smoothstep(.5,1.,f);",
    " }else{",
    // bone: dark lines on paper, iridescent where the field peaks
    "  vec3 paper=vec3(.91,.9,.87);col=mix(paper,vec3(.08),line*smoothstep(.05,.3,f));",
    "  col=mix(col,pal(f*2.+uHue)*.9,line*.6*smoothstep(.55,.9,f));",
    " }",
    " if(uMode<3.5)col*=1.-.4*dot(uv*.8,uv*.8);",
    " col+=(hash(gl_FragCoord.xy+fract(t)*91.7)-.5)*.07;",
    " col*=1.-uScroll*.6;",
    " gl_FragColor=vec4(col,1.);",
    "}"
  ].join("\n");

  var ext = gl.getExtension("OES_standard_derivatives");
  if (ext) FS = "#extension GL_OES_standard_derivatives : enable\n" + FS;
  else FS = FS.replace("max(fwidth(g),.001)", ".08");

  function sh(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  var vs = sh(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {}; ["uRes", "uTime", "uMouse", "uMelt", "uMode", "uScroll", "uSeed", "uBands", "uHue", "uWarp", "uZoom"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });

  var scale = 1;
  function size() {
    var dpr = Math.min(devicePixelRatio || 1, 1.5), w = canvas.clientWidth, h = canvas.clientHeight;
    var px = w * h * dpr * dpr, max = 9e5;
    scale = px > max ? dpr * Math.sqrt(max / px) : dpr;
    canvas.width = Math.max(1, Math.round(w * scale)); canvas.height = Math.max(1, Math.round(h * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  size();

  /* channels */
  var CH = ["Thermal", "Smoke", "Signal", "Ink", "Bone"], mode = 0;
  // every visit is a new signal: random channel, seed, density, hue, warp and zoom
  var R = Math.random, P = { seed: [R() * 40 - 20, R() * 40 - 20], bands: 16 + R() * 18, hue: R(), warp: 1.5 + R() * 1.3, zoom: .75 + R() * .7 };
  var seedTag = document.getElementById("hudSeed");
  if (seedTag) seedTag.textContent = (R() * 0xffff | 0).toString(16).toUpperCase().padStart(4, "0");
  var chanNo = document.getElementById("chanNo"), chanName = document.getElementById("chanName");
  function setMode(n) { mode = (n + CH.length) % CH.length; chanNo.textContent = "0" + (mode + 1); chanName.textContent = CH[mode]; canvas.parentNode.classList.toggle("is-light", CH[mode] === "Bone"); if (still) draw(); }
  setMode(Math.random() * CH.length | 0);
  document.getElementById("chanUp").addEventListener("click", function (e) { e.stopPropagation(); setMode(mode + 1); });
  document.getElementById("chanDown").addEventListener("click", function (e) { e.stopPropagation(); setMode(mode - 1); });

  /* pointer: bend + melt */
  var mx = .5, my = .5, tx = .5, ty = .5, melt = 0, meltT = 0;
  var sig = canvas.parentNode;
  sig.addEventListener("pointermove", function (e) { var r = sig.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; }, { passive: true });
  sig.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; meltT = 1; });

  var hud = { tx: document.getElementById("hudTx"), ty: document.getElementById("hudTy"), cook: document.getElementById("hudCook"), fps: document.getElementById("hudFps") };
  var T = 6;
  function draw() {
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, T);
    gl.uniform2f(U.uMouse, mx, my);
    gl.uniform1f(U.uMelt, melt);
    gl.uniform1f(U.uMode, mode);
    gl.uniform1f(U.uScroll, Math.min(1, scrollY / innerHeight));
    gl.uniform2f(U.uSeed, P.seed[0], P.seed[1]);
    gl.uniform1f(U.uBands, P.bands);
    gl.uniform1f(U.uHue, P.hue);
    gl.uniform1f(U.uWarp, P.warp);
    gl.uniform1f(U.uZoom, P.zoom);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  addEventListener("resize", function () { size(); if (still) draw(); });
  if (still) { draw(); return; }

  var visible = true, raf = 0, last = performance.now(), frames = 0, fpsT = last, cookAvg = 0, slow = 0;
  function loop(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    var dt = Math.min(50, now - last); last = now;
    T += dt / 1000;
    mx += (tx - mx) * .08; my += (ty - my) * .08;
    melt += (meltT - melt) * .08; meltT *= .965;
    var c0 = performance.now();
    draw();
    cookAvg = cookAvg * .9 + (performance.now() - c0) * .1;
    frames++;
    if (now - fpsT > 500) {
      hud.fps.textContent = Math.round(frames * 1000 / (now - fpsT)); frames = 0; fpsT = now;
      hud.tx.textContent = mx.toFixed(3); hud.ty.textContent = my.toFixed(3); hud.cook.textContent = cookAvg.toFixed(1);
    }
    if (dt > 34 && ++slow > 60 && scale > .45) { slow = -1e9; canvas.width = canvas.clientWidth * .45 | 0; canvas.height = canvas.clientHeight * .45 | 0; gl.viewport(0, 0, canvas.width, canvas.height); }
    raf = requestAnimationFrame(loop);
  }
  function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); }).observe(canvas);
  document.addEventListener("visibilitychange", start);
  start();
})();
