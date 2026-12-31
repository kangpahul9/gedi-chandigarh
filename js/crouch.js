// Crouch: Z, or the button on a phone. Hips go down, feet stay where they step, the camera comes down with him, and police see him from closer only.
const Cro = {
  on: 0, k: 0, ok: () => !P.veh && !P.swim && !P.wet && !G.dance && !TK && !G.rite && !G.fade && !(G.vlt) && P.hp > 0,
  set(v) { this.on = v && this.ok() ? 1 : 0; document.documentElement.classList.toggle('cro', !!this.on); if (this.on && !B.crt) { B.crt = 1; bsave(); toast(TOUCH ? 'Crouched. Tap again to stand' : 'Crouched. Z again to stand') } },
  body(k) {
    const h = P.hu; h.world(); const F = ['L', 'R'].map(e => wpos(h, e + '_Foot')), d = .36 * k, s = Math.sin(h.g.rotation.y), c = Math.cos(h.g.rotation.y); h.B.Bip01.position.y -= d * 100 / (h.o.s || 1); if (!G.aim) h.B.Bip01.position.z -= 17 * k; if (!G.aim && !(P.act > 0) && h.B.Spine) { _q.setFromEuler(new T.Euler(0, 0, .5 * k)); h.B.Spine.quaternion.multiply(_q) } h.world(); ['L', 'R'].forEach((e, i) => h.reach(e + '_Thigh', e + '_Calf', e + '_Foot', F[i], V3(s + (i ? -c : c) * .25, .15, c + (i ? s : -s) * .25))); if (wcur && wcur.visible && wcur.parent == scene) wcur.position.y -= d
  }
};
{ const p0 = playerStep; playerStep = function (dt) { if (Cro.on && (!Cro.ok() || K.ShiftLeft || K.ShiftRight || P.vy > 0 || K.Space)) Cro.set(0); const x = P.x, z = P.z; p0(dt); Cro.k = clamp(Cro.k + (Cro.on ? dt : -dt) * 5, 0, 1); if (P.veh) { Cro.k = 0; return } if (Cro.on) { P.x = x + (P.x - x) * .58; P.z = z + (P.z - z) * .58; P.hu.g.position.x = P.x; P.hu.g.position.z = P.z } if (Cro.k > .01 && P.hu.g.visible) Cro.body(smooth(0, 1, Cro.k)) } }
{ const c0 = camera; camera = function (dt) { const d = P.veh ? 0 : .5 * smooth(0, 1, Cro.k); P.y -= d; c0(dt); P.y += d } }
{ const a0 = act; act = function (a) { if (a == 'crouch') { if (G.mode == 'play' && !Phone.on) Cro.set(!Cro.on); return } a0(a) }; KEYS.KeyZ = 'crouch' }
