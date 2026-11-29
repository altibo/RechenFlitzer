/* Welt 10: Kanonen-Piraten – Zielkreuz mit dem Finger auf das Schiff mit der richtigen Zahl ziehen, loslassen = Feuer! */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  function Pir(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.ships = []; this.aim = null; this.ball = null; this.locked = true; this.sunk = 0; this.qn = 0; this.recoil = 0; }
  var P = Pir.prototype; U.base(P);
  P.sea = function () { return this.h * 0.42; };
  P.cannon = function () { return { x: this.w * 0.12, y: this.h * 0.86 }; };
  P.question = function (q, ch, again) {
    this.q = q; this.ch = ch; this.locked = false; this.t0 = this.t; if (!again) this.qn++; this.again = !!again; var self = this, sy = this.sea();
    var rows = U.shuffle([0, 1, 2]);
    this.ships = ch.map(function (v, i) { var row = rows[i], sc = 0.55 + row * 0.22; return { v: v, row: row, sc: sc, y: sy + 40 + row * (self.h * 0.13), x: rnd(0.3, 0.85) * self.w, vx: (Math.random() < 0.5 ? -1 : 1) * rnd(18, 34) * (1 - row * 0.2), st: 0, bob: rnd(0, 6), col: [C.red, C.blue, C.purple][i % 3] }; });
  };
  P.pointer = function (type, x, y) {
    if (this.locked || this.ball) return;
    if (type === 'down' || (type === 'move' && this.aim)) this.aim = { x: x, y: Math.max(this.sea() - 20, y) };
    else if (type === 'up' && this.aim) { this.fire(this.aim.x, this.aim.y); this.aim = null; }
  };
  P.fire = function (x, y) { var c = this.cannon(); this.ball = { x0: c.x + 30, y0: c.y - 40, x1: x, y1: y, t: 0, d: 0.7 + (c.y - y) / this.h * 0.4 }; this.recoil = 1; root.Sfx && root.Sfx.play('boost'); this.parts.burst(c.x + 34, c.y - 42, 10, ['#ddd', '#fff', C.greyD], 160); };
  P.test = function (wrong) { if (this.locked || this.ball) return null; var q = this.q, s = this.ships.filter(function (s) { return (s.v === q.answer) !== !!wrong && s.st === 0; })[0]; if (!s) return null; var lead = s.vx * 0.8; return { action: 'drag', x0: this.w / 2, y0: this.h * 0.7, x1: s.x + lead, y1: s.y - 20 * s.sc }; };
  P.correct = function () { var s = this.hit; s.st = 2; this.sunk++; this.parts.burst(s.x, s.y - 30 * s.sc, 26, [C.orange, C.yellow, '#fff', C.wood], 300); root.Sfx && root.Sfx.play('pop'); this.ready(1000); };
  P.wrong = function () { var s = this.hit, q = this.q; s.st = 3; this.ships.forEach(function (o) { if (o.v === q.answer) o.hl = true; }); root.Sfx && root.Sfx.play('plop'); this.ready(1800); };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.tickFinish(dt); this.recoil = Math.max(0, this.recoil - dt * 3);
    var self = this;
    this.ships.forEach(function (s) { if (s.st === 2) { s.sink = (s.sink || 0) + dt; return; } s.x += s.vx * dt; if (s.x < self.w * 0.28 || s.x > self.w * 0.92) s.vx = -s.vx; });
    var b = this.ball;
    if (b) { b.t += dt / b.d;
      if (b.t >= 1) { this.ball = null; var hit = null;
        this.ships.forEach(function (s) { if (s.st === 0 && Math.abs(b.x1 - s.x) < 70 * s.sc && Math.abs(b.y1 - (s.y - 25 * s.sc)) < 55 * s.sc) { var d = Math.hypot((b.x1 - s.x) / s.sc, (b.y1 - (s.y - 25 * s.sc)) / s.sc); if (!hit || d < hit.d) hit = { s: s, d: d }; } }); hit = hit && hit.s;
        if (hit && !this.locked) { this.locked = true; this.hit = hit; this.env.answer && this.env.answer(hit.v, this.t - this.t0 < 5); }
        else { this.parts.burst(b.x1, b.y1, 12, [C.blue, '#fff', '#bfe3ff'], 220); root.Sfx && root.Sfx.play('plop'); this.misses = (this.misses || 0) + 1; this.env.popup && this.env.popup('Platsch! Nochmal zielen.', 'soft'); }
      } }
  };
  function ship(ctx, x, y, s, col, t, sink, grey) {
    ctx.save(); ctx.translate(x, y + (sink || 0) * 80 * s); ctx.rotate(Math.sin(t * 1.6) * 0.04 + (sink || 0) * 0.5); ctx.scale(s, s); ctx.globalAlpha = sink ? Math.max(0, 1 - sink) : 1;
    D.shape(ctx, [[-70, -14], [70, -14], [52, 18], [-52, 18]], grey ? C.grey : '#a0642f', { seed: 1101, shadeR: '#7a4a20' });
    D.line(ctx, [[0, -14], [0, -96]], { lw: 4, seed: 1102 });
    D.shape(ctx, [[2, -92], [52, -60], [2, -30]], grey ? '#eee' : '#fff', { seed: 1103 });
    D.shape(ctx, [[0, -96], [-30, -88], [0, -80]], col, { seed: 1104, lw: 2 });
    ctx.restore();
  }
  P.draw = function (ctx) {
    var w = this.w, h = this.h, sy = this.sea(), self = this;
    var g = ctx.createLinearGradient(0, 0, 0, sy); g.addColorStop(0, '#ffe2b8'); g.addColorStop(1, '#fff3dc'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, sy);
    D.sun(ctx, w * 0.8, sy - 30, 26, this.t * 0.3); D.cloud(ctx, w * 0.3, sy * 0.4, 0.6, 7);
    var g2 = ctx.createLinearGradient(0, sy, 0, h); g2.addColorStop(0, '#6cc0f0'); g2.addColorStop(1, '#2f86c9'); ctx.fillStyle = g2; ctx.fillRect(0, sy, w, h - sy);
    for (var k = 0; k < 14; k++) { var wx = (k * 97 + this.t * 25) % (w + 60) - 30, wy = sy + 20 + (k * 37) % (h - sy - 30); D.line(ctx, [[wx, wy], [wx + 16, wy - 5], [wx + 32, wy]], { lw: 2, seed: 1110 + k, ink: 'rgba(255,255,255,.7)' }); }
    this.ships.slice().sort(function (a, b) { return a.row - b.row; }).forEach(function (s) {
      ship(ctx, s.x, s.y, s.sc, s.col, self.t + s.bob, s.st === 2 ? s.sink : 0, s.st === 3);
      if (s.st !== 2) { if (s.hl) { ctx.lineWidth = 6; ctx.strokeStyle = C.greenD; ctx.beginPath(); ctx.arc(s.x, s.y - 50 * s.sc, 70 * s.sc, 0, 7); ctx.stroke(); }
        U.sign(ctx, s.v, s.x - 20 * s.sc, s.y - 56 * s.sc, 74 * s.sc + 20, 30 * s.sc + 12, '#fff', 1120, Math.round(22 * s.sc + 6)); }
    });
    // eigenes Schiff + Kanone
    var c = this.cannon();
    D.shape(ctx, [[-20, h * 0.8], [w * 0.3, h * 0.8], [w * 0.26, h + 10], [-20, h + 10]], '#a0642f', { seed: 1130, shadeR: '#7a4a20' });
    var ang = this.aim ? Math.atan2(this.aim.y - (c.y - 40), this.aim.x - c.x) : -0.6;
    ctx.save(); ctx.translate(c.x - this.recoil * 8, c.y - 40); ctx.rotate(ang); D.rect(ctx, -10, -13, 66, 26, '#4a4a58', { seed: 1131, lw: 3 }); ctx.restore();
    D.ellipse(ctx, c.x, c.y - 30, 22, 22, '#6b4a2a', { seed: 1132 });
    D.pencil(ctx, c.x - 50, c.y - 8, 0.7, { t: this.t, happy: this.recoil > 0 });
    if (this.aim) { ctx.save(); ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(46,42,58,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(c.x + 40, c.y - 60); ctx.quadraticCurveTo((c.x + this.aim.x) / 2, Math.min(c.y, this.aim.y) - 120, this.aim.x, this.aim.y); ctx.stroke(); ctx.restore();
      ctx.lineWidth = 4; ctx.strokeStyle = C.red; ctx.beginPath(); ctx.arc(this.aim.x, this.aim.y, 22, 0, 7); ctx.moveTo(this.aim.x - 32, this.aim.y); ctx.lineTo(this.aim.x + 32, this.aim.y); ctx.moveTo(this.aim.x, this.aim.y - 32); ctx.lineTo(this.aim.x, this.aim.y + 32); ctx.stroke(); }
    var b = this.ball; if (b) { var x = lerp(b.x0, b.x1, b.t), y = lerp(b.y0, b.y1, b.t) - Math.sin(b.t * Math.PI) * 120; D.ellipse(ctx, x, y, 10 - b.t * 3, 10 - b.t * 3, '#333', { seed: 1140, lw: 2 }); }
    for (var i = 0; i < Math.min(this.sunk, 12); i++) D.star(ctx, w - 20 - i * 22, h - 20, 9, C.yellow, i + 1);
    this.parts.draw(ctx);
    if (!this.locked && !this.aim && !this.ball && (this.qn <= 2 || (this.misses || 0) > 0) && this.t - this.t0 < 4) { U.hint(ctx, 'Zieh das Zielkreuz aufs richtige Schiff – loslassen!', w / 2, h * 0.3, this.t, 15); }
  };
  P.thumb = function () { this.question({ answer: 24 }, [18, 24, 28]); this.aim = { x: this.ships[1].x, y: this.ships[1].y - 20 }; };
  G.register({ id: 'piraten', song: 'piratenhafen', name: 'Kanonen-Piraten', desc: 'Zielen & aufs richtige Schiff feuern', input: 'choice', nChoices: 3, make: function (w, h, env) { return new Pir(w, h, env); } });
})(this);
