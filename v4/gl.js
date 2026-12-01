/* ============================================================
   v4 hero — one fragment shader, no libraries.
   A raymarched glass prism refracting a slow, grainy smoke field.
   Renders at reduced resolution, pauses when the hero is off-screen,
   draws a single still frame for reduced motion / screenshots.
   ============================================================ */
(function () {
  "use strict";
  var canvas = document.getElementById("gl");
  if (!canvas) return;
  var root = document.documentElement;
  var still = root.classList.contains("calm") || root.classList.contains("shot");
  var gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: still });
  if (!gl) return; // the hero keeps its CSS gradient

  var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FS = [
    "precision highp float;",
    "uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform float uScroll;",
    "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);",
    " return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}",
    // smoky band field, 0..1
    "float field(vec2 p,float t){",
    " vec2 q=vec2(fbm(p+vec2(0.,t*.06)),fbm(p+vec2(5.2,1.3)-t*.05));",
    " vec2 r=vec2(fbm(p+3.*q+vec2(1.7,9.2)+t*.035),fbm(p+3.*q+vec2(8.3,2.8)));",
    " return smoothstep(.2,.86,fbm(p+2.6*r));}",
    "vec3 shade(float f){vec3 a=vec3(.03),b=vec3(.86,.85,.82);return mix(a,b,pow(f,1.45));}",
    // triangular prism SDF
    "float sdTri(vec3 p,vec2 h){vec3 q=abs(p);return max(q.z-h.y,max(q.x*.866025+p.y*.5,-p.y)-h.x*.5);}",
    "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}",
    "vec3 tf(vec3 p){p.xz*=rot(uTime*.22+uMouse.x*.9);p.yz*=rot(.25+uMouse.y*.5);p.xy*=rot(sin(uTime*.17)*.12);return p;}",
    "float map(vec3 p){return sdTri(tf(p),vec2(1.08,.34))-.03;}",
    "vec3 nrm(vec3 p){vec2 e=vec2(.0015,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}",
    "void main(){",
    " vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;",
    " float t=uTime;",
    " vec2 bp=uv*1.35+vec2(0.,uScroll*.6);",
    " float f=field(bp,t);",
    " vec3 col=shade(f);",
    // prism, shifted right on wide screens and up a bit
    " float wide=clamp((uRes.x/uRes.y-1.)*.9,0.,.55);",
    " float tall=clamp(1.-uRes.x/uRes.y,0.,.6);",
    " vec3 ro=vec3(-wide,-.22+tall*.9+uScroll*.9,-5.-tall*7.);vec3 rd=normalize(vec3(uv,1.75));",
    " float d=0.,h;bool hit=false;",
    " for(int i=0;i<64;i++){h=map(ro+rd*d);if(h<.001){hit=true;break;}d+=h;if(d>9.)break;}",
    " if(hit){",
    "  vec3 p=ro+rd*d,n=nrm(p);",
    "  float fr=pow(1.-abs(dot(rd,n)),2.4);",
    "  vec3 r1=refract(rd,n,1./1.42),r2=refract(rd,n,1./1.48),r3=refract(rd,n,1./1.55);",
    "  vec2 o=p.xy*.6+vec2(2.3,-1.1);",
    "  vec3 g=vec3(field(bp*.8+o+r1.xy*1.6,t),field(bp*.8+o+r2.xy*1.6,t),field(bp*.8+o+r3.xy*1.6,t));",
    "  vec3 inside=mix(vec3(.10),vec3(1.,.98,.95),pow(g,vec3(.85)));",
    "  inside*=vec3(1.,.96,.95);",
    "  vec3 L=normalize(vec3(-.5,.8,-.6));",
    "  float sp=pow(max(dot(reflect(rd,n),L),0.),40.);",
    "  float rim=smoothstep(.55,1.,fr);",
    "  vec3 glass=inside*.92+vec3(sp)*1.2+vec3(.88,.14,.1)*rim*.35+vec3(rim*.25);",
    "  col=mix(col,glass,.96);",
    " }",
    // vignette + grain
    " col*=1.-.55*dot(uv*.85,uv*.85);",
    " col+=(hash(gl_FragCoord.xy+fract(t)*91.7)-.5)*.09;",
    " col*=1.-uScroll*.55;",
    " gl_FragColor=vec4(col,1.);",
    "}"
  ].join("\n");

  function sh(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {}; ["uRes", "uTime", "uMouse", "uScroll"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });

  // render scale: keep the pixel count sane (the grain hides the upscale)
  var scale = 1;
  function size() {
    var dpr = Math.min(devicePixelRatio || 1, 1.5);
    var w = canvas.clientWidth, h = canvas.clientHeight;
    var px = w * h * dpr * dpr, max = 1.1e6;
    scale = px > max ? dpr * Math.sqrt(max / px) : dpr;
    canvas.width = Math.max(1, Math.round(w * scale)); canvas.height = Math.max(1, Math.round(h * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  size();
  addEventListener("resize", function () { size(); if (still) draw(14.3); });

  var mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener("pointermove", function (e) { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  function draw(t) {
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, t);
    gl.uniform2f(U.uMouse, mx, my);
    gl.uniform1f(U.uScroll, Math.min(1, scrollY / innerHeight));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  if (still) { draw(14.3); return; }

  var visible = true, raf = 0, t0 = performance.now(), slow = 0, last = t0;
  function loop(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    draw(14.3 + (now - t0) / 1000);
    // if frames are slow, drop the resolution once
    var dt = now - last; last = now;
    if (dt > 34) { if (++slow > 40 && scale > .5) { scale = 0; var w = canvas.clientWidth, h = canvas.clientHeight; canvas.width = w * .5 | 0; canvas.height = h * .5 | 0; gl.viewport(0, 0, canvas.width, canvas.height); slow = -1e9; } }
    raf = requestAnimationFrame(loop);
  }
  function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); }, { threshold: 0 }).observe(canvas);
  }
  document.addEventListener("visibilitychange", start);
  start();
})();
