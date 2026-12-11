// Lock It 3D moments (three.js): the homepage friends scene, the AtaaPataa reveal map, the Asli Rang Dikhao board and the winners' podium.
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
    me.update?.((now - t0) / 1000, step); renderer.render(scene, camera);
  };
  resize(); requestAnimationFrame(loop); return me;
}

// a floor that fades out at its edge, so it never ends in a hard line at the canvas border
function softFloor(R) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(200,188,166,.75)'); r.addColorStop(.6, 'rgba(200,188,166,.45)'); r.addColorStop(1, 'rgba(200,188,166,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const m = new T.Mesh(new T.CircleGeometry(R, 48), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; }
// ---------- homepage hero: friends join from their phones, answers race to the TV, one of them wins. Loops with a new winner. ----------
const crownGeo = () => new T.ExtrudeGeometry(new T.Shape([[-.7, 0], [.7, 0], [.85, .75], [.4, .35], [0, .9], [-.4, .35], [-.85, .75]].map(([a, b]) => new T.Vector2(a, b))), { depth: .2, bevelEnabled: false }).center();
export async function hero(host) {
  if (!host || host.querySelector('.fx3d')) return; host.classList.add('is3d');
  const fx = mount(host), { scene, camera } = fx; lights(scene); await fonts;
  const cols = ['--map', '--num', '--dahi', '--kbq'].map(css), NAMES = ['Priya', 'Arjun', 'Meera', 'Kabir'], LOOP = 10;
  scene.add(softFloor(7));
  // the TV everyone plays on, with a live score bar per friend
  const tv = new T.Group(); tv.position.set(0, 2.55, -2.2); scene.add(tv);
  tv.add(ink(new T.Mesh(slab(4.2, 2.6, .25, .25), toon(INK)), .02));
  const screen = new T.Mesh(new T.PlaneGeometry(3.8, 2.2), new T.MeshBasicMaterial({ color: CREAM })); screen.position.z = .2; tv.add(screen);
  const stand = ink(new T.Mesh(new T.CylinderGeometry(.12, .12, 1.3, 12), toon(INK)), .05); stand.position.y = -1.9; tv.add(stand);
  const bars = cols.map((c, i) => { const b = new T.Mesh(new T.BoxGeometry(.55, 1, .05).translate(0, .5, 0), new T.MeshBasicMaterial({ color: c })); b.position.set(-1.2 + i * .8, -.9, .24); tv.add(b); return b; });
  const friends = cols.map((c, i) => {
    const f = new T.Group(), x = -3.3 + i * 2.2, z = i === 1 || i === 2 ? 1.4 : .7; f.position.set(x, 0, z); f.rotation.y = -x * .12;
    const body = ink(new T.Mesh(new T.CapsuleGeometry(.48, .75, 6, 16), toon(c)), .05); body.position.y = .95;
    const head = ink(new T.Mesh(new T.SphereGeometry(.5, 24, 16), toon('#F6D7B8')), .05); head.position.y = 2.15;
    const eyeG = new T.SphereGeometry(.065, 10, 8), eyeM = new T.MeshBasicMaterial({ color: INK });
    for (const ex of [-.17, .17]) { const e = new T.Mesh(eyeG, eyeM); e.position.set(ex, 2.2, .45); f.add(e); }
    const smile = new T.Mesh(new T.TorusGeometry(.13, .03, 6, 16, Math.PI), eyeM); smile.position.set(0, 2.03, .47); smile.rotation.z = Math.PI; f.add(smile);
    const phone = ink(new T.Mesh(slab(.42, .72, .08, .07), toon(INK)), .08); phone.position.set(.12, 1.15, .62); phone.rotation.x = -.5;
    const glow = new T.Mesh(new T.PlaneGeometry(.34, .6), new T.MeshBasicMaterial({ color: '#555' })); glow.position.z = .05; phone.add(glow);
    const crown = ink(new T.Mesh(crownGeo(), toon('#F0B43C')), .08); crown.scale.setScalar(.5); crown.visible = false;
    const name = tag(NAMES[i], { h: .42 }); f.add(body, head, phone, crown, name);
    // the line from this friend's phone to the TV, and the answers that travel along it
    const from = new T.Vector3(x + .12, 1.3, z + .6), to = new T.Vector3(-1.2 + i * .8, 1.9, -2.0), mid = from.clone().lerp(to, .5).add(new T.Vector3(0, 2.2, 0));
    const curve = new T.QuadraticBezierCurve3(from, mid, to);
    const arc = new T.Mesh(new T.TubeGeometry(curve, 40, .045, 6), new T.MeshBasicMaterial({ color: c })); scene.add(arc); // drawn from the phone to the TV as they connect
    const orbs = Array.from({ length: 6 }, () => { const o = ink(new T.Mesh(new T.SphereGeometry(.13, 12, 8), toon(c)), .2); o.visible = false; scene.add(o); return o; });
    scene.add(f); return { f, body, head, phone, glow, crown, name, arc, curve, orbs, c, plan: [] };
  });
  // confetti for the winner
  const N = 90, bits = new T.InstancedMesh(new T.PlaneGeometry(.12, .2), new T.MeshBasicMaterial({ side: T.DoubleSide }), N), P = [], o3 = new T.Object3D(), confCols = ['#FF8A3D', '#4DA3FF', '#FF6FA8', '#B9E86A', '#F0B43C'];
  for (let i = 0; i < N; i++) { bits.setColorAt(i, new T.Color(confCols[i % 5])); P.push({ p: new T.Vector3(), v: new T.Vector3(), r: new T.Euler() }); } bits.instanceColor.needsUpdate = true; scene.add(bits);
  let loopN = -1, winner = 0;
  const newLoop = n => { loopN = n; winner = (n * 3 + 1) % 4; // a different winner each time
    friends.forEach((fr, i) => { const k = i === winner ? 6 : 2 + ((i + n) % 3); fr.plan = Array.from({ length: k }, (_, j) => 2.6 + j * (3.4 / k) + ((i * 7 + j * 3) % 5) * .08); fr.crown.visible = false; });
    const w = friends[winner].f.position; P.forEach(b => { b.p.set(w.x, 3, w.z); b.v.set((Math.random() - .5) * 5, 4 + Math.random() * 4, (Math.random() - .5) * 3); b.r.set(Math.random() * 6, Math.random() * 6, 0); }); };
  const ptr = { x: 0, y: 0 }, move = e => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; };
  addEventListener('pointermove', move, { passive: true }); const stop = fx.stop; fx.stop = () => { removeEventListener('pointermove', move); stop(); };
  fx.onResize = (w, h) => { const d = 10.8 * Math.max(1, 1.3 / (w / h)); camera.position.set(0, 3.8, d); };
  fx.update = (time, dt) => {
    const n = Math.floor(time / LOOP), t = time % LOOP; if (n !== loopN) newLoop(n);
    camera.position.x += (ptr.x * 1.2 + Math.sin(time * .2) * .6 - camera.position.x) * Math.min(1, dt * 2); camera.lookAt(0, 1.9, 0);
    const out = ease((t - 9.3) / .5); // everyone ducks out before the next game
    friends.forEach((fr, i) => {
      const join = .2 + i * .35, k = bounce((t - join) / .6) * (1 - out), won = i === winner && t > 6.6;
      fr.f.scale.setScalar(Math.max(.001, k)); fr.f.visible = k > .001;
      const hops = fr.plan.filter(p => t > p + .5 && t < p + .8).length, jump = won ? Math.abs(Math.sin((t - 6.6) * 6)) * .6 : hops * .15;
      fr.f.position.y = jump; fr.head.rotation.z = Math.sin(time * 2 + i) * .08; fr.body.rotation.z = Math.sin(time * 1.5 + i * 2) * .04;
      const on = t > join + .7; fr.glow.material.color.set(on ? fr.c : '#555');
      fr.arc.geometry.setDrawRange(0, 36 * Math.floor(40 * ease((t - join - .6) / .6) * (1 - out)));
      fr.name.position.set(0, 3.05, 0); fr.name.material.opacity = ease((t - join - .3) / .3);
      fr.crown.visible = won; if (won) { fr.crown.position.set(0, 2.85 + (1 - bounce((t - 6.6) / .6)) * 2, 0); fr.crown.rotation.y = time * 2; fr.name.position.y = 3.55; }
      let arrived = 0; fr.orbs.forEach((o, j) => { const p = fr.plan[j], q = p == null ? -1 : (t - p) / .7; o.visible = q > 0 && q < 1; if (o.visible) o.position.copy(fr.curve.getPoint(ease(q))); if (q >= 1) arrived++; });
      const target = Math.max(.02, arrived / 6 * 1.7) * (1 - out); bars[i].scale.y += (target - bars[i].scale.y) * Math.min(1, dt * 8);
    });
    const c = t > 6.7 && t < 9.6; bits.visible = c;
    if (c) for (let i = 0; i < N; i++) { const b = P[i]; b.v.y -= 9 * dt; b.v.multiplyScalar(1 - 1.4 * dt); b.p.addScaledVector(b.v, dt); if (b.p.y < .02) { b.p.y = .02; b.v.set(0, 0, 0); }
      b.r.x += dt * 6; b.r.y += dt * 4; o3.position.copy(b.p); o3.rotation.copy(b.r); o3.updateMatrix(); bits.setMatrixAt(i, o3.matrix); }
    bits.instanceMatrix.needsUpdate = true;
  };
  return fx;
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
