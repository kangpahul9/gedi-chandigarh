// World kit: things you bump into, floors you stand on, and Frame, the local coordinate helper every building is made with.
window.WN = () => W.npcs; const solids = [], hash = new Map(), HC = 20, floors = [], fhash = new Map(), W = { lamps: [], npcs: [], hots: [], trees: [], pigeons: [], doors: [], barrels: [], indoor: [], bare: [] };
function solid(o) { // {x0,z0,x1,z1,h,y0} or {x,z,r,h,y0}; h is the top, y0 the underside
  solids.push(o); const b = o.r ? [o.x - o.r, o.z - o.r, o.x + o.r, o.z + o.r] : [o.x0, o.z0, o.x1, o.z1]; for (let i = Math.floor(b[0] / HC); i <= Math.floor(b[2] / HC); i++) for (let j = Math.floor(b[1] / HC); j <= Math.floor(b[3] / HC); j++) { const k = i * 4096 + j; (hash.get(k) || hash.set(k, []).get(k)).push(o) } return o
}
const near = (x, z) => hash.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC)) || [];
function pushOut(p, r, y = 0, tall = 1.5) { // push a circle standing at height y out of anything solid; returns the last hit
  let hit = null; for (let gx = -1; gx < 2; gx++) for (let gz = -1; gz < 2; gz++) {
    if ((gx || gz) && Math.floor((p.x + gx * r) / HC) == Math.floor(p.x / HC) && Math.floor((p.z + gz * r) / HC) == Math.floor(p.z / HC)) continue;
    for (const o of near(p.x + gx * r, p.z + gz * r)) {
      if (o.h <= y + .3 || (o.y0 || 0) >= y + tall || o.off || o.car && tall != 1.4) continue; let nx, nz, d;
      if (o.r) { nx = p.x - o.x; nz = p.z - o.z; const l = hyp(nx, nz) || .01; d = r + o.r - l; nx /= l; nz /= l } else { const qx = clamp(p.x, o.x0, o.x1), qz = clamp(p.z, o.z0, o.z1); nx = p.x - qx; nz = p.z - qz; const l = hyp(nx, nz); if (l > 1e-4) { d = r - l; nx /= l; nz /= l } else { const e = [[p.x - o.x0, -1, 0], [o.x1 - p.x, 1, 0], [p.z - o.z0, 0, -1], [o.z1 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; d = e[0] + r; nx = e[1]; nz = e[2] } }
      if (d > 0) { p.x += nx * d; p.z += nz * d; hit = { nx, nz, d, o } }
    }
  } return hit
}
// walkable floors above the ground. o: {x0,z0,x1,z1,y} flat, add y1 and ax:'x'|'z' for a ramp from y (low side of the axis) to y1; or {x,z,r,y,r0} a disc or ring
function floor(o) { floors.push(o); const b = o.r ? [o.x - o.r, o.z - o.r, o.x + o.r, o.z + o.r] : [o.x0, o.z0, o.x1, o.z1]; for (let i = Math.floor(b[0] / HC); i <= Math.floor(b[2] / HC); i++) for (let j = Math.floor(b[1] / HC); j <= Math.floor(b[3] / HC); j++) { const k = i * 4096 + j; (fhash.get(k) || fhash.set(k, []).get(k)).push(o) } }
function floorAt(x, z, y = 0) { let t = 0; for (const o of fhash.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC)) || []) { let h; if (o.r) { const d = hyp(x - o.x, z - o.z); if (d > o.r || d < (o.r0 || 0)) continue; if (o.sp) { const q = o.sp; let a = Math.atan2(x - o.x, z - o.z), b = -9; while (a > q.a0) a -= TAU; for (; a <= q.a1; a += TAU) if (a >= q.a0) { const v = lerp(q.y0, q.y1, (a - q.a0) / (q.a1 - q.a0)); if (v <= y + .55 && v > b) b = v } if (b < 0) continue; h = b } else h = o.y } else { if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1) continue; h = o.y1 === undefined ? o.y : lerp(o.y, o.y1, o.ax == 'x' ? (x - o.x0) / (o.x1 - o.x0) : (z - o.z0) / (o.z1 - o.z0)) } if (h <= y + .55 && h > t) t = h } return t }
function rayHit(o, d, max, skip) { // nearest wall along a ray: o,d are Vector3
  let best = max; const n = Math.ceil(max / 6), seen = new Set; for (let i = 0; i <= n; i++) { const s = i * 6; if (s > best + 12) break; const px = o.x + d.x * s, pz = o.z + d.z * s; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of near(px + a * 6, pz + b * 6)) { if (seen.has(q) || q.off) continue; seen.add(q); const y0 = q.y0 || 0; let x0, x1, z0, z1; if (q.r) { const cx = o.x - q.x, cz = o.z - q.z, A = d.x * d.x + d.z * d.z, B = cx * d.x + cz * d.z, D = B * B - A * (cx * cx + cz * cz - q.r * q.r); if (D < 0 || A < 1e-6) continue; const t = (-B - Math.sqrt(D)) / A, y = o.y + d.y * t; if (t > .01 && t < best && y > y0 && y < q.h) best = t; continue } x0 = q.x0; x1 = q.x1; z0 = q.z0; z1 = q.z1; let t0 = .01, t1 = best; for (const [s0, dd, lo, hi] of [[o.x, d.x, x0, x1], [o.y, d.y, y0, q.h], [o.z, d.z, z0, z1]]) { if (Math.abs(dd) < 1e-7) { if (s0 < lo || s0 > hi) { t0 = 1e9; break } continue } let a = (lo - s0) / dd, b = (hi - s0) / dd; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b) } if (t0 < t1 && t0 < best) best = t0 } } if (d.y < 0) best = Math.min(best, -o.y / d.y); return best
}
// A chunk collects shapes per material, then turns into meshes. 'near' chunks are only drawn close up.
class Chunk { constructor(det) { this.g = {}; this.det = det } m(k) { return this.g[k] || (this.g[k] = new CGeo(this.det)) } }
// Local frame: x runs right along a facade, y up, z out towards the viewer. Works at any of the four compass directions (or any angle for shapes, but solids need the four).
class Frame {
  constructor(ch, x, z, nx, nz, y = 0, dt) { Object.assign(this, { ch, x, z, nx, nz, y, dt: dt || ch }); this.ry = Math.atan2(nx, nz); this.rx = nz; this.rz = -nx }
  p(x, z) { return [this.x + this.rx * x + this.nx * z, this.z + this.rz * x + this.nz * z] }
  sub(x, z, turn = 0, y = 0) { const [a, b] = this.p(x, z), r = this.ry + turn * PI / 2; return new Frame(this.ch, a, b, Math.round(Math.sin(r)), Math.round(Math.cos(r)), this.y + y, this.dt) } // turn: quarter turns
  detail() { const f = Object.create(this); f.ch = this.dt; return f } // small things go into the near-only chunk
  shape(k, g, x, y, z, col, rx = 0, ry = 0, rz = 0) { const [a, b] = this.p(x, z), q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), this.ry).multiply(new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))), e = new T.Euler().setFromQuaternion(q, 'YXZ'); this.ch.m(k).add(g, col, a, this.y + y, b, e.x, e.y, e.z); return this }
  box(k, w, h, d, x, y, z, col, rx, ry, rz) { const g = new T.BoxGeometry(w, h, d); if (k == 'brick' || k == 'conc' || k == 'plas' || k == 'old' || k == 'raw') { const u = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const q = D[i >> 2]; u.setXY(i, u.getX(i) * q[0] + x, u.getY(i) * q[1]) } } return this.shape(k, g, x, y, z, col, rx, ry, rz) } // centre at x,y,z
  slab(k, x0, y0, z0, x1, y1, z1, col, faces) { const [a, b] = this.p(x0, z0), [c, d] = this.p(x1, z1); if (this.y + y0 < .3 && y1 - y0 < 9 || k == 'pave') W.bare.push([Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]); this.ch.m(k).mbox(Math.min(a, c), this.y + y0, Math.min(b, d), Math.max(a, c), this.y + y1, Math.max(b, d), col, faces); return this } // metre-textured block from corner to corner: use for brick, conc, plas, old, pave
  rbox(k, w, h, d, r, x, y, z, col, rx, ry, rz) { const t = new Geo().rbox(w, h, d, r, 0, 0, 0, 0xffffff), g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(t.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(t.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(t.u, 2)); return this.shape(k, g, x, y, z, col, rx, ry, rz) }
  cyl(k, r0, r1, h, x, y, z, col, seg = 12, rx, ry, rz, open) { return this.shape(k, new T.CylinderGeometry(r0, r1, h, seg, 1, !!open), x, y, z, col, rx, ry, rz) }
  ball(k, r, x, y, z, col, sx = 1, sy = 1, sz = 1, seg = 12) { return this.shape(k, new T.SphereGeometry(r, seg, Math.max(6, seg - 3)).scale(sx, sy, sz), x, y, z, col) }
  tor(k, R, r, x, y, z, col, rx, ry, rz, arc = TAU, a = 8, b = 24) { return this.shape(k, new T.TorusGeometry(R, r, a, b, arc), x, y, z, col, rx, ry, rz) }
  tube(k, pts, r, col, seg = 14, rs = 6) { return this.shape(k, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, r, rs), 0, 0, 0, col) }
  // flat picture or window. face: 0 out (towards viewer), 1 right, 2 back, 3 left
  panel(k, x, y, z, w, h, uv, col, face = 0) { const [a, b] = this.p(x, z), r = this.ry + face * PI / 2; this.ch.m(k).panel(a, this.y + y, b, w, h, Math.round(Math.sin(r)), Math.round(Math.cos(r)), uv, col); return this }
  window(x, y, z, w, h, face = 0) { return this.panel('win', x, y, z, w, h, null, new T.Color(sr(), w / 8, h / 8), face) }
  solid(x0, z0, x1, z1, h, y0 = 0) { const [a, b] = this.p(x0, z0), [c, d] = this.p(x1, z1); solid({ x0: Math.min(a, c), x1: Math.max(a, c), z0: Math.min(b, d), z1: Math.max(b, d), h: this.y + h, y0: this.y + y0 }); return this }
  post(x, z, r, h, y0 = 0) { const [a, b] = this.p(x, z); solid({ x: a, z: b, r, h: this.y + h, y0: this.y + y0 }); return this }
  floor(x0, z0, x1, z1, y, y1) { const [a, b] = this.p(x0, z0), [c, d] = this.p(x1, z1), o = { x0: Math.min(a, c), x1: Math.max(a, c), z0: Math.min(b, d), z1: Math.max(b, d), y: this.y + y }; if (y1 !== undefined) { const lx = this.nx == 0; o.ax = lx ? 'z' : 'x'; const s = lx ? d > b : c > a; o.y = this.y + (s ? y : y1); o.y1 = this.y + (s ? y1 : y) } floor(o); return this } // y1 makes a ramp that goes from y at z0 to y1 at z1
  disc(x, z, r, y, r0) { const [a, b] = this.p(x, z); floor({ x: a, z: b, r, y: this.y + y, r0 }); return this }
  lamp(x, y, z, s = 1, kind = 'in') { const [a, b] = this.p(x, z); W.lamps.push({ x: a, y: this.y + y, z: b, s, kind }); return this } // kind 'street' | 'in' | 'neon'
  npc(o, x, z, turn, anim, say) { const [a, b] = this.p(x, z); W.npcs.push({ o, x: a, y: this.y, z: b, h: this.ry + (turn || 0) * PI / 2, anim, say }); return this } // a person who stays here: o = Human options or null for random
  hot(x, y, z, r, s) { const [a, b] = this.p(x, z); W.hots.push([a, this.y + y, b, r, s]); return this } // hot air that bends the view
  tree(k, x, z, s = 1) { const [a, b] = this.p(x, z); W.trees.push({ k, x: a, z: b, y: this.y, s, r: sr(TAU) }); if (k != 'bush') solid({ x: a, z: b, r: .3 * s, h: this.y + 3, y0: this.y }); return this } // k: neem | peepal | safeda | bush
  indoor(x0, z0, x1, z1, y, h) { const [a, b] = this.p(x0, z0), [c, d] = this.p(x1, z1); W.indoor.push({ x0: Math.min(a, c), x1: Math.max(a, c), z0: Math.min(b, d), z1: Math.max(b, d), y: this.y + y, h: this.y + h }); return this } // tells the camera to stay under a ceiling
}
W.sv = []; function svAdd(k, x, z, y) { W.sv.push({ k, x, z, y }) }
