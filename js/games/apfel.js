/* Welt 7: Apfel-Fang – drei Äpfel mit Zahlen fallen vom Baum; mit dem Korb (Finger ziehen) den richtigen fangen. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  function Apple(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.bx = w / 2; this.tx = w / 2; this.apples = []; this.caught = 0; this.locked = true; this.kd = 0; this.qn = 0; this.pile = []; }
  var P = Apple.prototype; U.base(P);
  P.groundY = function () { return this.h * 0.9; };
  P.basketY = function () { return this.h * 0.82; };
  P.question = function (q, ch, again) {
    this.q = q; this.ch = ch; this.locked = false; this.t0 = this.t; if (!again) this.qn++; this.again = !!again;
    var xs = U.shuffle([0.2, 0.5, 0.8]), self = this, top = this.h * 0.2;
    this.apples = ch.map(function (v, i) { return { v: v, x: xs[i] * self.w, y: top + rnd(-10, 10), vy: 0, delay: 0.6 + i * 0.7 + rnd(0, 0.3), st: 0, sw: rnd(0, 6) }; });
  };
  P.pointer = function (type, x) { if (type === 'down') this.drag = true; if (type === 'up') this.drag = false; if (this.drag || type === 'down') this.tx = clamp(x, 40, this.w - 40); };
  P.key = function (k, down) { this.kd = down ? (k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : this.kd) : 0; };
  P.test = function (wrong) { if (this.locked) return null; var q = this.q, a = this.apples.filter(function (a) { return (a.v === q.answer) !== !!wrong && a.st === 0; })[0]; if (!a || Math.abs(this.tx - a.x) < 6) return null; return { action: 'tap', x: a.x, y: this.h * 0.85 }; };
  P.correct = function () { var a = this.got; this.caught++; this.pile.push(a.v); this.parts.burst(this.bx, this.basketY() - 20, 18, U.CONF, 260); root.Sfx && root.Sfx.play('star');
    this.apples.forEach(function (o) { if (o !== a) o.st = 3; }); this.ready(600); };
  P.wrong = function () { var q = this.q; this.got.st = 2; this.apples.forEach(function (o) { if (o.v === q.answer) o.hl = true; }); root.Sfx && root.Sfx.play('plop'); this.ready(1700); };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.tickFinish(dt);
    if (this.kd) this.tx = clamp(this.tx + this.kd * 460 * dt, 40, this.w - 40);
    this.bx = lerp(this.bx, this.tx, clamp(dt * 12, 0, 1));
    var by = this.basketY(), gy = this.groundY(), self = this, R = this.R();
    this.apples.forEach(function (a) {
      if (a.st === 3) return;
      if (self.t - self.t0 < a.delay) { a.sway = Math.sin(self.t * 9) * 3; return; }
      a.sway = 0; a.vy = Math.min(a.vy + 300 * dt, self.h * 0.32); a.y += a.vy * dt;
      if (a.st === 0 && !self.locked && a.y > by - 30 && a.y < by + 10 && Math.abs(a.x - self.bx) < self.bw() / 2) {
        a.st = 1; self.locked = true; self.got = a; self.env.answer && self.env.answer(a.v, self.t - self.t0 < 4.5);
      }
      if (a.st === 1) { a.y = by - 22; a.x = self.bx; }
      if (a.y > gy - R && a.st !== 1) { a.y = gy - R; a.vy = 0; if (!a.landed) { a.landed = true; root.Sfx && root.Sfx.play('land'); } }
    });
    if (!this.locked && this.apples.length && this.apples.every(function (a) { return a.landed; })) { this.env.popup && this.env.popup('Fang einen Apfel!', 'soft'); this.question(this.q, U.shuffle(this.ch.slice()), true); }
  };
  P.R = function () { return clamp(Math.min(this.w, this.h) * 0.075, 26, 40); };
  P.bw = function () { return clamp(this.w * 0.26, 100, 170); };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, gy = this.groundY(), R = this.R(), self = this;
    var g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#dff1ff'); g.addColorStop(1, '#f5fbff'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    D.sun(ctx, w - 50, 50, 18, this.t);
    // Baumkrone über die ganze Breite
    D.rect(ctx, w * 0.47, h * 0.12, w * 0.06, gy - h * 0.12, C.wood, { seed: 801, shadeR: '#d9a46a' });
    for (var i = 0; i < 7; i++) D.ellipse(ctx, w * (i / 6), h * 0.12 + (i % 2) * 18, w * 0.14, h * 0.09, i % 2 ? C.green : '#8fdc9b', { seed: 810 + i, shadeBottom: C.greenD });
    D.rect(ctx, -10, gy, w + 20, h - gy + 10, '#a5dd8f', { seed: 820, lw: 3 });
    this.apples.forEach(function (a) {
      if (a.st === 3) return; var x = a.x + (a.sway || 0), y = a.y;
      if (self.t - self.t0 < a.delay) D.line(ctx, [[x, y - R - 14], [x, y - R]], { lw: 3, seed: 830, ink: C.greenD });
      ctx.globalAlpha = a.st === 2 ? 0.55 : 1;
      D.ellipse(ctx, x, y, R, R * 0.95, a.st === 2 ? C.grey : C.red, { seed: 831, shade: 'rgba(0,0,0,.12)' });
      D.ellipse(ctx, x + R * 0.25, y - R * 0.95, R * 0.25, R * 0.12, C.green, { seed: 832, lw: 2 });
      if (a.hl) { ctx.lineWidth = 6; ctx.strokeStyle = C.greenD; ctx.beginPath(); ctx.arc(x, y, R + 8, 0, 7); ctx.stroke(); }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y + 2, R * 0.66, 0, 7); ctx.fill();
      U.numText(ctx, a.v, x, y + 2, R * 1.25, Math.round(R * 0.8)); ctx.globalAlpha = 1;
    });
    // Korb
    var bx = this.bx, by = this.basketY(), bw = this.bw();
    D.shape(ctx, [[bx - bw / 2, by - 24], [bx + bw / 2, by - 24], [bx + bw * 0.4, by + 28], [bx - bw * 0.4, by + 28]], '#d99a52', { seed: 840, lw: 3 });
    for (var k = -2; k <= 2; k++) D.line(ctx, [[bx + k * bw * 0.16, by - 22], [bx + k * bw * 0.13, by + 26]], { lw: 1.6, seed: 841 + k, ink: 'rgba(90,50,20,.6)' });
    for (var m = 0; m < Math.min(this.caught, 8); m++) D.ellipse(ctx, bx - bw * 0.3 + (m % 4) * bw * 0.2, by - 28 - Math.floor(m / 4) * 10, 10, 9, C.red, { seed: 850 + m, lw: 2 });
    D.pencil(ctx, bx + bw / 2 + 18, gy + 4, 0.6, { t: this.t, happy: this.caught > 0 });
    this.parts.draw(ctx);
    if (!this.locked && (this.qn <= 2 || this.again) && this.t - this.t0 < 3.5) { U.hint(ctx, 'Zieh den Korb unter den richtigen Apfel!', w / 2, h * 0.5, this.t, 16); U.hand(ctx, bx + Math.sin(this.t * 2) * 50, by + 40, this.t); }
  };
  P.thumb = function () { this.question({ answer: 9 }, [7, 9, 12]); this.t = 1.5; this.apples[1].y = this.h * 0.5; this.apples[1].delay = 0; };
  G.register({ id: 'apfel', song: 'sonnenschein', name: 'Apfel-Fang', desc: 'Fang den richtigen Apfel!', input: 'choice', nChoices: 3, make: function (w, h, env) { return new Apple(w, h, env); } });
})(this);
