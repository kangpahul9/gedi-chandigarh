// Sitting properly: the height and depth of every real seat was measured once (see SEAT), so hips rest on the cushion and feet on the floor.
const seatKey = n => Math.round(n.x * 5) + ',' + Math.round(n.z * 5);
function seatFit(n) {
  const k0 = seatKey(n), h = n.hu, s = n.st ??= SEAT[k0] || 0;
  if (SEAT[k0] === 0) { n.anim = 'idle'; h.set('idle'); return } const k = h.c.hip * .66, B1 = h.B.Bip01; if (!s) { B1.position.y = Math.min(B1.position.y, k); return } const dy = s[0] - .45; B1.position.y = k + dy * 100 / (h.o.s || 1); h.g.position.x = n.x + Math.sin(n.h) * s[1]; h.g.position.z = n.z + Math.cos(n.h) * s[1];
  if (n.st == 0) return; if (Math.abs(dy) < .025 || hyp(n.x - cam.position.x, n.z - cam.position.z) > 24) return; h.world(); const f = dy > .18 ? .24 : 0, sn = Math.sin(n.h), cs = Math.cos(n.h); for (const e of ['L', 'R']) { const t = wpos(h, e + '_Foot'); t.y -= dy - f; h.reach(e + '_Thigh', e + '_Calf', e + '_Foot', t, V3(sn, .5, cs)) }
}
