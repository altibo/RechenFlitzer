/* Welt 9: Brückenbau – das Brett mit der richtigen Zahl in die Lücke ziehen, dann läuft der Bleistift hinüber. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  function Br(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.cam = 0; this.camT = 0; this.gap = 0; this.planks = []; this.drag = null; this.locked = true; this.hx = 0; this.walk = 0; this.built = []; this.qn = 0; this.splash = 0; }
  var P = Br.prototype; U.base(P);
  P.cliffW = function () { return this.w * 0.42; };
  P.gapW = function () { return clamp(this.w * 0.3, 120, 230); };
  P.topY = function () { return this.h * 0.52; };
  P.gapX = function (i) { return (i + 1) * (this.cliffW() + this.gapW()) - this.gapW(); }; // Weltkoordinate Lückenbeginn
  P.question = function (q, ch) {
    this.q = q; this.locked = false; this.t0 = this.t; this.qn++; var self = this, n = ch.length;
    this.planks = ch.map(function (v, i) { var hx = self.w * (i + 0.5) / n; return { v: v, hx: hx, hy: self.h * 0.86, x: hx, y: self.h + 60, st: 0, rot: rnd(-0.08, 0.08) }; });
  };
  P.slot = function () { var gx = this.gapX(this.gap) - this.cam; return { x: gx + this.gapW() / 2, y: this.topY() + 8 }; };
  P.pointer = function (type, x, y) {
    if (this.locked) return;
    if (type === 'down') { for (var i = 0; i < this.planks.length; i++) { var p = this.planks[i]; if (p.st === 0 && Math.abs(x - p.x) < 80 && Math.abs(y - p.y) < 40) { this.drag = p; p.dx = p.x - x; p.dy = p.y - y; root.Sfx && root.Sfx.play('tap'); break; } } }
    else if (type === 'move' && this.drag) { this.drag.x = x + this.drag.dx; this.drag.y = y + this.drag.dy; }
    else if (type === 'up' && this.drag) { var d = this.drag, s = this.slot(); this.drag = null;
      if (Math.abs(d.x - s.x) < this.gapW() * 0.7 && Math.abs(d.y - s.y) < 90) { d.st = 1; this.locked = true; this.placed = d; this.env.answer && this.env.answer(d.v, this.t - this.t0 < 4.5); } }
  };
  P.test = function (wrong) { if (this.locked || this.drag) return null; var q = this.q, p = this.planks.filter(function (p) { return (p.v === q.answer) !== !!wrong; })[0], s = this.slot(); if (!p || Math.abs(p.y - p.hy) > 4) return null; return { action: 'drag', x0: p.x, y0: p.y, x1: s.x, y1: s.y }; };
  P.correct = function () { var p = this.placed, s = this.slot(); p.st = 2; p.x = s.x; p.y = s.y; p.rot = 0; this.built.push({ i: this.gap, v: p.v }); root.Sfx && root.Sfx.play('land');
    this.parts.burst(s.x, s.y, 14, [C.wood, C.yellow, '#fff'], 200); this.walk = 1; this.walkTo = this.gapX(this.gap) + this.gapW() + this.cliffW() * 0.35; this.planks.forEach(function (o) { if (o !== p) o.st = 4; }); };
  P.wrong = function () { var p = this.placed, q = this.q; p.st = 3; p.vy = 0; root.Sfx && root.Sfx.play('skid'); this.planks.forEach(function (o) { if (o.v === q.answer) o.hl = true; }); this.ready(1800); };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.tickFinish(dt); this.splash = Math.max(0, this.splash - dt);
    var self = this, s = this.slot();
    this.planks.forEach(function (p) {
      if (p === self.drag || p.st === 2) return;
      if (p.st === 0) { p.x = lerp(p.x, p.hx, clamp(dt * 9, 0, 1)); p.y = lerp(p.y, p.hy, clamp(dt * 9, 0, 1)); }
      if (p.st === 3) { p.vy += 900 * dt; p.y += p.vy * dt; p.rot += dt * 3; if (p.y > self.h * 0.82 && !p.spl) { p.spl = true; self.splash = 0.8; self.splX = p.x; self.parts.burst(p.x, self.h * 0.84, 14, [C.blue, '#fff', '#bfe3ff'], 240); root.Sfx && root.Sfx.play('plop'); } }
      if (p.st === 4) { p.y += 600 * dt; }
    });
    if (this.walk) {
      this.hx = Math.min(this.walkTo, this.hx + 210 * dt);
      if (this.hx >= this.walkTo) { this.walk = 0; this.gap++; this.planks = []; this.ready(100); }
    }
    this.cam = lerp(this.cam, this.hx - this.w * 0.3, clamp(dt * 3, 0, 1));
  };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, ty = this.topY(), wy = h * 0.8, self = this, cw = this.cliffW(), gw = this.gapW();
    var g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9efff'); g.addColorStop(1, '#f7fbff'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    D.cloud(ctx, (w * 0.3 - this.cam * 0.2) % (w + 100), 70, 0.6, 2); D.cloud(ctx, (w * 0.9 - this.cam * 0.2) % (w + 100), 110, 0.5, 3);
    // Wasser
    ctx.fillStyle = '#8fd0ff'; ctx.fillRect(0, wy, w, h - wy);
    for (var k = 0; k < 8; k++) D.line(ctx, [[(k * 90 - this.cam * 0.5 + this.t * 20) % (w + 90) - 40, wy + 16 + (k % 3) * 14], [(k * 90 - this.cam * 0.5 + this.t * 20) % (w + 90) - 10, wy + 16 + (k % 3) * 14]], { lw: 2.5, seed: 960 + k, ink: '#4fa6e0' });
    // Klippen
    for (var i = -1; i < this.gap + 3; i++) {
      var x0 = (i + 1) * (cw + gw) - this.cam - (i === -1 ? cw + gw : 0); x0 = i === -1 ? -cw - gw - this.cam + cw + gw - cw : (i) * (cw + gw) + 0 - this.cam;
      var cx = i * (cw + gw) - this.cam; if (cx > w || cx + cw < -10) continue;
      D.rect(ctx, cx, ty, cw, h - ty + 10, i % 2 ? '#c99b6a' : '#d4a978', { seed: 970 + (i + 5) % 9, lw: 3, shadeR: '#b3824f' });
      D.rect(ctx, cx - 4, ty - 12, cw + 8, 16, C.green, { seed: 980 + (i + 5) % 9, lw: 2.5 });
      if (i % 2 === 0) { D.ellipse(ctx, cx + cw * 0.7, ty - 34, 22, 28, '#8fdc9b', { seed: 990 + i % 5 }); D.line(ctx, [[cx + cw * 0.7, ty - 8], [cx + cw * 0.7, ty - 12]], { lw: 3, seed: 995 }); }
    }
    // gebaute Bretter
    this.built.forEach(function (b) { var x = self.gapX(b.i) - self.cam; D.rect(ctx, x - 6, ty - 4, gw + 12, 18, C.wood, { seed: 1000 + b.i % 7, lw: 2.5 }); U.numText(ctx, b.v, x + gw / 2, ty + 5, gw * 0.6, 14); });
    // Ziel-Lücke
    var s = this.slot();
    if (!this.locked || this.drag) { ctx.save(); ctx.setLineDash([8, 7]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(46,42,58,.6)'; ctx.strokeRect(s.x - gw / 2 - 6, ty - 6, gw + 12, 22); ctx.restore(); }
    // Bretter
    this.planks.forEach(function (p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      var pw = p.st === 2 ? gw + 12 : clamp(w * 0.27, 96, 170);
      if (p.hl) { ctx.lineWidth = 6; ctx.strokeStyle = C.greenD; ctx.strokeRect(-pw / 2 - 6, -24, pw + 12, 48); }
      D.rect(ctx, -pw / 2, -18, pw, 36, p.st === 3 ? '#b9a48c' : C.wood, { seed: 1010, lw: 2.5, shadeR: '#e0ad73' });
      D.line(ctx, [[-pw / 2 + 8, -6], [pw / 2 - 8, -8]], { lw: 1.4, seed: 1011, ink: 'rgba(120,70,30,.5)' });
      U.numText(ctx, p.v, 0, 1, pw * 0.8, 26); ctx.restore();
    });
    // Held
    D.pencil(ctx, this.hx - this.cam + w * 0 + 0, ty - 8, clamp(h / 700, 0.6, 0.95), { t: this.t, run: this.walk ? 1 : 0, happy: this.walk > 0 });
    this.parts.draw(ctx);
    if (!this.locked && !this.drag && this.qn <= 2 && this.t - this.t0 < 5) { U.hint(ctx, 'Zieh das richtige Brett in die Lücke!', w / 2, h * 0.3, this.t, 16); var p0 = this.planks[1]; if (p0) U.hand(ctx, lerp(p0.x, s.x, (this.t * 0.6) % 1), lerp(p0.y, s.y, (this.t * 0.6) % 1), this.t); }
  };
  P.thumb = function () { this.hx = this.w * 0.2; this.cam = this.hx - this.w * 0.3; this.question({ answer: 40 }, [30, 40, 50]); this.planks.forEach(function (p) { p.x = p.hx; p.y = p.hy; }); };
  G.register({ id: 'bruecke', song: 'werkstatt', name: 'Brückenbau', desc: 'Zieh das richtige Brett in die Lücke', input: 'choice', nChoices: 3, make: function (w, h, env) { var g = new Br(w, h, env); g.hx = w * 0.2; g.cam = g.hx - w * 0.3; return g; } });
})(this);
