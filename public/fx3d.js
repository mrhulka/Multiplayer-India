// Lock It 3D moments (three.js): the homepage player blobs, the AtaaPataa reveal map, the Asli Rang Dikhao board and the winners' podium.
// Every piece sits on top of the normal 2D page, which stays underneath as the fallback (and for taps and screen readers).
import * as T from '/vendor/three.js';

const INK = '#1C1A24', CREAM = '#FFF8EC';
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const GAME = ['map', 'num', 'face', 'dahi', 'kbq', 'logo', 'word', 'rang'];
const PALETTE = () => GAME.map(g => css('--' + g));
const coarse = matchMedia('(pointer: coarse)').matches, slow = coarse && (navigator.hardwareConcurrency || 4) <= 4;
const ctx2d = document.createElement('canvas').getContext('2d');
const hex = c => { ctx2d.fillStyle = '#000'; ctx2d.fillStyle = c; return ctx2d.fillStyle; }; // any CSS colour (e.g. "hsl(0 75% 50%)") -> #rrggbb
const ease = k => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
const bounce = k => { k = Math.min(1, Math.max(0, k)); const n = 7.5625, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + .75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + .9375 : n * (k -= 2.625 / d) * k + .984375; };
const fonts = Promise.all(['64px Anton', '700 48px Inter'].map(f => document.fonts?.load(f))).catch(() => {});
CanvasRenderingContext2D.prototype.roundRect ||= CanvasRenderingContext2D.prototype.rect; // older TV browsers: square corners

function rounded(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
const slab = (w, h, r, d) => { const g = new T.ExtrudeGeometry(rounded(w, h, r), { depth: d, bevelEnabled: true, bevelThickness: d * .15, bevelSize: Math.min(r, d) * .3, bevelSegments: 2, curveSegments: 6 }); g.center(); return g; };
function star(R, r, n = 5) { const s = new T.Shape(); for (let i = 0; i <= n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, k = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * k, Math.sin(a) * k) : s.moveTo(Math.cos(a) * k, Math.sin(a) * k); } return s; }
const toon = c => new T.MeshToonMaterial({ color: c });
// sticker outline: a slightly bigger black copy drawn inside-out behind the mesh
function ink(mesh, t = .06) { const o = new T.Mesh(mesh.geometry, new T.MeshBasicMaterial({ color: INK, side: T.BackSide })); o.scale.setScalar(1 + t); mesh.add(o); return mesh; }
function lights(scene) { scene.add(new T.HemisphereLight(0xffffff, 0xd9cfbd, 2.2)); const d = new T.DirectionalLight(0xffffff, 1.6); d.position.set(4, 8, 10); scene.add(d); }
// a pill-shaped name tag as a sprite (always faces the camera)
function tag(text, { font = '700 44px Inter', fg = INK, bg = CREAM, h = 1 } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = font; const w = Math.ceil(x.measureText(text).width) + 56;
  c.width = w; c.height = 76; x.font = font; x.fillStyle = bg; x.strokeStyle = INK; x.lineWidth = 6;
  x.beginPath(); x.roundRect(3, 3, w - 6, 70, 35); x.fill(); x.stroke(); x.fillStyle = fg; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(text, w / 2, 40);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false })); s.scale.set(h * w / 76, h, 1); s.renderOrder = 10; return s;
}

// one canvas + renderer per piece. Stops by itself once its element leaves the page; drops resolution if the device struggles.
function mount(host, { cls = 'fx3d', interactive = false, fixed = false } = {}) {
  const canvas = Object.assign(document.createElement('canvas'), { className: cls }); canvas.setAttribute('aria-hidden', 'true');
  if (!interactive) canvas.style.pointerEvents = 'none';
  host.append(canvas);
  const renderer = new T.WebGLRenderer({ canvas, antialias: !slow, alpha: true, powerPreference: 'high-performance' });
  let pr = Math.min(devicePixelRatio || 1, slow ? 1 : coarse ? 1.75 : 2); renderer.setPixelRatio(pr);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(35, 1, .1, 500), size = { w: 1, h: 1 };
  const resize = () => { const w = fixed ? innerWidth : host.clientWidth, h = fixed ? innerHeight : host.clientHeight; if (!w || !h) return;
    size.w = w; size.h = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); me.onResize?.(w, h); };
  const ro = new ResizeObserver(resize); ro.observe(fixed ? document.documentElement : host); addEventListener('resize', resize);
  let last = performance.now(), t0 = last, slowFor = 0, raf, dead = false;
  const me = { renderer, scene, camera, canvas, size, frozen: false, update: null, onResize: null,
    stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('resize', resize);
      scene.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { m.map?.dispose(); m.dispose(); }); });
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); } };
  const loop = now => {
    if (dead) return; if (!canvas.isConnected) return me.stop();
    raf = requestAnimationFrame(loop); if (document.hidden) { last = now; return; }
    if (!me.ready && me.update) { me.ready = true; resize(); } // first frame once the piece is built (some wait for fonts): its onResize places the camera
    const dt = Math.min(.05, (now - last) / 1000); slowFor = now - last > 42 ? slowFor + (now - last) : Math.max(0, slowFor - 16); last = now;
    if (slowFor > 1500) { slowFor = 0; if (pr > 1) { pr = 1; renderer.setPixelRatio(1); resize(); } else me.frozen = true; } // struggling: lower resolution, then fewer frames
    if (me.frozen && now - (me.drawn || 0) < 500) return; // a very slow device still reaches the end of each animation, at 2 frames a second
    const step = me.frozen ? Math.min(.5, (now - (me.drawn || now)) / 1000) : dt; me.drawn = now;
    me.update?.((now - t0) / 1000, step); renderer.render(scene, me.camera);
  };
  resize(); requestAnimationFrame(loop); return me;
}

// a floor that fades out at its edge, so it never ends in a hard line at the canvas border
function softFloor(R) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(200,188,166,.75)'); r.addColorStop(.6, 'rgba(200,188,166,.45)'); r.addColorStop(1, 'rgba(200,188,166,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const m = new T.Mesh(new T.CircleGeometry(R, 48), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; }
const crownGeo = () => new T.ExtrudeGeometry(new T.Shape([[-.7, 0], [.7, 0], [.85, .75], [.4, .35], [0, .9], [-.4, .35], [-.85, .75]].map(([a, b]) => new T.Vector2(a, b))), { depth: .2, bevelEnabled: false }).center();
// ---------- homepage: small liquid blobs (one metaball shader) drift around the whole page, bounce off the screen edges,
// get pushed by scrolling, merge and pull apart when they meet, and race to soak up a gold drop ----------
const MAXB = 6;
const BLOB_FRAG = `
uniform vec3 uB[${MAXB}]; uniform vec2 uV[${MAXB}]; uniform vec2 uS[${MAXB}]; uniform vec3 uC[${MAXB}]; uniform float uPR, uT; uniform vec3 uInk;
float field(vec2 p, out vec3 col, out vec3 nrm) {
  float f = 0., w = 0.; col = vec3(0.); nrm = vec3(0.);
  for (int i = 0; i < ${MAXB}; i++) { vec3 b = uB[i]; if (b.z <= 0.) continue;
    vec2 d = p - b.xy, v = uV[i]; float s = length(v);
    if (s > 1.) { vec2 n = v / s; float k = 1. + min(s, 400.) / 400. * .18, al = dot(d, n); d = (d - al * n) * k + n * al / k; } /* a little stretch along the way it moves, same volume */
    d /= 1. + uS[i]; /* squash after hitting an edge, springs back round */
    vec2 u = d / b.z; float k = dot(u, u) / 2.25; if (k >= 1.) continue;
    float q = pow(1. - k, 3.) / .171; f += q; col += uC[i] * q * q; w += q * q;
    nrm += vec3(u, sqrt(max(0., 1. - dot(u, u))) + .02) * q; } /* sphere normal of each drop, blended where two touch */
  col /= max(w, 1e-4); return f;
}
void main() {
  vec2 p = gl_FragCoord.xy / uPR; vec3 col, n, c2, n2; float f = field(p, col, n), sh = field(p + vec2(-2., 6.), c2, n2);
  float aa = fwidth(f), body = smoothstep(1. - aa, 1. + aa, f), shA = smoothstep(.3, 1.3, sh) * .14 * (1. - body);
  if (body + shA <= 0.) discard;
  n = normalize(n); vec3 L = normalize(vec3(-.5, .6, .7)), H = normalize(L + vec3(0., 0., 1.));
  float dif = max(dot(n, L), 0.), spec = pow(max(dot(n, H), 0.), 70.), fres = pow(1. - n.z, 2.);
  vec3 lit = col * (.42 + .7 * dif); lit = mix(lit, col * .5, fres * .55); /* darker towards the edge: reads as a ball */
  lit += col * .3 * smoothstep(.1, -.7, n.y) * fres; /* light bouncing back into the underside */
  lit += vec3(1.) * (spec * .9 + pow(max(dot(n, H), 0.), 8.) * .08); /* wet gloss */
  gl_FragColor = vec4(mix(uInk, lit, body), body + shA);
}`;
let blobFx = null;
export function blobs(on) {
  document.documentElement.classList.toggle('blobs', !!on); // page sections turn see-through so the blobs stay visible all the way down
  if (!on) { blobFx?.stop(); blobFx = null; return; }
  if (blobFx) return;
  const fx = blobFx = mount(document.body, { cls: 'bg3d-canvas', fixed: true }), { scene, renderer } = fx;
  const cam = fx.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const raw = c => { const h = hex(c); /* colours go to the screen as written (sRGB): no lighting or colour conversion */ return new T.Vector3(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255); };
  const U = { uB: { value: Array.from({ length: MAXB }, () => new T.Vector3()) }, uV: { value: Array.from({ length: MAXB }, () => new T.Vector2()) }, uS: { value: Array.from({ length: MAXB }, () => new T.Vector2()) },
    uC: { value: Array.from({ length: MAXB }, () => new T.Vector3()) }, uPR: { value: 1 }, uT: { value: 0 }, uInk: { value: raw(INK) } };
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, fragmentShader: BLOB_FRAG, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', transparent: true, depthTest: false })));
  const W = () => fx.size.w, H = () => fx.size.h, small = () => Math.min(W(), H()) < 700;
  const cols = ['--map', '--num', '--face', '--dahi', '--kbq'].map(css);
  const list = cols.slice(0, small() ? 4 : 5).map((c, i) => { const a = Math.random() * Math.PI * 2;
    U.uC.value[i].copy(raw(c)); return { x: W() * (.15 + .7 * Math.random()), y: H() * (.15 + .7 * Math.random()), vx: Math.cos(a) * 45, vy: Math.sin(a) * 45, sx: 0, svx: 0, sy: 0, svy: 0, ph: Math.random() * 6, grow: 0, i }; });
  const R = b => (small() ? 11 : 16) * (1 + b.grow * .1); // radius in CSS px; each drop soaked up makes a blob a little bigger for a while
  const G = list.length; U.uC.value[G].copy(raw('#F0B43C')); // the gold drop they race for
  const C = { x: 0, y: 0, r: 0, on: false, at: 2.5, by: null };
  let lastY = scrollY, kick = 0; const onScroll = () => { kick += scrollY - lastY; lastY = scrollY; };
  addEventListener('scroll', onScroll, { passive: true }); const stop = fx.stop; fx.stop = () => { removeEventListener('scroll', onScroll); stop(); };
  fx.update = (t, dt) => {
    const w = W(), h = H(), push = Math.max(-500, Math.min(500, kick)) * 1.1; kick = 0; // scrolling pushes everyone the other way; they bounce and settle
    U.uT.value = t; U.uPR.value = renderer.getPixelRatio();
    if (!C.on && !C.by && t > C.at) Object.assign(C, { on: true, x: w * (.15 + .7 * Math.random()), y: h * (.2 + .6 * Math.random()), r: 0 });
    for (const b of list) {
      const r = R(b); b.vy -= push;
      const turn = Math.sin(t * .3 + b.ph) * .3 * dt, cs = Math.cos(turn), sn = Math.sin(turn); [b.vx, b.vy] = [b.vx * cs - b.vy * sn, b.vx * sn + b.vy * cs]; // lazy wander
      if (C.on) { const dx = C.x - b.x, dy = C.y - b.y, d = Math.hypot(dx, dy) || 1; b.vx += dx / d * 12 * dt; b.vy += dy / d * 12 * dt; }
      const sp = Math.hypot(b.vx, b.vy) || 1, want = C.on ? 60 : 42, k = 1 + (want / sp - 1) * Math.min(1, dt * .7); b.vx *= k; b.vy *= k; // thick liquid: always eases back to a slow pace
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx) * .8; b.svx += Math.min(3, b.vx / 50); } else if (b.x > w - r) { b.x = w - r; b.vx = -Math.abs(b.vx) * .8; b.svx += Math.min(3, -b.vx / 50); }
      if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy) * .75; b.svy += Math.min(3, b.vy / 50); } else if (b.y > h - r) { b.y = h - r; b.vy = -Math.abs(b.vy) * .75; b.svy += Math.min(3, -b.vy / 50); }
      if (C.on && Math.hypot(C.x - b.x, C.y - b.y) < r + C.r) { C.on = false; C.by = b; b.grow = Math.min(4, b.grow + 1); }
      b.grow = Math.max(0, b.grow - dt * .04);
    }
    // when two blobs meet they sink into each other a little (soft push), so they merge and pull apart like goo
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], c = list[j], dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || 1, m = (R(a) + R(c)) * 1.15;
      if (d < m) { const f = (m - d) * 2.2 * dt * 60 * .2, nx = dx / d, ny = dy / d; a.vx -= nx * f; a.vy -= ny * f; c.vx += nx * f; c.vy += ny * f; } }
    list.forEach((b, i) => { for (const s of ['x', 'y']) { const v = 'sv' + s, q = 's' + s; b[v] += (-60 * b[q] - 13 * b[v]) * dt; b[q] += b[v] * dt; } // squash springs, slow and gooey
      U.uB.value[i].set(b.x, h - b.y, R(b)); U.uV.value[i].set(b.vx, -b.vy); U.uS.value[i].set(Math.max(-.25, Math.min(.25, -b.sx * .2)), Math.max(-.25, Math.min(.25, -b.sy * .2))); });
    // gold drop: grows in, bobs, then gets soaked up by whoever reaches it
    if (C.on) C.r = Math.min(8, C.r + dt * 16);
    else if (C.by) { C.x += (C.by.x - C.x) * Math.min(1, dt * 6); C.y += (C.by.y - C.y) * Math.min(1, dt * 6); C.r = Math.max(0, C.r - dt * 14); if (!C.r) { C.by = null; C.at = t + 3 + Math.random() * 3; } }
    U.uB.value[G].set(C.x, h - C.y + (C.on ? Math.sin(t * 2) * 3 : 0), C.r); U.uV.value[G].set(0, 0);
  };
}

// ---------- AtaaPataa reveal: India in 3D, pins drop in, the camera swoops to the answer ----------
export async function map3d(host, r, states) {
  host.classList.add('is3d'); const fx = mount(host, { interactive: true }), { scene, camera } = fx; lights(scene);
  const X = lng => (lng - 82.8) * .93, Z = lat => -(lat - 22.5), H = .5; // 1 unit ≈ 111 km north–south
  const sea = new T.Mesh(new T.CircleGeometry(60, 48), new T.MeshBasicMaterial({ color: '#CFE3EE' })); sea.rotation.x = -Math.PI / 2; sea.position.y = -.01; scene.add(sea);
  const land = new T.Group(); scene.add(land); const tints = ['#FFF8EC', '#F6EEDD', '#FBF3E4'], edge = new T.LineBasicMaterial({ color: '#8E8676' });
  for (const [si, st] of states.entries()) for (const ring of st) { if (ring.length < 4) continue;
    const shape = new T.Shape(ring.map(([la, ln]) => new T.Vector2(X(ln), -Z(la))));
    const g = new T.ExtrudeGeometry(shape, { depth: H, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
    land.add(new T.Mesh(g, [new T.MeshToonMaterial({ color: tints[si % 3] }), new T.MeshToonMaterial({ color: '#D8CCB5' })]));
    const line = new T.LineLoop(new T.BufferGeometry().setFromPoints(ring.map(([la, ln]) => new T.Vector3(X(ln), H + .01, Z(la)))), edge); land.add(line); }
  const at = (p, y = H) => new T.Vector3(X(p.lng), y, Z(p.lat)), A = at(r.answer);
  const C = r.results.reduce((c, x) => c.add(at(x.guess)), A.clone()).divideScalar(r.results.length + 1); // look at the middle of the answer and all guesses
  const far = Math.max(1.5, A.distanceTo(C), ...r.results.map(x => at(x.guess).distanceTo(C))), dist = Math.min(48, Math.max(7, far * 2.6 + 3)), s = dist * .05;
  await fonts;
  // answer: a lime beacon with a pulsing ring
  const beacon = ink(new T.Mesh(new T.CylinderGeometry(.16, .16, 1, 16), toon('#B9E86A')), .25); beacon.position.copy(A); scene.add(beacon);
  const pulse = new T.Mesh(new T.RingGeometry(.6, .8, 40), new T.MeshBasicMaterial({ color: '#2F7A12', transparent: true, side: T.DoubleSide })); pulse.rotation.x = -Math.PI / 2; pulse.position.copy(A).y += .02; scene.add(pulse);
  const aTag = tag(r.name, { font: '64px Anton', bg: '#B9E86A', h: 1.25 * s }); scene.add(aTag);
  const pinGeo = new T.ConeGeometry(.2, .7, 16).rotateX(Math.PI).translate(0, .35, 0), headGeo = new T.SphereGeometry(.3, 20, 14).translate(0, .85, 0);
  const pins = r.results.map((x, i) => { const p = new T.Group(), c = x.points ? '#FF8A3D' : '#FF6FA8', G = at(x.guess);
    p.add(ink(new T.Mesh(pinGeo, toon(c)), .12), ink(new T.Mesh(headGeo, toon(c)), .1)); p.scale.setScalar(s); p.position.copy(G); scene.add(p);
    const nt = tag(x.name, { h: .8 * s }); scene.add(nt);
    const mid = G.clone().lerp(A, .5); mid.y += G.distanceTo(A) * .35 + s;
    const arc = new T.Line(new T.BufferGeometry().setFromPoints(new T.QuadraticBezierCurve3(G.clone().setY(H + .05), mid, A.clone().setY(H + .05)).getPoints(48)), new T.LineDashedMaterial({ color: INK, dashSize: .25 * s, gapSize: .18 * s }));
    arc.computeLineDistances(); arc.geometry.setDrawRange(0, 0); scene.add(arc);
    let ring; if (x.guess.radius) { const R = x.guess.radius / 111; ring = new T.Mesh(new T.RingGeometry(Math.max(.01, R - .06 * s), R, 64), new T.MeshBasicMaterial({ color: x.points ? '#2F7A12' : '#C2263B', transparent: true, opacity: 0, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.copy(G).y = H + .03; scene.add(ring); }
    return { p, nt, arc, ring, G, d: .9 + i * .18 }; });
  const look = new T.Vector3(), from = new T.Vector3(0, 70, 34), tilt = T.MathUtils.degToRad(58);
  fx.update = t => {
    const k = ease((t - .2) / 2.2), sway = Math.sin(t * .25) * .12 * ease(t - 2.4);
    const to = new T.Vector3(C.x + Math.sin(sway) * dist * Math.cos(tilt), C.y + dist * Math.sin(tilt), C.z + Math.cos(sway) * dist * Math.cos(tilt));
    camera.position.lerpVectors(from, to, k); look.lerpVectors(new T.Vector3(0, 0, -2), C, k); camera.lookAt(look);
    const b = ease((t - 1.2) / .6); beacon.scale.set(s, Math.max(.001, b * 1.8 * s), s); beacon.position.y = H + b * .9 * s; aTag.position.set(A.x, H + (b * 1.8 + .8) * s, A.z); aTag.material.opacity = b;
    const q = (t * .8) % 1; pulse.scale.setScalar(s * (1 + q * 2.5)); pulse.material.opacity = (1 - q) * .8 * b;
    for (const x of pins) { const k2 = (t - x.d) / .7, y = (1 - bounce(k2)) * 14 * s;
      x.p.position.y = H + y; x.p.visible = k2 > 0; x.nt.position.set(x.G.x, H + y + 1.6 * s, x.G.z); x.nt.material.opacity = ease(k2 * 2 - 1);
      x.arc.geometry.setDrawRange(0, Math.floor(49 * ease((t - x.d - .6) / .8))); if (x.ring) x.ring.material.opacity = .85 * ease((t - x.d - .5) / .5); }
  };
  return fx;
}

// ---------- Asli Rang Dikhao: the tile board. Taps on the canvas go to the hidden 2D tiles underneath, which keep the game logic ----------
export function tiles3d(host, { tiles, cols, hits, interactive }) {
  host.classList.add('is3d'); const fx = mount(host, { interactive }), { scene, camera, canvas } = fx;
  const n = cols, pad = .55, B = n + pad * 2, geo = slab(.84, .84, .16, .3);
  const base = new T.Mesh(slab(B, B, .5, .4), new T.MeshBasicMaterial({ color: css('--surface') || CREAM })); base.position.z = -.35; scene.add(base);
  const cells = [...host.querySelectorAll('b')];
  const meshes = tiles.map((c, i) => { const col = new T.Color(hex(c)), m = new T.Mesh(geo, [new T.MeshBasicMaterial({ color: col, transparent: true }), new T.MeshBasicMaterial({ color: col.clone().multiplyScalar(.62), transparent: true })]); // top face shows the exact colour: lighting would change the shade players are judging
    m.position.set((i % n) - (n - 1) / 2, (n - 1) / 2 - Math.floor(i / n), 0); m.userData = { i, d: ((i % n) + Math.floor(i / n)) * (.5 / n), lift: 0, hit: hits?.includes(i) };
    const o = new T.Mesh(geo, new T.MeshBasicMaterial({ color: INK, side: T.BackSide })); o.scale.set(1.14, 1.14, 1.3); o.visible = false; m.add(o); m.userData.ring = o; scene.add(m); return m; });
  const tiltX = interactive ? .32 : .5;
  fx.onResize = (w, h) => { const d = (B / 2) / Math.tan(T.MathUtils.degToRad(17.5)) * Math.max(1, h / w) * 1.32; camera.position.set(0, -Math.sin(tiltX) * d, Math.cos(tiltX) * d); camera.lookAt(0, -.15, 0); };
  if (interactive) { const ray = new T.Raycaster(), v = new T.Vector2();
    canvas.addEventListener('pointerdown', e => { const r = canvas.getBoundingClientRect(); v.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(v, camera); const h = ray.intersectObjects(meshes, false)[0]; if (h) cells[h.object.userData.i]?.click(); }); }
  let revealAt = hits ? 1.1 : Infinity;
  fx.update = (t, dt) => { for (const m of meshes) { const u = m.userData, k = ease((t - u.d) / .55), on = cells[u.i]?.classList.contains('on');
    let z = (1 - k) * 4, sc = .2 + .8 * k, rx = (1 - k) * Math.PI;
    if (!interactive && !hits) z += Math.sin(t * 2 - u.d * 8) * .08; // TV: a slow wave across the board
    u.lift += ((on ? .45 : 0) - u.lift) * Math.min(1, dt * 14); z += u.lift; u.ring.visible = on;
    if (t > revealAt) { const r2 = ease((t - revealAt - u.d * .5) / .6); z += u.hit ? r2 * .7 + Math.abs(Math.sin((t - revealAt) * 3)) * .15 * (1 - ease((t - revealAt) / 2)) : -r2 * .12;
      m.material.forEach(mm => mm.opacity = u.hit ? 1 : 1 - r2 * .82); u.ring.visible = u.hit && r2 > .2; rx += u.hit ? 0 : r2 * .3; }
    m.position.z = z; m.scale.setScalar(sc); m.rotation.x = rx; } };
  return fx;
}

// ---------- winners: a 3D podium that rises, players drop in, confetti with real gravity ----------
export async function podium3d(host, board) {
  host.classList.add('is3d'); const fx = mount(host), { scene, camera } = fx; lights(scene); await fonts;
  const spots = [[0, 3, '--face'], [-2.7, 2.1, '--num'], [2.7, 1.4, '--map']]; // 1st centre, 2nd left, 3rd right
  scene.add(softFloor(9));
  const items = board.slice(0, 3).map((p, i) => { const [x, h, c] = spots[i], g = new T.Group(); g.position.x = x;
    const blk = ink(new T.Mesh(slab(2.4, h, .2, 2).rotateX(0), toon(css(c))), .03); blk.position.y = h / 2; g.add(blk);
    const nc = document.createElement('canvas'); nc.width = nc.height = 128; const x2 = nc.getContext('2d'); x2.font = '96px Anton'; x2.fillStyle = INK; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(i + 1, 64, 70);
    const nt = new T.CanvasTexture(nc); nt.colorSpace = T.SRGBColorSpace; const num = new T.Mesh(new T.PlaneGeometry(1.2, 1.2), new T.MeshBasicMaterial({ map: nt, transparent: true })); num.position.set(0, h / 2, 1.32); g.add(num);
    // avatar: a sticker card with the player's initial
    const ac = document.createElement('canvas'); ac.width = ac.height = 256; const x3 = ac.getContext('2d'); x3.fillStyle = CREAM; x3.strokeStyle = INK; x3.lineWidth = 14;
    x3.beginPath(); x3.roundRect(10, 10, 236, 236, 56); x3.fill(); x3.stroke(); x3.font = '150px Anton'; x3.fillStyle = INK; x3.textAlign = 'center'; x3.textBaseline = 'middle'; x3.fillText((p.name[0] || '?').toUpperCase(), 128, 142);
    const at = new T.CanvasTexture(ac); at.colorSpace = T.SRGBColorSpace; const av = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), new T.MeshBasicMaterial({ map: at, transparent: true, side: T.DoubleSide })); g.add(av);
    const name = tag(p.name, { font: '700 44px Inter', h: .55 }), pts = tag(`${p.score.toLocaleString('en-IN')} pts`, { font: '700 36px Inter', bg: INK, fg: CREAM, h: .42 }); g.add(name, pts);
    let crown; if (!i) { crown = ink(new T.Mesh(crownGeo(), toon('#F0B43C')), .08); g.add(crown); }
    scene.add(g); return { g, h, blk, num, av, name, pts, crown, d: [1.2, .6, 0][i] }; });
  // confetti: instanced paper bits, two bursts from the sides, then gravity, air drag and bounces off the blocks and the floor
  const N = slow ? 140 : 320, bits = new T.InstancedMesh(new T.PlaneGeometry(.16, .28), new T.MeshBasicMaterial({ side: T.DoubleSide }), N), cols = ['#FF8A3D', '#4DA3FF', '#FF6FA8', '#B9E86A', '#F0B43C', INK];
  const P = Array.from({ length: N }, (_, i) => { const side = i % 2 ? 1 : -1; bits.setColorAt(i, new T.Color(cols[i % cols.length]));
    return { p: new T.Vector3(side * (5.5 + Math.random()), .3 + Math.random(), Math.random() * 2 - 1), v: new T.Vector3(-side * (1 + Math.random() * 6), 8 + Math.random() * 8, (Math.random() - .5) * 4), r: new T.Euler(Math.random() * 6, Math.random() * 6, 0), w: new T.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8), rest: false }; });
  bits.instanceColor.needsUpdate = true; bits.visible = false; scene.add(bits);
  const o = new T.Object3D(), FIRE = 2.4;
  fx.update = (t, dt) => {
    const a = .5 + Math.sin(t * .2) * .25, d = 15 * Math.max(1, 1.25 / camera.aspect); camera.position.set(Math.sin(a - .5) * d, 6.5, Math.cos(a - .5) * d); camera.lookAt(0, 3, 0); // narrow phones: step back so all three blocks fit
    for (const x of items) { const k = ease((t - x.d) / .8), k2 = bounce((t - x.d - .6) / .9);
      x.g.position.y = (k - 1) * x.h; x.g.visible = k > 0; const top = x.h + .95;
      x.av.position.y = top + (1 - k2) * 8; x.av.visible = t > x.d + .6; x.av.lookAt(camera.position.x, x.av.position.y + x.g.position.y, camera.position.z);
      x.name.position.y = top + 1.15; x.pts.position.y = top + 1.65; x.name.material.opacity = x.pts.material.opacity = ease((t - x.d - 1.3) / .4);
      if (x.crown) { x.crown.position.y = top + 2.35 + Math.sin(t * 2) * .08; x.crown.rotation.y = t * 1.5; x.crown.visible = t > 2.2; x.crown.scale.setScalar(bounce((t - 2.2) / .6) || .001); } }
    if (t < FIRE) return; bits.visible = true;
    const steps = Math.ceil(dt / .02), h = dt / steps; // small fixed steps: the same fall on a fast laptop and a slow phone
    for (let i = 0; i < N; i++) { const b = P[i]; if (t - FIRE < (i % 40) * .01) continue;
      for (let k = 0; k < steps && !b.rest; k++) { const dt = h; b.v.y -= 9.8 * dt; b.v.multiplyScalar(1 - 1.6 * dt); b.v.y = Math.max(b.v.y, -2.2); // paper falls slowly
        b.p.addScaledVector(b.v, dt); b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; b.r.z += b.w.z * dt;
        const blk = items.find(x => Math.abs(b.p.x - x.g.position.x) < 1.2 && Math.abs(b.p.z) < 1.3 && b.p.y < x.h + .02 && b.p.y > x.h - .4), ground = blk ? blk.h + .02 : .02;
        if (b.p.y <= ground && b.v.y < 0) { b.p.y = ground; if (Math.abs(b.v.y) < 1.2) { b.rest = true; b.r.x = -Math.PI / 2; b.r.y = 0; } else b.v.y *= -.25; } }
      o.position.copy(b.p); o.rotation.copy(b.r); o.updateMatrix(); bits.setMatrixAt(i, o.matrix); }
    bits.instanceMatrix.needsUpdate = true;
  };
  return fx;
}
