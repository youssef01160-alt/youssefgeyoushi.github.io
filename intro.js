// Opening: the visitor's name card and a wipe line. Dragging the line (or pressing it) opens the
// real site behind it, the way a compositor wipes between two versions of a shot.
(function () {
  const root = document.getElementById('intro');
  const canvas = root.querySelector('canvas');
  const face = root.querySelector('.intro-face');
  const enter = root.querySelector('.intro-enter');
  const site = [document.querySelector('.nav'), document.querySelector('main'), document.querySelector('.footer'), document.querySelector('.wa-float')];
  const WRITE = 1.5; // seconds the smoke takes to write the name
  const REST = .8; // where the line waits, as a share of the width
  const COLORS = [[1, .3, .1], [.42, .26, 1], [.08, .72, .62]]; // compositing, AI, editing

  const VERT = `#version 300 es
  in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  const HEAD = `#version 300 es
  precision highp float;precision highp sampler2D;in vec2 v;out vec4 o;uniform vec2 px;uniform sampler2D a,b;`;
  const SHADERS = {
    splat: `uniform vec2 at,dir;uniform vec3 color;uniform float r,ar;
      void main(){vec2 d=v-at;d.x*=ar;float s=length(dir)>0.?dot(d,dir):0.;d-=dir*clamp(s,-.03,.0);
      o=vec4(texture(a,v).xyz+color*exp(-dot(d,d)/r),1.);}`,
    advect: `uniform float dt,fade;uniform vec2 cell;
      void main(){vec2 c=v-dt*texture(b,v).xy*cell;o=vec4(texture(a,c).xyz/(1.+fade*dt),1.);}`,
    curl: `void main(){float l=texture(a,v-vec2(px.x,0.)).y,r=texture(a,v+vec2(px.x,0.)).y,t=texture(a,v+vec2(0.,px.y)).x,d=texture(a,v-vec2(0.,px.y)).x;o=vec4(.5*(r-l-t+d),0.,0.,1.);}`,
    swirl: `uniform float dt,k;
      void main(){float l=texture(b,v-vec2(px.x,0.)).x,r=texture(b,v+vec2(px.x,0.)).x,t=texture(b,v+vec2(0.,px.y)).x,d=texture(b,v-vec2(0.,px.y)).x,c=texture(b,v).x;
      vec2 f=.5*vec2(abs(t)-abs(d),abs(r)-abs(l));f/=length(f)+1e-4;f*=k*c*vec2(1.,-1.);
      vec2 u=texture(a,v).xy+f*dt;o=vec4(clamp(u,-900.,900.),0.,1.);}`,
    diverge: `void main(){float l=texture(a,v-vec2(px.x,0.)).x,r=texture(a,v+vec2(px.x,0.)).x,t=texture(a,v+vec2(0.,px.y)).y,d=texture(a,v-vec2(0.,px.y)).y;
      vec2 c=texture(a,v).xy;if(v.x<px.x)l=-c.x;if(v.x>1.-px.x)r=-c.x;if(v.y>1.-px.y)t=-c.y;if(v.y<px.y)d=-c.y;o=vec4(.5*(r-l+t-d),0.,0.,1.);}`,
    pressure: `void main(){float l=texture(a,v-vec2(px.x,0.)).x,r=texture(a,v+vec2(px.x,0.)).x,t=texture(a,v+vec2(0.,px.y)).x,d=texture(a,v-vec2(0.,px.y)).x;o=vec4((l+r+t+d-texture(b,v).x)*.25,0.,0.,1.);}`,
    project: `void main(){float l=texture(b,v-vec2(px.x,0.)).x,r=texture(b,v+vec2(px.x,0.)).x,t=texture(b,v+vec2(0.,px.y)).x,d=texture(b,v-vec2(0.,px.y)).x;o=vec4(texture(a,v).xy-.5*vec2(r-l,t-d),0.,1.);}`,
    // the letters themselves give off smoke, and lift it
    emit: `uniform float time,front,amt,vel;uniform vec3 c0,c1,c2;
      float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec4 q=texture(a,v);float m=texture(b,v).r;
      float w=n(v*vec2(9.,5.)+vec2(0.,-time*.5)),hot=exp(-pow((v.x-front)*16.,2.)),on=step(v.x,front);
      float e=m*(hot*7.+on*smoothstep(.45,.95,w))*amt;
      vec3 c=v.x<.5?mix(c0,c1,smoothstep(.2,.5,v.x)):mix(c1,c2,smoothstep(.5,.8,v.x));
      o=vel>.5?vec4(q.xy+vec2((n(v*11.+time)-.5)*60.,95.)*e,0.,1.):vec4(q.xyz+c*e,1.);}`,
    show: `uniform float front;
      void main(){vec3 c=texture(a,v).rgb;
      float l=length(texture(a,v-vec2(px.x,0.)).rgb),r=length(texture(a,v+vec2(px.x,0.)).rgb),t=length(texture(a,v+vec2(0.,px.y)).rgb),d=length(texture(a,v-vec2(0.,px.y)).rgb);
      vec3 nn=normalize(vec3(l-r,d-t,.22));c*=.55+.6*clamp(dot(nn,normalize(vec3(-.3,.6,.7))),0.,1.);
      float k=max(max(c.r,c.g),max(c.b,1e-4));c*=(1.-exp(-k*2.2))/k;
      float m=texture(b,v).r*smoothstep(front+.004,front-.012,v.x);
      float veil=clamp(dot(c,vec3(.45)),0.,.5);
      vec3 bg=vec3(.043,.043,.059);
      vec3 x=bg+c*(1.-bg);x=mix(x,mix(vec3(.96,.95,.93),x+.35,veil),m);
      x+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/255.;
      o=vec4(x,1.);}`
  };

  let gl, prog = {}, vel, dye, prs, div, crl, mask, small;
  let raf = 0, last = 0, clock = 0, open = false, ready = false, W = 0, H = 0;
  const wipe = { x: 1, v: 0, drag: null, going: false };
  const ptr = { x: .5, y: .5, px: .5, py: .5, moved: false, any: false };
  const bursts = [];

  function program(src) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + src]].forEach(([t, s]) => {
      const sh = gl.createShader(t);
      gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    });
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    const u = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  }
  function target(w, h, filter) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('no float targets');
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb, w, h };
  }
  const pair = (w, h, f) => ({ r: target(w, h, f), w: target(w, h, f), swap() { [this.r, this.w] = [this.w, this.r]; } });
  const drop = t => { if (!t) return; (t.r ? [t.r, t.w] : [t]).forEach(x => { gl.deleteTexture(x.tex); gl.deleteFramebuffer(x.fb); }); };

  function setup() {
    gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return false;
    gl.getExtension('OES_texture_float_linear');
    try { for (const k in SHADERS) prog[k] = program(SHADERS[k]); } catch (e) { return false; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    mask = gl.createTexture();
    return true;
  }

  function drawName() {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = canvas.width; c.height = canvas.height;
    const lines = W / H < 1.2 ? ['Youssef', 'Geyoushi'] : ['Youssef Geyoushi'];
    let size = 200;
    const font = s => '700 ' + s + 'px "Space Grotesk", Arial, sans-serif';
    if ('letterSpacing' in x) x.letterSpacing = '-0.03em';
    x.font = font(size);
    size *= c.width * REST * .86 / Math.max(...lines.map(l => x.measureText(l).width));
    x.font = font(size);
    if ('letterSpacing' in x) x.letterSpacing = -.03 * size + 'px';
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const mid = c.height * .45;
    lines.forEach((l, i) => x.fillText(l, c.width * REST / 2, mid + (i - (lines.length - 1) / 2) * size * .98));
    root.style.setProperty('--below', (mid + lines.length * size * .5) / c.height * 100 + '%');
    gl.bindTexture(gl.TEXTURE_2D, mask);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
  }
  function resize() {
    W = root.clientWidth; H = root.clientHeight;
    small = Math.min(W, H) < 600;
    const d = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.5);
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    const fit = n => (W > H ? [Math.round(n * W / H), n] : [n, Math.round(n * H / W)]);
    [vel, dye, prs, div, crl].forEach(drop);
    const s = fit(small ? 112 : 144), q = fit(small ? 420 : 640);
    vel = pair(s[0], s[1], gl.LINEAR); prs = pair(s[0], s[1], gl.NEAREST);
    div = target(s[0], s[1], gl.NEAREST); crl = target(s[0], s[1], gl.NEAREST);
    dye = pair(q[0], q[1], gl.LINEAR);
    drawName();
  }

  function pass(name, to, a, b, set) {
    const { p, u } = prog[name];
    gl.useProgram(p);
    [a, b].forEach((t, i) => { if (!t) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.tex || t); });
    if (u.a) gl.uniform1i(u.a, 0);
    if (u.b) gl.uniform1i(u.b, 1);
    if (u.px) gl.uniform2f(u.px, 1 / (a.w || canvas.width), 1 / (a.h || canvas.height));
    for (const k in set) { const v = set[k]; if (!u[k]) continue; if (Array.isArray(v)) gl['uniform' + v.length + 'fv'](u[k], v); else gl.uniform1f(u[k], v); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null);
    gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const tint = x => (x < .5 ? mix3(COLORS[0], COLORS[1], Math.max(0, (x - .2) / .3)) : mix3(COLORS[1], COLORS[2], Math.min(1, (x - .5) / .3)));
  function splat(x, y, dx, dy, color, r) {
    const base = { at: [x, y], ar: W / H, r, dir: [0, 0] };
    pass('splat', vel.w, vel.r, null, { ...base, color: [dx, dy, 0] }); vel.swap();
    pass('splat', dye.w, dye.r, null, { ...base, color }); dye.swap();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(1 / 30, (now - last) / 1000 || 0); last = now; clock += dt;
    slide(dt);
    const t = Math.max(0, clock - .15) / WRITE;
    const front = -.02 + 1.06 * Math.min(1, t * t * (3 - 2 * Math.min(1, t)) + (t > 1 ? 1 : 0));
    const written = t >= 1;
    if (written && !root.classList.contains('done')) { root.classList.add('done'); }

    if (ptr.moved) {
      ptr.moved = false;
      const dx = (ptr.x - ptr.px) * W / H, dy = ptr.y - ptr.py, n = Math.min(6, 1 + Math.floor(Math.hypot(dx, dy) * 30));
      const c = tint(ptr.x).map(v => v * Math.min(.5, .08 + Math.hypot(dx, dy) * 6) / Math.sqrt(n));
      for (let i = 1; i <= n; i++) splat(ptr.px + (ptr.x - ptr.px) * i / n, ptr.py + (ptr.y - ptr.py) * i / n, dx * 2600 / n, dy * 2600 / n, c, .0011);
      ptr.px = ptr.x; ptr.py = ptr.y;
    }
    while (bursts.length) {
      const [x, y] = bursts.pop();
      for (let i = 0; i < 10; i++) {
        const g = i / 10 * 6.283, c = tint(x).map(v => v * .5);
        splat(x + Math.cos(g) * .012 * H / W, y + Math.sin(g) * .012, Math.cos(g) * 520, Math.sin(g) * 520, c, .0012);
      }
    }
    const letters = { time: clock, front, c0: COLORS[0], c1: COLORS[1], c2: COLORS[2], amt: t > 0 ? dt * (written ? 1.7 : 1.6) : 0 };
    pass('emit', dye.w, dye.r, mask, { ...letters, vel: 0 }); dye.swap();
    pass('emit', vel.w, vel.r, mask, { ...letters, vel: 1 }); vel.swap();

    const cell = [1 / vel.r.w, 1 / vel.r.h];
    pass('curl', crl, vel.r);
    pass('swirl', vel.w, vel.r, crl, { dt, k: 22 }); vel.swap();
    pass('diverge', div, vel.r);
    for (let i = 0; i < (small ? 12 : 18); i++) { pass('pressure', prs.w, prs.r, div); prs.swap(); }
    pass('project', vel.w, vel.r, prs.r); vel.swap();
    pass('advect', vel.w, vel.r, vel.r, { dt, fade: .5, cell }); vel.swap();
    pass('advect', dye.w, dye.r, vel.r, { dt, fade: .75, cell }); dye.swap();
    pass('show', null, dye.r, mask, { front });
  }

  // The line slides in once the name is being written, then follows the visitor's hand
  function setLine(x) {
    face.style.clipPath = 'inset(0 ' + (1 - x) * 100 + '% 0 0)';
    enter.style.transform = 'translateX(' + x * W + 'px)';
  }
  function slide(dt) {
    const was = wipe.x;
    if (wipe.drag) wipe.x += (wipe.drag.to - wipe.x) * Math.min(1, dt * 24);
    else if (wipe.going) { wipe.v = Math.min(3.2, wipe.v + dt * 5); wipe.x -= wipe.v * dt; }
    else {
      // A small nudge now and then shows that the line can be moved
      const k = clock > 3.2 && !wipe.touched ? Math.pow(Math.max(0, Math.sin((clock - 3.2) * 2.1)), 6) * .035 : 0;
      if (clock > .7) wipe.x += (REST - k - wipe.x) * Math.min(1, dt * 5);
    }
    setLine(Math.max(0, wipe.x));
    const d = wipe.x - was;
    if (Math.abs(d) > .0008 && wipe.x > 0) {
      for (let i = 0; i < 3; i++) splat(wipe.x - .004, Math.random(), d * W / H * 1500, (Math.random() - .5) * 60, tint(Math.random()).map(v => v * Math.min(.22, Math.abs(d) * 9)), .0016);
    }
    if (wipe.going && wipe.x <= 0) finish();
  }
  function go() { if (!open || !ready || wipe.going) return; wipe.drag = null; wipe.v = .5; wipe.going = true; root.classList.remove('drag'); }

  const place = e => { ptr.x = e.clientX / W; ptr.y = 1 - e.clientY / H; };
  root.addEventListener('pointermove', e => {
    if (!ready) return;
    if (!ptr.any) { place(e); ptr.px = ptr.x; ptr.py = ptr.y; ptr.any = true; return; }
    place(e); ptr.moved = true;
  });
  // Mouse: drag the line. Touch: a sideways swipe anywhere works too
  root.addEventListener('pointerdown', e => {
    if (!ready || wipe.going || e.button) return;
    const onLine = e.target.closest('.intro-enter');
    // Pressing the part of the site that already shows opens it too
    if (!onLine && e.clientX > wipe.x * W) return go();
    place(e); ptr.px = ptr.x; ptr.py = ptr.y; ptr.any = true;
    if (!onLine) bursts.push([ptr.x, ptr.y]);
    if (!onLine && e.pointerType === 'mouse') return;
    wipe.touched = true;
    wipe.drag = { from: wipe.x, at: e.clientX, to: wipe.x, far: 0, onLine: !!onLine };
    root.classList.add('drag');
    root.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointermove', e => {
    if (!wipe.drag) return;
    const d = (e.clientX - wipe.drag.at) / W;
    wipe.drag.far = Math.max(wipe.drag.far, Math.abs(d) * W);
    wipe.drag.to = Math.max(0, Math.min(.97, wipe.drag.from + d));
  });
  root.addEventListener('pointerup', () => {
    const d = wipe.drag; if (!d) return;
    wipe.drag = null; root.classList.remove('drag');
    if ((d.onLine && d.far < 6) || d.to < REST - .18) go();
  });
  root.addEventListener('pointercancel', () => { wipe.drag = null; root.classList.remove('drag'); });
  root.addEventListener('wheel', e => { e.preventDefault(); if (e.deltaY > 4 && clock > .6) go(); }, { passive: false });
  enter.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowLeft') { e.preventDefault(); go(); } });
  // Screen readers press the button without a pointer
  enter.addEventListener('click', e => { if (!e.detail) go(); });
  document.addEventListener('keydown', e => { if (open && e.key === 'Escape') { if (ready) go(); else finish(); } });
  let wait = 0;
  window.addEventListener('resize', () => { if (!open || !ready) return; clearTimeout(wait); wait = setTimeout(() => { if (open && (W !== root.clientWidth || Math.abs(H - root.clientHeight) > 120)) resize(); }, 150); });

  function lock(on) {
    document.documentElement.classList.toggle('intro-open', on);
    site.forEach(el => { if (el) el.inert = on; });
  }
  function finish() {
    if (!open) return;
    open = false;
    try { sessionStorage.setItem('intro', '1'); } catch (e) { /* private mode */ }
    lock(false);
    root.hidden = true;
    cancelAnimationFrame(raf);
  }
  function start() {
    open = true; ready = false; clock = 0; ptr.any = false;
    Object.assign(wipe, { x: 1, v: 0, drag: null, going: false, touched: false });
    face.style.clipPath = 'none'; enter.style.transform = 'translateX(110vw)';
    root.hidden = false;
    root.classList.remove('done', 'drag');
    lock(true);
    if (!gl && !setup()) return finish();
    // The name is drawn with the site's own typeface, but never wait long for it
    Promise.race([document.fonts.load('700 100px "Space Grotesk"'), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => {
      if (!open) return;
      try { resize(); } catch (e) { return finish(); }
      ready = true; last = performance.now();
      cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    });
  }

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; ready = false; finish(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-intro]')) { window.scrollTo(0, 0); start(); } });
  let seen = false;
  try { seen = !!sessionStorage.getItem('intro'); } catch (e) { /* private mode */ }
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!seen && !location.hash && !calm) start();
})();
