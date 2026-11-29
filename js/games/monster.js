/* Welt 8: Monster füttern – das Essen mit der richtigen Zahl ins Maul des Monsters ziehen. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  var FOODS = ['keks', 'karotte', 'torte', 'apfel', 'banane'];
  function Mon(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.items = []; this.drag = null; this.locked = true; this.chew = 0; this.yuck = 0; this.size = 1; this.qn = 0; }
  var P = Mon.prototype; U.base(P);
  P.mouth = function () { var r = this.mr(); return { x: this.w * 0.5, y: this.h * 0.5 - r * 0.25, r: r }; };
  P.mr = function () { return clamp(Math.min(this.w, this.h) * 0.2, 60, 120) * this.size; };
  P.question = function (q, ch) {
    this.q = q; this.locked = false; this.t0 = this.t; this.qn++; var self = this, n = ch.length;
    var fs = U.shuffle(FOODS.slice());
    this.items = ch.map(function (v, i) { var hx = self.w * (i + 0.5) / n; return { v: v, hx: hx, hy: self.h * 0.86, x: hx, y: self.h + 60, kind: fs[i], st: 0 }; });
  };
  P.itemAt = function (x, y) { for (var i = 0; i < this.items.length; i++) { var it = this.items[i]; if (it.st === 0 && U.dist(x, y, it.x, it.y) < 58) return it; } return null; };
  P.pointer = function (type, x, y) {
    if (this.locked) return;
    if (type === 'down') { var it = this.itemAt(x, y); if (it) { this.drag = it; it.dx = it.x - x; it.dy = it.y - y; root.Sfx && root.Sfx.play('tap'); } }
    else if (type === 'move' && this.drag) { this.drag.x = x + this.drag.dx; this.drag.y = y + this.drag.dy; }
    else if (type === 'up' && this.drag) { var d = this.drag, m = this.mouth(); this.drag = null;
      if (U.dist(d.x, d.y, m.x, m.y) < m.r * 1.15) { d.st = 1; this.locked = true; this.fed = d; this.env.answer && this.env.answer(d.v, this.t - this.t0 < 4); } }
  };
  P.test = function (wrong) { if (this.locked || this.drag) return null; var q = this.q, it = this.items.filter(function (i) { return (i.v === q.answer) !== !!wrong; })[0], m = this.mouth(); if (!it || Math.abs(it.y - it.hy) > 4) return null; return { action: 'drag', x0: it.x, y0: it.y, x1: m.x, y1: m.y }; };
  P.correct = function () { var f = this.fed, m = this.mouth(); f.st = 2; this.chew = 1.2; this.size = Math.min(1.35, this.size + 0.02); this.parts.burst(m.x, m.y, 16, [C.pink, C.red, '#fff', C.yellow], 220); root.Sfx && root.Sfx.play('pop'); this.ready(900); };
  P.wrong = function () { var f = this.fed, q = this.q; this.yuck = 1.4; f.st = 3; f.vx = rnd(-220, 220); f.vy = -380; root.Sfx && root.Sfx.play('plop'); this.items.forEach(function (i) { if (i.v === q.answer) i.hl = true; }); this.ready(1800); };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.tickFinish(dt); this.chew = Math.max(0, this.chew - dt); this.yuck = Math.max(0, this.yuck - dt);
    var self = this, m = this.mouth();
    this.items.forEach(function (it) {
      if (it === self.drag) return;
      if (it.st === 0) { it.x = lerp(it.x, it.hx, clamp(dt * 9, 0, 1)); it.y = lerp(it.y, it.hy, clamp(dt * 9, 0, 1)); }
      if (it.st === 1 || it.st === 2) { it.x = lerp(it.x, m.x, dt * 10); it.y = lerp(it.y, m.y, dt * 10); }
      if (it.st === 3) { it.vy += 900 * dt; it.x += it.vx * dt; it.y += it.vy * dt; }
    });
  };
  function food(ctx, kind, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (kind === 'keks') { D.ellipse(ctx, 0, 0, 40, 40, '#e0a75e', { seed: 901 }); [[-14, -10], [12, -14], [4, 12], [-10, 16], [18, 8]].forEach(function (p, i) { D.ellipse(ctx, p[0], p[1], 5, 4, '#6b3e1e', { seed: 902 + i, lw: 1.5 }); }); }
    else if (kind === 'karotte') { D.shape(ctx, [[-14, -26], [14, -26], [0, 40]], C.orange, { seed: 910 }); D.shape(ctx, [[-8, -26], [-14, -44], [0, -30], [10, -46], [8, -26]], C.green, { seed: 911 }); }
    else if (kind === 'torte') { D.rect(ctx, -36, -18, 72, 40, '#ffd9e4', { seed: 920, shadeR: C.pink }); D.rect(ctx, -36, -26, 72, 12, '#fff', { seed: 921 }); D.ellipse(ctx, 0, -36, 8, 8, C.red, { seed: 922 }); }
    else if (kind === 'apfel') { D.ellipse(ctx, 0, 0, 36, 34, C.red, { seed: 930 }); D.ellipse(ctx, 8, -34, 9, 5, C.green, { seed: 931 }); }
    else { D.shape(ctx, [[-40, -10], [-20, 18], [20, 22], [42, -4], [34, -2], [14, 10], [-16, 6]], C.yellow, { seed: 940 }); }
    ctx.restore();
  }
  P.draw = function (ctx) {
    var w = this.w, h = this.h, m = this.mouth(), r = m.r, self = this;
    D.paper(ctx, w, h);
    D.rect(ctx, -10, h * 0.76, w + 20, h * 0.26, '#f3d7ad', { seed: 950, lw: 3 });
    // Monster
    var open = this.chew > 0 ? 0.35 + 0.35 * Math.abs(Math.sin(this.chew * 10)) : this.drag ? 1 : 0.7 + Math.sin(this.t * 2) * 0.08;
    var cx = w * 0.5, cy = h * 0.5, R = r * 1.6;
    D.blob(ctx, cx, cy + R * 0.55, R, C.purple, C.purpleD, this.t, { seed: 4, horns: true, sad: this.yuck > 0 });
    ctx.save(); ctx.fillStyle = '#5b1d3a'; ctx.beginPath(); ctx.ellipse(m.x, m.y + 10, r * 0.75, r * 0.5 * open, 0, 0, 7); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = D.INK; ctx.stroke();
    ctx.fillStyle = '#fff'; for (var k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(m.x + k * r * 0.25 - 8, m.y + 10 - r * 0.5 * open + 2); ctx.lineTo(m.x + k * r * 0.25 + 8, m.y + 10 - r * 0.5 * open + 2); ctx.lineTo(m.x + k * r * 0.25, m.y + 10 - r * 0.5 * open + 16); ctx.fill(); }
    if (this.yuck > 0) { D.shape(ctx, [[m.x - 16, m.y + 10], [m.x + 16, m.y + 10], [m.x + 10, m.y + 40], [m.x - 10, m.y + 40]], C.pink, { seed: 951, lw: 2 }); }
    ctx.restore();
    if (this.yuck > 0) U.hint(ctx, 'Bäh! Das ist nicht richtig.', w / 2, m.y - r * 1.4, this.t, 16);
    if (this.chew > 0) U.hint(ctx, 'Mampf, mampf!', w / 2, m.y - r * 1.4, this.t, 18);
    // Essen
    var s = clamp(Math.min(w, h) / 700, 0.75, 1.2);
    this.items.forEach(function (it) {
      if (it.st === 2) return; var sc = it.st === 1 ? 0.6 : s;
      if (it.hl) { ctx.lineWidth = 6; ctx.strokeStyle = C.greenD; ctx.beginPath(); ctx.arc(it.x, it.y, 56 * s, 0, 7); ctx.stroke(); }
      food(ctx, it.kind, it.x, it.y, sc);
      U.sign(ctx, it.v, it.x, it.y + 46 * s, 74 * s, 34 * s, '#fff', 960, Math.round(24 * s));
    });
    this.parts.draw(ctx);
    if (!this.locked && !this.drag && this.qn <= 2 && this.t - this.t0 < 5) { U.hint(ctx, 'Zieh das richtige Essen ins Maul!', w / 2, h * 0.2, this.t, 16); var it0 = this.items[1]; if (it0) U.hand(ctx, lerp(it0.x, m.x, (this.t * 0.6) % 1), lerp(it0.y, m.y, (this.t * 0.6) % 1), this.t); }
  };
  P.thumb = function () { this.question({ answer: 6 }, [6, 8, 5]); this.items.forEach(function (i) { i.x = i.hx; i.y = i.hy; }); this.drag = this.items[0]; this.items[0].x = this.w * 0.42; this.items[0].y = this.h * 0.6; };
  G.register({ id: 'monster', song: 'froschteich', name: 'Monster füttern', desc: 'Zieh das richtige Essen ins Maul', input: 'choice', nChoices: 3, make: function (w, h, env) { return new Mon(w, h, env); } });
})(this);
