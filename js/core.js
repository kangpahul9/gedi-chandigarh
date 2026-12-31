// Helpers shared by every file: maths, seeded random, geometry builder, canvas textures, settings, asset loading.
const T = THREE, PI = Math.PI, TAU = PI * 2, $ = i => document.getElementById(i);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
const hyp = Math.hypot, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const angd = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d };
const SEED = 1717; let _s = SEED; // the whole city grows from this one number
const sr = (a = 1, b) => { _s = (_s * 16807) % 2147483647; const r = _s / 2147483647; return b === undefined ? r * a : a + r * (b - a) }, sp = a => a[Math.floor(sr(a.length))];
const _cc = {}, C = h => _cc[h] || (_cc[h] = new T.Color(h));
const TOUCH = matchMedia('(pointer:coarse)').matches || window.__TOUCH;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .15, 2600), env = { n: 0, d: new T.Vector3(.5, .6, .3), wet: 0, rain: 0, fog: 0 };

// ---- quality: every effect is a switch the settings screen can flip ----
let TIERS = {
  low: { dpr: 1, shadow: 1024, cascades: 1, far: 60, ao: 0, vol: 0, ssr: 0, bloom: 1, blur: 0, msaa: 0, grass: 0, peds: 12, cars: 12, lights: 2, mirror: 0, pom: 0, detail: 130, cloud: 1 },
  medium: { dpr: 1.15, shadow: 1024, cascades: 2, far: 110, ao: 1, vol: 1, ssr: 0, bloom: 1, blur: 1, msaa: 2, grass: 7000, peds: 20, cars: 19, lights: 4, mirror: 1, pom: 0, detail: 190, cloud: 1 },
  high: { dpr: 1.5, px: 3.2e6, shadow: 2048, cascades: 3, far: 170, ao: 1, vol: 1, ssr: 1, bloom: 1, blur: 1, msaa: 4, grass: 16000, peds: 30, cars: 27, lights: 6, mirror: 1, pom: 1, detail: 260, cloud: 1 },
  ultra: { dpr: 2, px: 4.9e6, shadow: 4096, cascades: 3, far: 240, ao: 1, vol: 1, ssr: 1, bloom: 1, blur: 1, msaa: 4, grass: 30000, peds: 42, cars: 36, lights: 6, mirror: 1, pom: 1, detail: 360, cloud: 1 }
};
// phones keep every level inside a browser tab's memory: the city is always the packed one, and the level only changes how it is drawn
if (TOUCH) TIERS = {
  low: TIERS.low,
  medium: { dpr: 1.5, px: 1.1e6, shadow: 1024, cascades: 1, far: 70, ao: 1, vol: 0, ssr: 0, bloom: 1, blur: 0, msaa: 0, grass: 3500, peds: 14, cars: 13, lights: 3, mirror: 0, pom: 0, detail: 135, cloud: 1 },
  high: { dpr: 2, px: 1.6e6, shadow: 1536, cascades: 2, far: 110, ao: 1, vol: 1, ssr: 0, bloom: 1, blur: 0, msaa: 2, grass: 6500, peds: 17, cars: 15, lights: 4, mirror: 0, pom: 0, detail: 145, cloud: 1 },
  ultra: { dpr: 2.25, px: 1.85e6, shadow: 2048, cascades: 2, far: 125, ao: 1, vol: 1, ssr: 0, bloom: 1, blur: 0, msaa: 2, grass: 8000, peds: 18, cars: 16, lights: 4, mirror: 0, pom: 0, detail: 155, cloud: 1 }
};
// first visit on a computer: look at the graphics chip and start on a level it can hold. A level the player picks always wins
const gpuTier = () => { let g, n = ''; try { const c = document.createElement('canvas'); g = c.getContext('webgl2'); if (!g) { window.NOGL = 1; return 'low' } const x = g.getExtension('WEBGL_debug_renderer_info'); n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext() } catch (e) { }
  window.GPU = n; if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(n)) { window.SOFTGL = 1; return 'low' }
  if ((navigator.deviceMemory || 8) <= 4 || /Intel.*(HD Graphics|UHD Graphics(?! [67][5-9]\d)|GMA)|Radeon.*\bR[2-5]\b|Vega [2-6]\b|Radeon HD|GeForce (GT )?[5-9]\d\dM?\b|GeForce MX1|Mali|Adreno/i.test(n)) return 'low';
  if (/Intel|Iris|Radeon(\(TM\)|™)? (Graphics|Vega)|GeForce MX|GeForce (GTX )?(9[0-6]0MX?|[67][0-6]0|1050)\b/i.test(n) && !/Arc.*[AB]\d{3}/i.test(n)) return 'medium'; return 'high' };
let tier = TOUCH ? 'low' : 'high', auto = 0; try { if (!TOUCH && !window.__TIER && !window.__TEST && !localStorage.getItem('gedi-tier')) { tier = gpuTier(); auto = 1 } } catch (e) { } try { tier = localStorage.getItem('gedi-tier') || tier } catch (e) { } if (window.__TIER) tier = window.__TIER;
// if the phone closed the page last time (nothing said goodbye), start one level lower instead of crashing again
let fellBack = ''; const RUN = 'gedi-run', mark = v => { try { v ? localStorage.setItem(RUN, tier) : localStorage.removeItem(RUN) } catch (e) { } };
if (TOUCH && !window.__TIER) { try { const r = localStorage.getItem(RUN), O = ['low', 'medium', 'high', 'ultra'], i = O.indexOf(r); if (i >= 0) { if (i > 0 && O.indexOf(tier) >= i) { fellBack = r; tier = O[i - 1]; localStorage.setItem('gedi-tier', tier) } else if (i == 0) fellBack = 'low'; localStorage.removeItem(RUN) } } catch (e) { } addEventListener('pagehide', () => mark(0)); document.addEventListener('visibilitychange', () => { if (window.BUILD) mark(document.visibilityState == 'visible') }) }
const LITE = TOUCH || tier == 'low', Qy = Object.assign({}, TIERS[tier] || TIERS.high); if (fellBack == 'low') Object.assign(Qy, { dpr: .8, detail: 105, peds: 9, cars: 9 });

class Geo { // merges many shapes into one mesh, with vertex colours
  constructor() { this.p = []; this.n = []; this.u = []; this.c = [] }
  quad(a, b, c, d, n, uv, col) {
    const k = col && col.isColor ? col : C(col === undefined ? 0xffffff : col), P = this.p, N = this.n, U = this.u, K = this.c, v = [a, b, c, a, c, d], w = [0, 1, 2, 0, 2, 3];
    for (let i = 0; i < 6; i++) { const q = v[i], t = uv[w[i]]; P.push(q[0], q[1], q[2]); N.push(n[0], n[1], n[2]); U.push(t[0], t[1]); K.push(k.r, k.g, k.b) } return this;
  }
  panel(x, y, z, w, h, nx, nz, uv, col) { const rx = nz * w / 2, rz = -nx * w / 2, a = y - h / 2, b = y + h / 2, [u0, v0, u1, v1] = uv || [0, 0, 1, 1]; return this.quad([x - rx, a, z - rz], [x + rx, a, z + rz], [x + rx, b, z + rz], [x - rx, b, z - rz], [nx, 0, nz], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], col) }
  flat(x0, z0, x1, z1, y, uv, col, dn) { return dn ? this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0], uv || [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], col) : this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], uv || [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]], col) }
  // box whose texture coordinates are metres, so real materials keep their true size
  mbox(x0, y0, z0, x1, y1, z1, col, faces = 63) {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, X = (x0 + x1) / 2, Y = (y0 + y1) / 2, Z = (z0 + z1) / 2;
    if (faces & 1) this.panel(X, Y, z1, w, h, 0, 1, [x0, y0, x1, y1], col); if (faces & 2) this.panel(X, Y, z0, w, h, 0, -1, [x0, y0, x1, y1], col);
    if (faces & 4) this.panel(x1, Y, Z, d, h, 1, 0, [z0, y0, z1, y1], col); if (faces & 8) this.panel(x0, Y, Z, d, h, -1, 0, [z0, y0, z1, y1], col);
    if (faces & 16) this.flat(x0, z0, x1, z1, y1, null, col); if (faces & 32) this.flat(x0, z0, x1, z1, y0, null, col, 1); return this;
  }
  add(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
    if (g.index) g = g.toNonIndexed(); else g = g.clone(); g.applyMatrix4(m); const k = C(col === undefined ? 0xffffff : col), P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv && g.attributes.uv.array;
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]) } for (let i = 0; i < P.length / 3; i++) { this.c.push(k.r, k.g, k.b); this.u.push(U ? U[i * 2] : 0, U ? U[i * 2 + 1] : 0) } return this;
  }
  box(w, h, d, x, y, z, col, rx, ry, rz) { return this.add(new T.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz) }
  cyl(r0, r1, h, x, y, z, col, seg = 12, rx, ry, rz, open) { return this.add(new T.CylinderGeometry(r0, r1, h, seg, 1, !!open), col, x, y, z, rx, ry, rz) }
  ball(r, x, y, z, col, sx = 1, sy = 1, sz = 1, seg = 12) { return this.add(new T.SphereGeometry(r, seg, Math.max(6, seg - 3)).scale(sx, sy, sz), col, x, y, z) }
  tor(R, r, x, y, z, col, rx, ry, rz, arc = TAU, a = 8, b = 24) { return this.add(new T.TorusGeometry(R, r, a, b, arc), col, x, y, z, rx, ry, rz) }
  tube(pts, r, col, seg = 14, rs = 7) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, r, rs), col) }
  // rounded box
  rbox(w, h, d, r, x, y, z, col, rx, ry, rz) { const s = 3, g = new T.BoxGeometry(w, h, d, s * 2 + 1, s * 2 + 1, s * 2 + 1), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3, q = new T.Vector3; const H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H); for (let i = 0; i < p.count; i++) { const a = [p.getX(i), p.getY(i), p.getZ(i)].map((e, j) => { const t = e / H[j]; const k = Math.round((t + 1) / 2 * (s * 2 + 1)); const sg = k <= s ? -1 : 1, m = k <= s ? s - k : k - s - 1; return [sg * (H[j] - r), sg * m / s] }); q.set(a[0][0], a[1][0], a[2][0]); v.set(a[0][1], a[1][1], a[2][1]); const f = [p.getX(i) / H[0], p.getY(i) / H[1], p.getZ(i) / H[2]]; const M = Math.max(...f.map(Math.abs)); f.forEach((e, j) => { if (Math.abs(e) > M - 1e-4) v.setComponent(j, Math.sign(e)) }); v.normalize(); p.setXYZ(i, q.x + v.x * r, q.y + v.y * r, q.z + v.z * r); n.setXYZ(i, v.x, v.y, v.z) } return this.add(g, col, x, y, z, rx, ry, rz) }
  prof(pts, w, col, x = 0, bev = .05) { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), g = new T.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 3 }); g.translate(0, 0, -w / 2 + bev).rotateY(-PI / 2); return this.add(g, col, x) }
  build() { const g = new T.BufferGeometry, f = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(a, s)), c = new Uint8Array(this.c.length), n = new Int8Array(this.n.length); for (let i = 0; i < c.length; i++) c[i] = clamp(this.c[i], 0, 1) * 255; for (let i = 0; i < n.length; i++) n[i] = this.n[i] * 127; g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3, true)); f('uv', new Float32Array(this.u), 2); g.setAttribute('color', new T.BufferAttribute(c, 3, true)); g.computeBoundingSphere(); this.p = this.n = this.u = this.c = null; return g }
}
// ---- city meshes: the same shapes, but in packed, indexed memory (about a fifth of the size), so phones survive the build ----
const LOWT = () => LITE;
class Buf { constructor(A, k, n = 768) { this.A = A; this.k = k; this.a = new A(n); this.length = 0 }
  need(n) { if (n > this.a.length) { const b = new this.A(Math.max(n, Math.ceil(this.a.length * 1.5))); b.set(this.a.subarray(0, this.length)); this.a = b } }
  push(...v) { this.need(this.length + v.length); for (const q of v) this.a[this.length++] = this.k == 1 ? q : this.k == 255 ? clamp(q, 0, 1) * 255 : clamp(q, -1, 1) * 127 }
  p3(x, y, z) { const n = this.length; this.need(n + 3); const a = this.a, k = this.k; if (k == 1) { a[n] = x; a[n + 1] = y; a[n + 2] = z } else if (k == 255) { a[n] = clamp(x, 0, 1) * 255; a[n + 1] = clamp(y, 0, 1) * 255; a[n + 2] = clamp(z, 0, 1) * 255 } else { a[n] = x * 127; a[n + 1] = y * 127; a[n + 2] = z * 127 } this.length = n + 3 }
  p2(x, y) { const n = this.length; this.need(n + 2); this.a[n] = x; this.a[n + 1] = y; this.length = n + 2 }
  p1(x) { this.need(this.length + 1); this.a[this.length++] = x }
  done() { return this.a.slice(0, this.length) } }
class CGeo extends Geo {
  constructor(det) { super(); this.p = new Buf(Float32Array, 1); this.n = new Buf(Int8Array, 127); this.u = new Buf(Float32Array, 1, 512); this.c = new Buf(Uint8Array, 255); this.ix = new Buf(Uint32Array, 1); this.vn = 0; this.det = det }
  sync() { const n = this.p.length / 3; for (; this.vn < n; this.vn++) this.ix.p1(this.vn) } // vertices written straight in by older helpers become plain triangles
  vert(x, y, z, nx, ny, nz, u, v, r, g, b) { this.p.p3(x, y, z); this.n.p3(nx, ny, nz); this.u.p2(u, v); this.c.p3(r, g, b); return this.vn++ }
  quad(a, b, c, d, n, uv, col) { this.sync(); const k = col && col.isColor ? col : C(col === undefined ? 0xffffff : col), o = this.vn, q = [a, b, c, d]; for (let i = 0; i < 4; i++) this.vert(q[i][0], q[i][1], q[i][2], n[0], n[1], n[2], uv[i][0], uv[i][1], k.r, k.g, k.b); this.ix.p3(o, o + 1, o + 2); this.ix.p3(o, o + 2, o + 3); return this }
  add(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    this.sync(); const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv && g.attributes.uv.array, ns = g.attributes.normal.normalized ? 1 / 127 : 1, n = g.attributes.position.count, I = g.index && g.index.array;
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).elements, k = C(col === undefined ? 0xffffff : col), o = this.vn;
    for (let i = 0; i < n; i++) { const j = i * 3, X = P[j], Y = P[j + 1], Z = P[j + 2], A = N[j] * ns, B = N[j + 1] * ns, D = N[j + 2] * ns; this.vert(m[0] * X + m[4] * Y + m[8] * Z + x, m[1] * X + m[5] * Y + m[9] * Z + y, m[2] * X + m[6] * Y + m[10] * Z + z, m[0] * A + m[4] * B + m[8] * D, m[1] * A + m[5] * B + m[9] * D, m[2] * A + m[6] * B + m[10] * D, U ? U[i * 2] : 0, U ? U[i * 2 + 1] : 0, k.r, k.g, k.b) }
    if (I) { this.ix.need(this.ix.length + I.length); for (let i = 0; i < I.length; i++) this.ix.p1(I[i] + o) } else for (let i = 0; i < n; i++) this.ix.p1(o + i); return this
  }
  build() { this.sync(); const g = new T.BufferGeometry, n = this.p.length / 3; g.setAttribute('position', new T.BufferAttribute(this.p.done(), 3)); this.p = { length: 0 }; g.setAttribute('normal', new T.BufferAttribute(this.n.done(), 3, true)); this.n = null; g.setAttribute('uv', new T.BufferAttribute(this.u.done(), 2)); this.u = null; g.setAttribute('color', new T.BufferAttribute(this.c.done(), 3, true)); this.c = null; g.setIndex(new T.BufferAttribute(n < 65536 ? Uint16Array.from(this.ix.a.subarray(0, this.ix.length)) : this.ix.done(), 1)); this.ix = null; g.computeBoundingSphere();
    if (LOWT()) { const f = function () { this.array = null }; for (const k in g.attributes) g.attributes[k].onUpload(f); g.index.onUpload(f) } return g }
}
function canvasTex(w, h, draw, rep = true, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; if (LITE && w * h > 5e5) t.onUpdate = () => { c.width = c.height = 1 }; return t }

// ---- loading, with real progress ----
const Load = { got: 0, all: 31.8e6, bar() { if (window.FAILED) return; const k = clamp(this.got / this.all, 0, 1); $('lb').style.width = k * 100 + '%'; $('ld').textContent = k < 1 ? `Loading Chandigarh, ${Math.round(k * 100)}%` : 'Building the city' } };
async function fetchBuf(u) { u = window.PMAP?.[u] || u; if (window.PACK?.[u]) { const b = atob(PACK[u]), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); delete PACK[u]; Load.got += o.length; Load.bar(); await new Promise(r => setTimeout(r)); return o.buffer } const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); if (/\/b\d+\.json$/.test(u)) { // packed bytes: decoded piece by piece as they arrive
    const rd = r.body.getReader(), td = new TextDecoder; let o = null, n = 0, s = '', q = 0; for (; ;) { const { done, value } = await rd.read(); if (value) { s += td.decode(value, { stream: true }); Load.got += value.length * .75; Load.bar() } if (!o) { const m = /^\[(\d+),"/.exec(s); if (m) { o = new Uint8Array(+m[1]); s = s.slice(m[0].length) } } if (o) { const e = s.indexOf('"'), k = e >= 0 ? e : s.length & ~3; if (k) { const b = atob(s.slice(0, k)); for (let i = 0; i < b.length; i++) o[n++] = b.charCodeAt(i); s = e >= 0 ? '' : s.slice(k) } } if (done) break } if (n != o.length) throw new Error(u + ' cut short'); return o.buffer }
  const rd = r.body.getReader(), a = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; a.push(value); n += value.length; Load.got += value.length; Load.bar() } const o = new Uint8Array(n); n = 0; for (const c of a) { o.set(c, n); n += c.length } return o.buffer }
const fetchJson = async u => JSON.parse(new TextDecoder().decode(await fetchBuf(u)));
let texQ = 0; const texW = []; async function loadTex(u, o = {}) { const lo = LITE, sz = tier == 'ultra' ? 640 : 512; while (texQ >= (lo ? 3 : 99)) await new Promise(r => texW.push(r)); texQ++; try { return await loadTex1(u, o, sz) } finally { texQ--; texW.shift()?.() } }
async function loadTex1(u, o, sz) { if (/sher_h\./.test(u)) sz = 1024; const b = await createImageBitmap(new Blob([await fetchBuf(u)], { type: 'image/webp' }), { imageOrientation: o.flip === false ? 'none' : 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(LITE ? { resizeWidth: sz, resizeHeight: sz, resizeQuality: 'medium' } : {}) }); const t = new T.Texture(b); t.flipY = false; if (o.srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = tier == 'low' ? 2 : LITE ? 6 : 12; t.needsUpdate = true; t.onUpdate = LITE && !/_h\.webp|shoe_/.test(u) ? () => b.close?.() : () => { }; return t }
const Tx = {};
async function loadAll() {
  const L = []; for (const n of ['asphalt_02', 'asphalt_04', 'brick_pavement_02', 'brick_wall_001', 'brushed_concrete', 'beige_wall_001', 'blue_plaster_weathered', 'brown_mud_dry', 'brown_mud_leaves_01', 'bark_brown_02']) for (const k of ['c', 'n', 'r']) L.push(loadTex(`assets/tex/${n}_${k}.webp`, { srgb: k == 'c' }).then(t => Tx[n + '_' + k] = t));
  for (const n of ['grass_c', 'ash_leaf', 'oak_leaf', 'neem_leaf']) L.push(loadTex(`assets/tex/${n}.webp`, { srgb: 1 }).then(t => Tx[n] = t));
  for (const n of ['Barrel_01', 'Barrel_02', 'brass_pot_01']) for (const k of ['c', 'n', 'r']) L.push(loadTex(`assets/props/${n}_${k}.webp`, { srgb: k == 'c', flip: false }).then(t => Tx[n + '_' + k] = t));
  L.push(loadTex('assets/env/tank.webp', { srgb: 1, flip: false }).then(t => Tx.tank5 = t));
  const J = {}; L.push(fetchJson('assets/people/pagg.json').then(j => J.pagg = j)); L.push(fetchJson('assets/people/sher.json').then(j => J.sher = j)); L.push(fetchJson('assets/people/shoe.json').then(j => J.shoe = window.SHOEJ = j)); for (const k of ['m', 'd', 'n']) L.push(loadTex(`assets/people/shoe_${k}.webp`, { srgb: 0 }).then(t => Tx['shoe_' + k] = t)); for (const k of ['h', 'hn']) L.push(loadTex(`assets/people/sher_${k}.webp`, { srgb: k == 'h' }).then(t => Tx['p_sher_' + k] = t)); for (const k of ['c', 'n']) L.push(loadTex(`assets/people/pagg_${k}.webp`, { srgb: 0 }).then(t => { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; Tx['pagg_' + k] = t })); for (const [k, u] of [['people', 'assets/people/people'], ['trees', 'assets/trees'], ['props', 'assets/props/props'], ['env', 'assets/env/env'], ['veh', 'assets/veh/veh']]) L.push(Promise.all([fetchJson(u + '.json'), fetchBuf(u + '.bin')]).then(([j, b]) => J[k] = { j, b }));
  const P = 'hero jacket blazer shirt uncle babu suit white cop f_suit f_top f_jkt f_tee f_blz f_biz'.split(' '), O = 'blazer shirt uncle f_suit f_top f_jkt f_tee f_blz f_biz'.split(' ');
  for (const p of P) for (const k of ['b', 'h', 'bn', 'hn']) L.push(loadTex(`assets/people/${p}_${k}.webp`, { srgb: k.length == 1 }).then(t => Tx['p_' + p + '_' + k] = t)); for (const p of O) L.push(loadTex(`assets/people/${p}_o.webp`, { srgb: 1 }).then(t => Tx['p_' + p + '_o'] = t));
  await Promise.all(L); return J;
}
const view = (b, [o, n], Ty) => new Ty(b, o, n);
