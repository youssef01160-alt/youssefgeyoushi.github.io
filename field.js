// One cloud of light particles that lives behind the whole site.
// It takes a new shape for every section and ends as an eye that watches the visitor.
(function () {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'field';
  canvas.setAttribute('aria-hidden', 'true');
  const phone = window.matchMedia('(max-width: 680px)').matches;
  const N = phone ? 16000 : 42000;
  const O = [1, .42, .24], V = [.55, .42, 1], T = [.18, .83, .75], W = [.95, .94, .93];
  const TAU = Math.PI * 2;

  // ---- Shapes: x, y, z, part, then colour + brightness. y is up, height is about 2.
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const bell = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const mix = (a, b, t) => a + (b - a) * t;
  const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], Math.max(0, Math.min(1, t))));
  const ramp = t => (t < .5 ? blend(O, V, t * 2) : blend(V, T, t * 2 - 1));
  const upper = x => .5 * Math.pow(Math.max(0, 1 - x * x), .85) + .05 * x;
  const lower = x => -.33 * Math.pow(Math.max(0, 1 - x * x), 1.1) + .05 * x;

  const shapes = {
    // Parts: 1 iris, 2 upper lid and lashes, 3 lower lid, 4 white of the eye
    eye() {
      const q = rnd();
      if (q < .5) {
        const fibre = Math.floor(rnd() * 190), a = fibre / 190 * TAU + bell() * .012;
        const len = .5 + .5 * Math.abs(Math.sin(fibre * 12.9898) * 43758.5 % 1);
        const k = Math.pow(rnd(), .8) * len, r = .135 + k * .265;
        return [Math.cos(a + k * .12) * r, Math.sin(a + k * .12) * r, 0, 1, ...blend(blend(O, [1, .72, .3], .35), k > .5 ? T : V, k * 1.35), .75 + .5 * rnd()];
      }
      if (q < .6) { const a = rnd() * TAU, r = .405 + bell() * .014; return [Math.cos(a) * r, Math.sin(a) * r, 0, 1, ...blend(T, V, .5 + .5 * Math.sin(a)), 1]; }
      if (q < .7) { const x = bell() * 1.0; return [x, upper(x) + Math.abs(bell()) * .022, 0, 2, ...blend(W, O, Math.abs(x)), 1]; }
      if (q < .84) { // lashes
        const i = Math.floor(rnd() * 74), x = -.93 + i / 73 * 1.9, k = rnd(), L = .17 + .13 * Math.sin(i * 5.3) * .5 + .1 * Math.max(0, x);
        return [x + (x * .55 + .05) * L * k * 1.4 + bell() * .002, upper(Math.min(.99, x)) + L * (k * 1.25 - k * k * .35), 0, 2, ...blend(W, V, k), 1 - k * .75];
      }
      if (q < .9) { const x = -1.02 + rnd() * 2.06; return [x, .19 + .62 * Math.pow(Math.max(0, 1 - x * x * .8), .8) + bell() * .02 - .02, 0, 2, ...blend(V, O, .5 + x / 2), .5]; }
      if (q < .955) { const x = bell() * 1.0; return [x, lower(x) - Math.abs(bell()) * .02, 0, 3, ...blend(W, T, Math.abs(x)), .8]; }
      const x = (rnd() * 2 - 1) * .96; return [x, mix(lower(x), upper(x), rnd()), 0, 4, ...W, .16];
    },
    // A ribbon of film, turning in the light
    film() {
      const u = rnd() * 2 - 1, a = u * 3.6, q = rnd();
      let v, c, b = .8;
      if (q < .22) { v = (rnd() < .5 ? -1 : 1) * (.36 + bell() * .006); c = W; }
      else if (q < .5) { // sprocket holes
        const i = Math.round(u * 46) / 46, e = rnd() * 4 | 0, k = rnd() - .5, w = .0075, h = .032;
        const du = e < 2 ? (e ? w : -w) : k * 2 * w, dv = e < 2 ? k * 2 * h : (e < 3 ? h : -h);
        const s = rnd() < .5 ? -1 : 1, uu = i + du;
        return ribbon(uu, s * .3 + dv, W, .8);
      } else if (q < .72) { const i = Math.round(u * 9) / 9; return ribbon(i + bell() * .001, (rnd() * 2 - 1) * .24, O, 1); }
      else { v = (rnd() * 2 - 1) * .24; const f = Math.round(u * 9 - .5); c = ramp((f + 9) / 18); b = .3 + .4 * Math.abs(Math.sin(v * 14 + f * 2)); }
      return ribbon(u, v, c, b);
      function ribbon(uu, vv, cc, bb) {
        const g = uu * 3.6;
        return [uu * 1.75, Math.sin(g) * .34 + vv * Math.cos(g * .5) * 1.0, Math.cos(g) * .55 + vv * Math.sin(g * .5), 0, ...cc, bb];
      }
    },
    // The layers of a comp, pulled apart: sky, sun, city, figure, frame
    layers() {
      const L = Math.floor(rnd() * 5), z = -1.05 + L * .52, w = 1.05, h = .62;
      if (rnd() < .3) {
        const e = rnd() * 4 | 0, k = rnd() * 2 - 1;
        return [e < 2 ? (e ? w : -w) : k * w, e < 2 ? k * h : (e < 3 ? h : -h), z, 0, ...ramp(L / 4), .9];
      }
      let x = rnd() * 2 - 1, y = rnd() * 2 - 1;
      if (L === 0) return [x * w, Math.round((y * .5 + .5) * 13) / 13 * h * 1.2 - h * .3 + Math.sin(x * 5 + y * 4) * .02, z, 0, ...O, .5];
      if (L === 1) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * .3; return [.38 + Math.cos(a) * r, .16 + Math.sin(a) * r, z, 0, ...blend(O, [1, .8, .4], .5), .9]; }
      if (L === 2) { const i = Math.floor(rnd() * 13), top = -.25 + .5 * Math.abs(Math.sin(i * 7.7)); return [(-1 + (i + rnd() * .82) / 6.5) * w, mix(-h, top, rnd()), z, 0, ...V, .75]; }
      if (L === 3) { // a figure looking out
        const q = rnd(), a = rnd() * TAU, r = Math.sqrt(rnd());
        if (q < .25) return [-.36 + Math.cos(a) * r * .1, .17 + Math.sin(a) * r * .13, z, 0, ...blend(V, T, .6), 1];
        const k = rnd(); return [-.36 + (rnd() * 2 - 1) * mix(.08, .27, Math.pow(k, .55)), mix(.05, -h, k), z, 0, ...blend(V, T, .6), .8];
      }
      // focus marks on the front glass
      const s = rnd() < .5 ? -1 : 1, t = rnd() < .5 ? -1 : 1, k = rnd() * .2;
      return rnd() < .5 ? [s * (.8 - k), t * .42, z, 0, ...W, .3] : [s * .8, t * (.42 - k), z, 0, ...W, .3];
    },
    // Fire and smoke, spinning. Part 6 spins and rises
    fire() {
      const h = Math.pow(rnd(), .8), arm = Math.floor(rnd() * 5) / 5 * TAU, r = (.07 + .75 * Math.pow(h, 1.5)) * (.75 + .5 * rnd()) + bell() * .03;
      return [arm + h * 7 + bell() * .5, h * 2.1 - 1.05, r, 6, ...(h < .55 ? blend([1, .82, .4], O, h * 2) : blend(O, V, (h - .5) * 1.7)), 1.1 - h * .75];
    },
    // A mind made of points and links
    mind() {
      const node = i => { const y = 1 - (i + .5) / 130 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
      const i = Math.floor(rnd() * 130), a = node(i), q = rnd();
      if (q < .3) return [...a.map(v => v * .85 + bell() * .022), 0, ...ramp(.5 + a[1] * .5), 1];
      const step = [1, 8, 13, 21][Math.floor(rnd() * 4)], b = node((i + step) % 130), k = rnd();
      const far = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > .9, s = far ? .18 + rnd() * .3 : .85;
      const p = a.map((v, n) => mix(v, far ? v : b[n], k) * s + (far ? bell() * .06 : 0));
      return [...p, 0, ...(far ? O : ramp(.5 + p[1] * .55)), far ? .9 : .45];
    },
    // Sound and cuts on a timeline. Part 7 dances
    wave() {
      if (rnd() < .06) return [(bell() * .004), rnd() * 2 - 1, .1, 0, ...O, 1];
      const row = Math.floor(rnd() * 3), i = Math.floor(rnd() * 96), x = -1.6 + i / 95 * 3.2;
      return [x + bell() * .004, (rnd() * 2 - 1) * (.25 + .75 * Math.abs(Math.sin(i * .31 + row) * Math.sin(i * .083 + row * 2))) * (row === 1 ? .62 : .34), -.5 + row * .5, 7, ...[V, T, O][row], row === 1 ? .9 : .5];
    },
    // Lens with its blades. Part 8 opens and closes
    lens() {
      const q = rnd();
      if (q < .3) { const a = rnd() * TAU, i = Math.floor(rnd() * 4), r = [.98, .92, .8, .62][i] + bell() * .008; return [Math.cos(a) * r, Math.sin(a) * r, [.3, .1, -.1, -.3][i], 0, ...blend(W, V, i / 3), .9]; }
      if (q < .42) { const a = Math.floor(rnd() * 90) / 90 * TAU, r = .92 + rnd() * .06; return [Math.cos(a) * r, Math.sin(a) * r, .3 - rnd() * .2, 0, ...W, .8]; }
      const b = Math.floor(rnd() * 8), edge = rnd() < .6;
      return [b, edge ? 0 : Math.pow(rnd(), 2), rnd(), 8, ...(b % 2 ? O : T), edge ? 1 : .35];
    },
    // The YG mark in its viewfinder
    mark() { return pick('mark', () => {
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 260;
      x.fillStyle = '#fff'; x.font = '700 104px "Space Grotesk", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('YG', 130, 136);
      x.lineWidth = 11; x.strokeStyle = '#fff';
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, j]) => { const X = i ? 246 : 14, Y = j ? 246 : 14, sx = i ? -1 : 1, sy = j ? -1 : 1; x.beginPath(); x.moveTo(X + sx * 62, Y); x.lineTo(X, Y); x.lineTo(X, Y + sy * 62); x.stroke(); });
      return points(c, 1 / 130);
    }, p => (Math.max(Math.abs(p[0]), Math.abs(p[1])) > .8 ? O : W)); },
    // Dust drifting through the whole room
    dust() { return [(rnd() * 2 - 1) * 2.4, (rnd() * 2 - 1) * 1.3, rnd() * 2 - 1, 0, ...ramp(rnd()), Math.pow(rnd(), 6) * .8]; }
  };
  const cache = {};
  
  function points(c, k) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, out = [], s = Math.max(1, Math.round(c.width / 700));
    for (let y = 0; y < c.height; y += s) for (let x = 0; x < c.width; x += s) if (d[(y * c.width + x) * 4] > 128 && d[(y * c.width + x) * 4 + 3] > 128) out.push([(x - c.width / 2) * k, -(y - c.height / 2) * k]);
    return out;
  }
  function pick(key, make, colour) {
    const pts = cache[key] || (cache[key] = make()), p = pts[Math.floor(rnd() * pts.length)];
    return [p[0] + bell() * .006, p[1] + bell() * .006, bell() * .04, 0, ...colour(p), .55 + .45 * rnd()];
  }
  // where: x (share of half the screen) and y; light: brightness; calm: which side has the text (1 left, -1 right, 0 none)
  // spin: how freely it turns; tilt: resting angle (x, y); size: against the screen height
  const LOOK = {
    eye: { spin: 0, tilt: [0, 0], size: .84 }, dust: { spin: .1, tilt: [0, 0], size: 1 },
    film: { spin: .25, tilt: [.25, -.35], size: .72, light: .46, where: [.62, .22] }, layers: { spin: .28, tilt: [.22, -.75], size: .68, light: .6, where: [.56, .1] }, fire: { spin: 0, tilt: [.28, 0], size: .82, light: 1, where: [.5, .1] },
    mind: { spin: 1, tilt: [.2, 0], size: .74, light: .5, where: [.56, .2] }, wave: { spin: .16, tilt: [.35, -.45], size: .62, light: .5, where: [.62, .3] },
    lens: { spin: .35, tilt: [.15, -.5], size: .84, light: .42, where: [.52, .1] }, mark: { spin: .4, tilt: [0, -.1], size: .36, light: .22, where: [-.5, -.4], calm: -1 }
  };

  const VERT = `#version 300 es
  precision highp float;
  layout(location=0) in vec4 a;layout(location=1) in vec4 ca;layout(location=2) in vec4 b;layout(location=3) in vec4 cb;layout(location=4) in vec4 s;
  uniform float time,t,dpr,open_,pupil,fade,speed,wide,swirl;uniform vec2 res,gaze,at,tiltA,tiltB,ptr,sizes;
  out vec4 c;
  float up(float x){return .5*pow(max(0.,1.-x*x),.85)+.05*x;}
  float lo(float x){return -.33*pow(max(0.,1.-x*x),1.1)+.05*x;}
  vec3 part(vec4 q,out float on){
    on=1.;vec3 p=q.xyz;float k=q.w;
    if(k<.5)return p;
    if(k<1.5){float r=length(p.xy),n=(r-.135)/.27;vec2 d=p.xy/max(r,1e-4);r=mix(pupil,.405,n);p.xy=d*r+gaze;p.z=.12-r*.2;
      float l=mix(lo(p.x),up(p.x),open_);on=step(p.y,l)*step(lo(p.x),p.y)*step(.03,open_);return p;}
    if(k<2.5){float x=clamp(p.x,-.99,.99);p.y=p.y-up(x)*(1.-open_)+lo(x)*(1.-open_)-max(0.,p.y-up(x))*(1.-open_)*1.1;return p;}
    if(k<3.5)return p;
    if(k<4.5){on=step(p.y,mix(lo(p.x),up(p.x),open_));return p;}
    if(k<6.5){float h=fract((p.y+1.05)/2.1+time*.045*(.6+s.w)),r=p.z/(.07+.75*pow((p.y+1.05)/2.1,1.5)+.02)*(.07+.75*pow(h,1.5));float g=p.x+(h-(p.y+1.05)/2.1)*7.+time*(1.1-h*.6);
      on=smoothstep(0.,.08,h)*smoothstep(1.,.75,h);return vec3(cos(g)*r+sin(h*5.+time*.7)*.1*h,h*2.1-1.05,sin(g)*r);}
    if(k<7.5){float f=p.x*7.;p.y*=.45+.55*abs(sin(time*1.7+f+p.z*4.)*sin(time*1.13-f*.6));return p;}
    float o=.3+.13*sin(time*.6),g=p.x*.785398+time*.05;vec2 e=vec2(cos(g),sin(g)),n=vec2(-e.y,e.x);
    vec2 v=e*(o+p.y*.34)+n*(p.z*sqrt(max(0.,.64-o*o))*1.02-.12+p.y*.1);if(length(v)>.8)v*=.8/length(v);return vec3(v,.02*p.x);
  }
  vec3 turn(vec3 p,vec2 g){float x=cos(g.y),y=sin(g.y);p=vec3(p.x*x+p.z*y,p.y,p.z*x-p.x*y);x=cos(g.x);y=sin(g.x);return vec3(p.x,p.y*x-p.z*y,p.y*y+p.z*x);}
  void main(){
    float oa,ob,e=clamp(t*1.55-s.x*.55,0.,1.);e=e*e*(3.-2.*e);
    vec3 pa=turn(part(a,oa),tiltA)*sizes.x,pb=turn(part(b,ob),tiltB)*sizes.y;
    vec3 p=mix(pa,pb,e);
    float m=sin(e*3.14159);
    vec3 f=vec3(sin(p.y*3.1+time*.6+s.y*6.3),cos(p.x*2.7-time*.5+s.z*6.3),sin(p.x*2.+p.y*2.+s.w*6.3));
    p+=f*(.006+swirl*m*(.18+.25*s.y));
    float w=1./(1.-p.z*.28);vec2 q=p.xy*w+at;
    q.y+=speed*(s.z-.5)*.5;
    vec2 d=q-ptr;float l=length(d);q+=d/max(l,.001)*.16*exp(-l*l*22.);
    gl_Position=vec4(q.x*res.y/res.x,q.y,0.,1.);
    float lit=mix(ca.a*oa,cb.a*ob,e)*fade;
    // keep the reading side of the page calm
    lit*=mix(1.,mix(.12,1.,smoothstep(-.1,.4,gl_Position.x*sign(wide))),abs(wide));
    lit*=.75+.25*sin(time*(1.+s.y*2.)+s.x*40.);
    c=vec4(mix(ca.rgb,cb.rgb,e)*(1.+m*.4),lit);
    gl_PointSize=clamp((1.1+s.w*s.w*1.7)*w*dpr*res.y/dpr/850.+.35,1.,7.);
  }`;
  const FRAG = `#version 300 es
  precision mediump float;in vec4 c;out vec4 o;
  void main(){float d=length(gl_PointCoord-.5)*2.,k=smoothstep(1.,.25,d)*c.a;o=vec4(c.rgb*k,k*.55);}`;

  let scrollAt = 0, count = N, slow = 0;
  let gl, u = {}, raf = 0, last = 0, time = 0, W2 = 0, H2 = 0, dpr = 1, vao;
  const buf = {}, lightbox = document.getElementById('lightbox');
  const st = { from: 'dust', to: 'dust', t: 1, dur: 1.2, next: null, swirl: 1, calm: 0, calmTo: 0, fade: 0, fadeTo: 0, wide: 0, x: 0, y: 0, tx: 0, ty: 0, speed: 0, on: false };
  const ptr = { x: 9, y: 9, sx: 9, sy: 9, seen: -99 };
  const eye = { open: 1, pupil: .135, gx: 0, gy: 0, blink: 2.6 };

  function buffer(name) {
    if (buf[name]) return buf[name];
    seed = 7 + name.length * 131 + name.charCodeAt(0);
    const d = new Float32Array(N * 8);
    for (let i = 0; i < N; i++) d.set(shapes[name](), i * 8);
    const g = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, g); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    return (buf[name] = g);
  }
  function wire() {
    [[st.from, 0], [st.to, 2]].forEach(([n, i]) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer(n));
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 32, 16);
    });
  }
  function setup() {
    gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) return false;
    const p = gl.createProgram();
    for (const [k, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); gl = null; return false; }
      gl.attachShader(p, s);
    }
    gl.linkProgram(p); gl.useProgram(p);
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    const r = new Float32Array(N * 4).map(() => Math.random()), g = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, g); gl.bufferData(gl.ARRAY_BUFFER, r, gl.STATIC_DRAW);
    for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    wire();
    return true;
  }
  function resize() {
    W2 = window.innerWidth; H2 = canvas.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W2 * dpr); canvas.height = Math.round(H2 * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  // Shapes sit in units of half the screen height; narrow screens shrink them to fit
  const scale = n => (n === 'eye' && eye.fit ? eye.fit : n === 'dust' ? 1 : LOOK[n].size * Math.min(1, W2 / H2 * (st.wide ? .85 : 1.25)));
  const angle = n => { const l = LOOK[n]; return [l.tilt[0] + (ptr.look ? ptr.look[1] * .12 : 0), l.tilt[1] + (l.spin >= 1 ? time * .22 : Math.sin(time * .3) * l.spin) + (ptr.look ? ptr.look[0] * .16 : 0)]; };

  function to(name, dur, swirl) {
    if (st.to === name && !st.next) return;
    if (st.t < 1 && !swirl) { st.next = [name, dur]; return; }
    st.from = st.to; st.to = name; st.t = 0; st.dur = dur || 1.5; st.next = null; st.swirl = swirl || 1;
    wire();
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const gap = now - last, dt = Math.min(.05, gap / 1000 || 0); last = now;
    if (lightbox && !lightbox.hidden) return;
    time += dt;
    // Slower machines get fewer particles rather than a slower page
    if (gap > 26 && gap < 120) { if (++slow > 50 && count > 9000) { count = Math.round(count * .6); slow = 0; } } else slow = Math.max(0, slow - .5);
    if (st.t < 1) { st.t = Math.min(1, st.t + dt / st.dur * (st.next ? 1.8 : 1)); if (st.t === 1 && st.next) to(...st.next); }
    const ez = k => Math.min(1, dt * k);
    st.fade += (st.fadeTo - st.fade) * ez(3); st.speed *= 1 - ez(5); st.calm += (st.calmTo - st.calm) * ez(3);
    if (st.to === 'eye') anchor();
    st.x += (st.tx - st.x) * ez(2.4); st.y += (st.ty - st.y) * ez(2.4);
    ptr.sx += (ptr.x - ptr.sx) * ez(10); ptr.sy += (ptr.y - ptr.sy) * ez(10);
    // The eye follows the visitor, wanders when left alone, and blinks
    const alone = time - ptr.seen > 2.5, c = scale('eye');
    let gx = alone ? Math.sin(time * .7) * .16 * Math.sign(Math.sin(time * .35)) : (ptr.x - st.x) / c * .3, gy = alone ? Math.sin(time * .53) * .05 : (ptr.y - st.y) / c * .2;
    gx = Math.max(-.36, Math.min(.36, gx)); gy = Math.max(-.12, Math.min(.12, gy));
    eye.gx += (gx - eye.gx) * ez(7); eye.gy += (gy - eye.gy) * ez(7);
    eye.blink -= dt; if (eye.blink < -.13) eye.blink = 2.5 + Math.random() * 3.5;
    eye.open += ((eye.blink < 0 ? 0 : 1) - eye.open) * ez(eye.blink < 0 ? 28 : 14);
    eye.pupil = .13 + .022 * Math.sin(time * 1.3);

    if (st.fade < .004 && !st.fadeTo) { if (!st.blank) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); st.blank = true; } return; }
    st.blank = false;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const v = { time, t: st.t, dpr, open_: eye.open, pupil: eye.pupil, fade: st.fade, speed: st.speed, wide: st.calm, swirl: st.swirl };
    for (const k in v) gl.uniform1f(u[k], v[k]);
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform2f(u.gaze, eye.gx, eye.gy); gl.uniform2f(u.at, st.x, st.y);
    gl.uniform2f(u.tiltA, ...angle(st.from)); gl.uniform2f(u.tiltB, ...angle(st.to));
    gl.uniform2f(u.sizes, scale(st.from), scale(st.to)); gl.uniform2f(u.ptr, ptr.sx, ptr.sy);
    gl.drawArrays(gl.POINTS, 0, count);
  }

  // ---- Behind the page: each section calls its own shape
  const SCENES = [['.hero', 'dust'], ['#showreel', 'film'], ['#compositing', 'layers'], ['#reels', 'fire'], ['#ai', 'mind'], ['#editing', 'wave'], ['#services', 'lens'], ['#about', 'mark'], ['#contact', 'eye']];
  function follow() {
    if (!gl) return;
    const y = window.scrollY, line = window.innerHeight * .55;
    st.speed = Math.max(-.6, Math.min(.6, st.speed + (y - scrollAt) / window.innerHeight * .35)); scrollAt = y;
    let name = 'dust';
    for (const [sel, n] of SCENES) { const el = document.querySelector(sel); if (el && el.getBoundingClientRect().top < line) name = n; }
    const narrow = W2 / H2 < 1;
    st.wide = narrow ? 0 : 1;
    const l = LOOK[name], w = l.where || [0, 0];
    st.tx = narrow ? 0 : W2 / H2 * w[0]; st.ty = narrow ? .25 : w[1];
    st.calmTo = narrow || !l.where ? 0 : l.calm || 1;
    st.fadeTo = (l.light || .85) * (narrow && l.light ? .6 : 1);
    to(name, 1.5);
  }
  // At the end the eye rests in its own space above the invitation
  function anchor() {
    const el = document.querySelector('.contact-eye'); if (!el) return;
    const r = el.getBoundingClientRect();
    st.tx = 0; st.ty = 1 - (r.top + r.height / 2) / H2 * 2;
    eye.fit = Math.min(r.height / H2 * 1.25, W2 / H2 * .85);
    if (st.t > .8) st.y = st.ty;
  }

  const ok = !calm && (document.body.prepend(canvas), setup());
  if (ok) {
    document.documentElement.classList.add('has-field');
    resize();
    window.addEventListener('resize', () => { if (gl && (window.innerWidth !== W2 || Math.abs(canvas.clientHeight - H2) > 120)) { resize(); follow(); } });
    window.addEventListener('scroll', follow, { passive: true });
    window.addEventListener('pointermove', e => {
      ptr.x = (e.clientX / W2 * 2 - 1) * W2 / H2; ptr.y = 1 - e.clientY / H2 * 2; ptr.look = [e.clientX / W2 * 2 - 1, e.clientY / H2 * 2 - 1];
      if (ptr.seen < 0) { ptr.sx = ptr.x; ptr.sy = ptr.y; }
      ptr.seen = time;
    }, { passive: true });
    canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); gl = null; canvas.remove(); });
    follow();
    // Shape the rest while the visitor is still at the top
    const later = Object.keys(LOOK);
    const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
    const warm = () => { const n = later.shift(); if (!n || !gl) return; buffer(n); wire(); idle(warm); };
    document.fonts.ready.then(() => setTimeout(() => idle(warm), 1500));
    raf = requestAnimationFrame(frame);
  } else canvas.remove();
})();
