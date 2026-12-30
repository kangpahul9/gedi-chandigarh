// All sound is synthesised here: engine, horn, siren, crashes and two looping radio stations. A third station plays the player's own files.
const Snd = {
  st: 0, names: ['Radio off', 'Dhol FM', 'Tumbi Raat', 'Apni Pen Drive'], files: [], fi: 0,
  init() {
    if (this.c) return this.c.resume(); const c = this.c = new (window.AudioContext || webkitAudioContext)(); this.m = c.createGain(); this.m.gain.value = .7; const k = c.createDynamicsCompressor(); this.m.connect(k); k.connect(c.destination);
    this.mu = c.createGain(); this.mu.gain.value = 0; this.mu.connect(this.m); const n = this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.eg = c.createGain(); this.eg.gain.value = 0; this.ef = c.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 300; this.eo = [1, 1.51, .5].map((r, i) => { const o = c.createOscillator(); o.type = i == 1 ? 'square' : 'sawtooth'; o.connect(this.ef); o.start(); o.r = r; return o }); this.ef.connect(this.eg); this.eg.connect(this.m);
    this.sg = c.createGain(); this.sg.gain.value = 0; this.so = c.createOscillator(); this.so.type = 'triangle'; this.so.connect(this.sg); this.sg.connect(this.m); this.so.start();
    this.au = new Audio; this.au.onended = () => this.skip(1); this.nx = 0; this.bt = 0; setInterval(() => this.seq(), 60);
  },
  tone(f, t, len, ty, v, out, f1) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(out || this.m); o.start(t); o.stop(t + len + .02) },
  noise(t, len, v, f, q, out) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q || 1; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b); b.connect(g); g.connect(out || this.m); s.start(t, Math.random() * .5); s.stop(t + len) },
  crash(v) { if (!this.c) return; const t = this.c.currentTime, k = clamp(v / 18, .12, 1); this.noise(t, .35, .8 * k, 500, .6); this.noise(t, .16, .5 * k, 2600, 1); this.tone(90, t, .25, 'sine', .7 * k, 0, 40) },
  smack() { if (!this.c) return; const t = this.c.currentTime; this.noise(t, .09, .9, 1500, .8); this.tone(210, t, .08, 'triangle', .4, 0, 90) },
  shot(k, d = 0) { if (!this.c) return; const t = this.c.currentTime, v = clamp(1 - d / 160, .05, 1), big = { shotgun: 1.5, sniper: 1.7, katta: 1.2, rifle: .8, pistol: .8 }[k] || 1; this.noise(t, .05, .9 * v * big, 2400, .5); this.noise(t, .16 * big, .8 * v * big, 700, .5); this.noise(t + .04, .5 * big, .22 * v, 320, .4); this.tone(150, t, .12, 'triangle', .6 * v * big, 0, 45) },
  boom(d = 0) { if (!this.c) return; const t = this.c.currentTime, v = clamp(1 - d / 220, .08, 1); this.noise(t, 1.3, 1.1 * v, 160, .4); this.noise(t, .35, .9 * v, 900, .4); this.tone(70, t, .9, 'sine', 1 * v, 0, 24) },
  click() { if (!this.c) return; const t = this.c.currentTime; this.noise(t, .03, .4, 3200, 3); this.noise(t + .16, .03, .4, 2400, 3) },
  thunder() { if (!this.c) return; const t = this.c.currentTime + rnd(.6, 2); this.noise(t, 3, .5, 90, .5); this.noise(t + .3, 2.2, .3, 180, .5) },
  step(w) { if (!this.c) return; const t = this.c.currentTime; this.noise(t, w ? .1 : .05, w ? .1 : .06, w ? 1800 : 700, .8) },
  flap() { if (!this.c) return; const t = this.c.currentTime; for (let i = 0; i < 9; i++) this.noise(t + i * .055, .04, .13 * (1 - i / 10), 900 + i * 60, 1.2) },
  amb(rain, wind, near) { if (!this.c) return; if (!this.rn) { const mk = (f, q) => { const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.nb; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.m); s.start(0, Math.random()); return g }; this.rn = mk(2600, .35); this.wn = mk(260, .5); this.cr = mk(480, .7) } const t = this.c.currentTime; this.rn.gain.setTargetAtTime(rain * .16, t, .6); this.wn.gain.setTargetAtTime(.012 + wind * .06, t, .4); this.cr.gain.setTargetAtTime(near * .035, t, .8) },
  coin() { if (!this.c) return; const t = this.c.currentTime; [784, 988, 1319].forEach((f, i) => this.tone(f, t + i * .08, .3, 'triangle', .22)) },
  horn(ty) { if (!this.c) return; const t = this.c.currentTime; if (ty == 'truck' || ty == 'bus' || ty == 'tractor' || ty == 'jeep' || ty == 'suv' || ty == 'gclass') [440, 554, 659, 554, 440].forEach((f, i) => { this.tone(f, t + i * .13, .15, 'square', .1); this.tone(f * 1.5, t + i * .13, .15, 'sawtooth', .05) }); else { const f = ty == 'auto' ? 330 : 415; this.tone(f, t, .32, 'square', .13); this.tone(f * 1.26, t, .32, 'sawtooth', .09) } },
  // horns from the street, quieter with distance
  whistle() { if (!this.c) return; const t = this.c.currentTime; for (const [o, l] of [[0, .18], [.24, .5]]) { this.tone(2350, t + o, l, 'sine', .16); this.tone(2480, t + o, l, 'triangle', .07) } },
  far(ty, d) { if (!this.c) return; const t = this.c.currentTime, v = .07 * clamp(1 - d / 75, 0, 1), f = { scooty: 520, auto: 330, erick: 610, bike: 470, cg: 500, bus: 262, truck: 247 }[ty] || rnd(370, 450), n = Math.random() < .45 ? 2 : 1; for (let i = 0; i < n; i++) { const L = n > 1 ? .13 : rnd(.18, .5); this.tone(f, t + i * .2, L, 'square', v); this.tone(f * 1.26, t + i * .2, L, 'sawtooth', v * .7) } },
  engine(v, on) { if (!this.c) return; const t = this.c.currentTime; if (!on) return this.eg.gain.setTargetAtTime(0, t, .1); const s = Math.abs(v.sp), gear = s % 9 / 9, f = v.V.eng * (.55 + gear * .75 + s * .018); this.eo.forEach(o => o.frequency.setTargetAtTime(f * o.r, t, .05)); this.ef.frequency.setTargetAtTime(260 + s * 28 + Math.abs(v.thr) * 260, t, .08); this.eg.gain.setTargetAtTime(v.hp > 0 ? .055 + Math.abs(v.thr) * .05 : 0, t, .08) },
  siren(d) { if (!this.c) return; const t = this.c.currentTime; this.so.frequency.setTargetAtTime(650 + 330 * Math.sin(t * 5), t, .03); this.sg.gain.setTargetAtTime(d < 130 ? .1 * (1 - d / 130) : 0, t, .15) },
  vol(on) { if (!this.c) return; this.mu.gain.setTargetAtTime(on ? .55 : 0, this.c.currentTime, .15); if (this.st == 3 && this.files.length) { if (on && this.au.paused) this.au.play().catch(() => { }); if (!on) this.au.pause() } else if (!this.au.paused) this.au.pause() },
  next() { this.st = (this.st + 1) % 4; if (this.st == 3 && this.files.length) this.play(this.fi) },
  skip(d) { const n = this.files.length; if (!n) return; if (this.st != 3) { this.st = 3; d = 0 } this.play((this.fi + d + n) % n); toast('♪ ' + this.files[this.fi].n.replace(/\.[^.]+$/, '')) },
  play(i) { if (!this.files.length) return; this.fi = i % this.files.length; this.au.src = this.files[this.fi].url; this.au.volume = .7; if (this.st == 3) this.au.play().catch(() => { }) },
  seq() { // swung eight-step dhol groove with a plucked tumbi riff, scheduled a little ahead
    const c = this.c; if (c.currentTime > this.nx + .5) this.nx = c.currentTime + .05; if (this.st != 1 && this.st != 2) return; const slow = this.st == 2, sd = slow ? .2 : .155, O = this.mu;
    while (this.nx < c.currentTime + .22) {
      const i = this.bt % 8, bar = this.bt >> 3, t = this.nx; this.bt++; this.nx += sd * (i % 2 ? .78 : 1.22);
      const bass = [1, .5, 0, 0, 0, 0, 1, .4][i], tr = [1, 0, .9, .35, .9, .3, 0, .9][i]; if (bass) this.tone(i % 6 ? 92 : 78, t, .3, 'sine', bass * .95, O, 46); if (tr) { this.noise(t, .055, tr * .55, 2300, 2.2, O); this.tone(410, t, .06, 'triangle', tr * .3, O, 300) }
      if (!slow && bar % 4 == 3 && i > 3) this.noise(t + sd * .5, .05, .5, 2600, 2, O); if (i == 4) this.noise(t, .12, .3, 1200, .7, O);
      const R = slow ? [[0, -1, 3, 2, -1, 0, -1, -2], [3, -1, 5, 3, 2, -1, 0, -1], [0, -1, 0, 2, 3, -1, 2, -1], [-2, -1, 0, -1, -1, -1, 0, 0]] : [[0, 0, 3, 0, 5, 3, 2, 0], [0, 0, 3, 5, 7, 5, 3, 2], [7, 7, 5, 7, 8, 7, 5, 3], [5, 3, 2, 3, 0, -1, 0, -1]], q = R[(bar >> (slow ? 0 : 1)) % 4][i], rest = q == -1;
      if (!rest && (slow || bar % 8 > 1)) { const f = (slow ? 293.7 : 392) * Math.pow(2, q / 12); this.tone(f, t, .22, 'sawtooth', .11, O); this.tone(f * 2.003, t, .13, 'square', .05, O) } if (i % 4 == 0) this.tone((slow ? 73.4 : 98) * Math.pow(2, [0, 0, -2, -4][(bar >> 1) % 4] / 12), t, .42, 'triangle', .4, O);
    }
  }
};
