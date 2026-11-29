/* Welt 12: Fisch angeln – den Haken mit dem Finger durchs Wasser führen und den Fisch mit der richtigen Zahl fangen. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  var COLS = [[C.orange, C.orangeD], [C.pink, C.pinkD], [C.blue, C.blueD], [C.yellow, C.yellowD]];
  function Fish(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.fish = []; this.hx = w * 0.5; this.hy = h * 0.4; this.tx = this.hx; this.ty = this.hy; this.locked = true; this.bucket = 0; this.qn = 0; this.reel = null; }
  var P = Fish.prototype; U.base(P);
  P.water = function () { return this.h * 0.3; };
  P.rod = function () { return { x: this.w * 0.5, y: this.water() - 70 }; };
  P.question = function (q, ch) {
    this.q = q; this.locked = false; this.t0 = this.t; this.qn++; var self = this, wy = this.water();
    var lanes = U.shuffle([0, 1, 2]);
    this.fish = ch.map(function (v, i) { var dir = Math.random() < 0.5 ? -1 : 1; return { v: v, y: wy + (self.h - wy) * (0.25 + lanes[i] * 0.25), x: rnd(0.15, 0.85) * self.w, vx: dir * rnd(35, 60), st: 0, c: COLS[i % 4], ph: rnd(0, 6) }; });
  };
  P.pointer = function (type, x, y) { if (type === 'down') this.tapT = this.t; if (type === 'down' || type === 'move' && this.hold) { this.hold = true; this.tx = clamp(x, 20, this.w - 20); this.ty = clamp(y, this.water() + 20, this.h - 20); } if (type === 'up') this.hold = false; };
  P.test = function (wrong) { if (this.locked || this.reel || this.t - (this.tapT || -9) < 1.2) return null; var q = this.q, f = this.fish.filter(function (f) { return (f.v === q.answer) !== !!wrong && f.st === 0; })[0]; if (!f) return null; return { action: 'tap', x: clamp(f.x + f.vx * 0.5, 40, this.w - 40), y: f.y }; };
  P.correct = function () { this.reel = this.got; this.got.st = 2; this.bucket++; root.Sfx && root.Sfx.play('star'); this.ready(1300); };
  P.wrong = function () { var f = this.got, q = this.q; f.st = 3; f.vx = (f.vx > 0 ? 1 : -1) * 260; this.parts.burst(f.x, f.y, 8, ['#fff', '#bfe3ff'], 140); root.Sfx && root.Sfx.play('plop'); this.fish.forEach(function (o) { if (o.v === q.answer) o.hl = true; }); this.ready(1800); };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.tickFinish(dt); var self = this, wy = this.water();
    this.hx = lerp(this.hx, this.tx, clamp(dt * 5, 0, 1)); this.hy = lerp(this.hy, this.ty, clamp(dt * 5, 0, 1));
    this.fish.forEach(function (f) {
      if (f.st === 2) { f.x = lerp(f.x, self.hx, dt * 8); f.y = lerp(f.y, self.hy, dt * 8); return; }
      f.x += f.vx * dt; if (f.st === 0 && (f.x < 40 || f.x > self.w - 40)) f.vx = -f.vx;
      if (f.st === 0 && !self.locked && !self.reel && U.dist(f.x, f.y, self.hx, self.hy) < 34 && U.dist(self.hx, self.hy, self.tx, self.ty) < 45) { self.locked = true; self.got = f; self.parts.burst(f.x, f.y, 6, ['#fff'], 80); self.env.answer && self.env.answer(f.v, self.t - self.t0 < 5); }
    });
    if (this.reel) { this.ty = lerp(this.ty, wy - 40, dt * 2.5); if (this.hy < wy + 5 && !this.reel.out) { this.reel.out = true; this.reel.outT = this.t; this.parts.burst(this.hx, wy, 16, [C.blue, '#fff', C.yellow], 260); root.Sfx && root.Sfx.play('pop'); } }
    if (this.reel && this.reel.out && (this.hy < wy - 30 || this.t - this.reel.outT > 0.8)) { if (this.reel && this.reel.out) { this.reel.st = 4; this.reel = null; this.ty = wy + 60; } }
  };
  function fishShape(ctx, x, y, dir, s, c, t, grey) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
    var tw = Math.sin(t * 8) * 6;
    D.shape(ctx, [[-44, 0], [-64, -18 + tw], [-62, 18 + tw]], grey ? C.greyD : c[1], { seed: 1301, lw: 2.5 });
    D.ellipse(ctx, 0, 0, 46, 26, grey ? C.grey : c[0], { seed: 1302, shadeBottom: grey ? C.greyD : c[1] });
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(28, -6, 7, 0, 7); ctx.fill(); ctx.fillStyle = D.INK; ctx.beginPath(); ctx.arc(30, -6, 3.5, 0, 7); ctx.fill();
    ctx.restore();
  }
  P.draw = function (ctx) {
    var w = this.w, h = this.h, wy = this.water(), self = this, r = this.rod();
    ctx.fillStyle = '#e6f4ff'; ctx.fillRect(0, 0, w, wy); D.sun(ctx, 50, 40, 16, this.t); D.cloud(ctx, w * 0.75, 40, 0.5, 4);
    var g = ctx.createLinearGradient(0, wy, 0, h); g.addColorStop(0, '#7cc7f2'); g.addColorStop(1, '#2b6fa8'); ctx.fillStyle = g; ctx.fillRect(0, wy, w, h - wy);
    for (var k = 0; k < 6; k++) { var sx = (k * 0.18 + 0.05) * w; D.line(ctx, [[sx, h], [sx + Math.sin(this.t + k) * 8, h - 60 - (k % 3) * 20]], { lw: 4, seed: 1310 + k, ink: '#3c9a5a' }); }
    // Boot + Angler
    D.shape(ctx, [[r.x - 90, wy - 26], [r.x + 70, wy - 26], [r.x + 50, wy + 8], [r.x - 70, wy + 8]], C.red, { seed: 1320, shadeR: '#c43a5a' });
    D.pencil(ctx, r.x - 40, wy - 26, 0.6, { t: this.t, happy: !!this.reel });
    D.line(ctx, [[r.x - 30, wy - 60], [r.x + 20, r.y]], { lw: 4, seed: 1321, ink: '#6b4a2a' });
    ctx.strokeStyle = 'rgba(46,42,58,.8)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(r.x + 20, r.y); ctx.quadraticCurveTo((r.x + this.hx) / 2, wy, this.hx, this.hy - 10); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(this.hx - 6, this.hy, 8, 0, Math.PI); ctx.moveTo(this.hx + 2, this.hy); ctx.lineTo(this.hx + 2, this.hy - 12); ctx.stroke();
    D.ellipse(ctx, this.hx + 2, this.hy - 16, 6, 6, C.red, { seed: 1322, lw: 2 });
    this.fish.forEach(function (f) { if (f.st === 4) return; var dir = f.vx > 0 ? 1 : -1, s = clamp(Math.min(w, h) / 640, 0.75, 1.2);
      if (f.hl) { ctx.lineWidth = 6; ctx.strokeStyle = C.yellow; ctx.beginPath(); ctx.arc(f.x, f.y, 58 * s, 0, 7); ctx.stroke(); }
      fishShape(ctx, f.x, f.y, dir, s, f.c, self.t + f.ph, f.st === 3);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(f.x - dir * 6 * s, f.y, 19 * s, 0, 7); ctx.fill(); U.numText(ctx, f.v, f.x - dir * 6 * s, f.y + 1, 34 * s, Math.round(20 * s)); });
    for (var i = 0; i < Math.min(this.bucket, 10); i++) D.ellipse(ctx, 18 + i * 16, wy - 10, 7, 4, C.orange, { seed: 1330 + i, lw: 1.5 });
    this.parts.draw(ctx);
    if (!this.locked && this.qn <= 2 && this.t - this.t0 < 5) { U.hint(ctx, 'Führ den Haken zum richtigen Fisch!', w / 2, wy + 30, this.t, 16); U.hand(ctx, this.hx + 30, this.hy + 20, this.t); }
  };
  P.thumb = function () { this.question({ answer: 17 }, [17, 15, 19]); this.hx = this.tx = this.fish[0].x + 40; this.hy = this.ty = this.fish[0].y - 10; };
  G.register({ id: 'angeln', song: 'piratenhafen', name: 'Fisch angeln', desc: 'Führ den Haken zum richtigen Fisch', input: 'choice', nChoices: 3, make: function (w, h, env) { return new Fish(w, h, env); } });
})(this);
