/* Welt 13: Bowling – richtige Antwort = Kugel; mit dem Finger nach oben wischen, um die Kegel abzuräumen. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  function Bowl(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.ball = null; this.loaded = false; this.swipe = null; this.score = 0; this.strikes = 0; this.idle = 0; this.reset(); }
  var P = Bowl.prototype; U.base(P);
  // Bahn in Perspektive: v = 0 (hinten) .. 1 (vorne), u = -1..1 quer
  P.proj = function (u, v) { var top = this.h * 0.2, bot = this.h * 0.95, y = lerp(top, bot, v), half = lerp(this.w * 0.14, this.w * 0.42, v); return { x: this.w / 2 + u * half, y: y, s: lerp(0.45, 1.1, v) }; };
  P.reset = function () { this.pins = []; this.prevDown = 0; var rows = [[0], [-0.5, 0.5], [-1, 0, 1], [-1.5, -0.5, 0.5, 1.5]]; for (var r = 0; r < 4; r++) rows[r].forEach(function (c) { this.pins.push({ u: c * 0.17, v: 0.1 - r * 0.035, down: 0, fall: 0, dir: 1 }); }, this); };
  P.question = function () { };
  P.correct = function () { this.loaded = true; this.idle = 0; if (this.pins.every(function (p) { return p.down; })) this.reset(); root.Sfx && root.Sfx.play('tap'); };
  P.wrong = function () { this.roll(rnd(0.9, 1.1) * (Math.random() < 0.5 ? -1 : 1) * 0.9, 0.9, true); this.ready(2000); };
  P.roll = function (aimU, power, gutter) { this.ball = { u: 0, v: 1, du: (aimU - 0) / 1, sp: 0.55 + power * 0.35, gutter: gutter, rot: 0 }; this.loaded = false; root.Sfx && root.Sfx.play('boost'); };
  P.pointer = function (type, x, y) {
    if (!this.loaded || this.ball) return;
    if (type === 'down') this.swipe = { x0: x, y0: y, t0: this.t, x: x, y: y };
    else if (type === 'move' && this.swipe) { this.swipe.x = x; this.swipe.y = y; }
    else if (type === 'up' && this.swipe) { var s = this.swipe; this.swipe = null; var dy = s.y0 - s.y, dx = s.x - s.x0;
      if (dy > 40) { var aim = clamp(dx / Math.max(60, dy) * 1.6, -1.3, 1.3); this.roll(aim, clamp(dy / (this.h * 0.4), 0.3, 1)); } }
  };
  P.key = function (k, down) { if (down && k === ' ' && this.loaded) this.roll(0, 1); };
  P.test = function () { if (!this.loaded || this.ball || this.swipe) return null; var b = this.proj(0, 0.92); return { action: 'drag', x0: b.x, y0: b.y, x1: b.x + rnd(-6, 6), y1: b.y - this.h * 0.35 }; };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.tickFinish(dt); var self = this;
    if (this.loaded && !this.swipe) { this.idle += dt; if (this.idle > 8) { this.idle = 0; this.roll(0, 0.8); } }
    var b = this.ball;
    if (b) {
      b.v -= b.sp * dt; b.u += b.du * b.sp * dt * 0.9; b.rot += dt * 12;
      if (b.gutter) b.u = clamp(b.u, -1.15, 1.15); else if (Math.abs(b.u) > 1.05) { b.u = Math.sign(b.u) * 1.15; b.gutter = true; }
      if (!b.gutter) this.pins.forEach(function (p) { if (!p.down && Math.abs(p.v - b.v) < 0.03 && Math.abs(p.u - b.u) < 0.2) { p.down = 1; p.dir = p.u >= b.u ? 1 : -1; root.Sfx && root.Sfx.play('land'); self.knock(p); } });
      if (b.v < -0.08) { this.ball = null; this.after(); }
    }
    this.pins.forEach(function (p) { if (p.down) p.fall = Math.min(1, p.fall + dt * 4); });
  };
  P.knock = function (p) { var self = this; this.pins.forEach(function (q) { if (!q.down && U.dist(q.u, q.v * 4, p.u, p.v * 4) < 0.26 && Math.random() < 0.85) { setTimeout(function () { if (!q.down) { q.down = 1; q.dir = q.u >= p.u ? 1 : -1; self.knock(q); } }, 90); } }); };
  P.after = function () {
    if (this.finishing) return; var self = this;
    setTimeout(function () {
      var down = self.pins.filter(function (p) { return p.down; }).length;
      if (!self.lastGutter && down === 10 && self.prevDown === 0) { self.strikes++; self.env.bonus && self.env.bonus(5, 'Strike! +5'); self.parts.burst(self.w / 2, self.h * 0.25, 30, U.CONF, 300); root.Sfx && root.Sfx.play('streak'); }
      self.score += down - (self.prevDown || 0); self.prevDown = down;
      if (down === 10) { self.prevDown = 0; setTimeout(function () { self.reset(); }, 700); }
      if (self.loaded === false && self.env.ready) self.env.ready();
    }, 500);
  };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, self = this;
    ctx.fillStyle = '#2e2a4a'; ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 5; i++) D.ellipse(ctx, w * (0.1 + i * 0.2), h * 0.07, 12, 12, [C.pink, C.yellow, C.blue, C.green, C.purple][i], { seed: 1401 + i, lw: 2 });
    var a = this.proj(-1, 0), b = this.proj(1, 0), c = this.proj(1, 1), d = this.proj(-1, 1);
    D.shape(ctx, [[a.x - 18, a.y], [b.x + 18, b.y], [c.x + 40, c.y + 30], [d.x - 40, d.y + 30]], '#555', { seed: 1410, lw: 3 });
    D.shape(ctx, [[a.x, a.y], [b.x, b.y], [c.x, c.y], [d.x, d.y]], '#f0c98f', { seed: 1411, lw: 3, shadeR: '#e2b170' });
    for (var k = 1; k < 6; k++) { var p1 = this.proj(-1 + k / 3, 0), p2 = this.proj(-1 + k / 3, 1); D.line(ctx, [[p1.x, p1.y], [p2.x, p2.y]], { lw: 1.2, seed: 1420 + k, ink: 'rgba(150,100,50,.35)' }); }
    [-0.3, 0, 0.3].forEach(function (u, i) { var p = self.proj(u, 0.6); D.shape(ctx, [[p.x, p.y - 10], [p.x + 7, p.y + 6], [p.x - 7, p.y + 6]], C.red, { seed: 1430 + i, lw: 1.5 }); });
    var items = this.pins.map(function (p) { return { v: p.v, pin: p }; }); if (this.ball) items.push({ v: this.ball.v, ball: this.ball });
    items.sort(function (x, y) { return x.v - y.v; }).forEach(function (it) {
      if (it.pin) { var p = it.pin, q = self.proj(p.u, p.v), s = q.s * 1.4;
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(p.dir * p.fall * 1.4); ctx.globalAlpha = 1 - p.fall * 0.3;
        D.shape(ctx, [[-6 * s, 0], [-10 * s, -22 * s], [-5 * s, -34 * s], [-6 * s, -44 * s], [0, -50 * s], [6 * s, -44 * s], [5 * s, -34 * s], [10 * s, -22 * s], [6 * s, 0]], '#fff', { seed: 1440, lw: 2 });
        D.line(ctx, [[-5 * s, -36 * s], [5 * s, -36 * s]], { lw: 3 * s, ink: C.red, seed: 1441 }); ctx.restore(); }
      else { var bl = it.ball, q2 = self.proj(bl.u, bl.v), r = 22 * q2.s; D.ellipse(ctx, q2.x, q2.y - r, r, r, C.blue, { seed: 1450, shadeBottom: C.blueD });
        ctx.fillStyle = D.INK; [[-0.3, -0.3], [0.2, -0.4], [0, 0]].forEach(function (o) { var aa = bl.rot + o[0] * 3; ctx.beginPath(); ctx.arc(q2.x + Math.cos(aa) * r * 0.4, q2.y - r + Math.sin(aa) * r * 0.3 + o[1] * r, r * 0.12, 0, 7); ctx.fill(); }); }
    });
    if (this.loaded) { var q3 = this.proj(0, 0.92), r3 = 22 * q3.s; D.ellipse(ctx, q3.x, q3.y - r3, r3, r3, C.blue, { seed: 1451, shadeBottom: C.blueD }); }
    if (this.swipe) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(this.swipe.x0, this.swipe.y0); ctx.lineTo(this.swipe.x, this.swipe.y); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.font = '600 18px Fredoka, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('Kegel: ' + this.score + (this.strikes ? '  Strikes: ' + this.strikes : ''), 14, h - 14);
    this.parts.draw(ctx);
    if (this.loaded && !this.swipe) { var q4 = this.proj(0, 0.92); U.hint(ctx, 'Wisch die Kugel nach oben!', w / 2, h * 0.5, this.t, 17); U.hand(ctx, q4.x + 20, q4.y - ((this.t * 80) % 120), this.t); }
  };
  P.thumb = function () { this.correct(); this.pins[3].down = 1; this.pins[3].fall = 1; this.ball = { u: 0.1, v: 0.4, du: 0, sp: 0, rot: 1 }; this.loaded = false; };
  G.register({ id: 'bowling', song: 'werkstatt', name: 'Bowling', desc: 'Schreiben, dann Kugel wischen', input: 'hand', make: function (w, h, env) { return new Bowl(w, h, env); } });
})(this);
