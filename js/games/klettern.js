/* Welt 20: Kletterwand – die Hand des Kletterers zum Griff mit der richtigen Zahl ziehen (oder den Griff antippen). */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  function Climb(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.cx = w / 2; this.cy = 0; this.camY = 0; this.grips = []; this.locked = true; this.drag = null; this.height = 0; this.slip = 0; this.qn = 0; this.deco = [];
    for (var i = 0; i < 40; i++) this.deco.push({ x: Math.random(), y: i * 70 + rnd(0, 40), c: [C.pink, C.yellow, C.blue, C.green, C.purple][i % 5], r: rnd(6, 12) }); }
  var P = Climb.prototype; U.base(P);
  P.screenY = function (wy) { return this.h * 0.78 - (wy - this.camY); };
  P.question = function (q, ch) { this.q = q; this.locked = false; this.t0 = this.t; this.qn++; var self = this, n = ch.length, reach = clamp(this.h * 0.3, 150, 200);
    var xs = U.shuffle([0.2, 0.5, 0.8]);
    this.grips = ch.map(function (v, i) { return { v: v, x: xs[i] * self.w, wy: self.cy + reach + rnd(-20, 20), st: 0, col: [C.orange, C.blue, C.pink][i % 3], shape: i }; }); };
  P.gripAt = function (x, y) { for (var i = 0; i < this.grips.length; i++) { var g = this.grips[i]; if (g.st === 0 && U.dist(x, y, g.x, this.screenY(g.wy)) < 56) return g; } return null; };
  P.pointer = function (type, x, y) {
    if (this.locked) return; var hy = this.screenY(this.cy) - 70;
    if (type === 'down') { var g = this.gripAt(x, y); if (g) { this.pick(g); return; } if (U.dist(x, y, this.cx, hy) < 80) this.drag = { x: x, y: y }; }
    else if (type === 'move' && this.drag) { this.drag.x = x; this.drag.y = y; }
    else if (type === 'up' && this.drag) { var g2 = this.gripAt(this.drag.x, this.drag.y); this.drag = null; if (g2) this.pick(g2); }
  };
  P.pick = function (g) { this.locked = true; this.sel = g; this.env.answer && this.env.answer(g.v, this.t - this.t0 < 4.5); };
  P.test = function (wrong) { if (this.locked || this.drag) return null; var q = this.q, g = this.grips.filter(function (g) { return (g.v === q.answer) !== !!wrong; })[0]; if (!g) return null; return { action: 'drag', x0: this.cx, y0: this.screenY(this.cy) - 70, x1: g.x, y1: this.screenY(g.wy) }; };
  P.correct = function () { var g = this.sel; g.st = 1; this.target = { x: g.x, y: g.wy }; root.Sfx && root.Sfx.play('jump'); this.grips.forEach(function (o) { if (o !== g) o.st = 3; }); this.ready(900); };
  P.wrong = function () { var g = this.sel, q = this.q; g.st = 2; g.vy = 0; this.slip = 1; root.Sfx && root.Sfx.play('skid'); this.grips.forEach(function (o) { if (o.v === q.answer) o.hl = true; }); this.ready(1800); };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.tickFinish(dt); this.slip = Math.max(0, this.slip - dt * 1.2);
    if (this.target) { this.cx = lerp(this.cx, this.target.x, dt * 5); this.cy = lerp(this.cy, this.target.y, dt * 5); if (Math.abs(this.cy - this.target.y) < 2) { this.cy = this.target.y; this.height++; this.target = null; this.parts.burst(this.cx, this.screenY(this.cy) - 70, 10, U.CONF, 180); } }
    this.camY = lerp(this.camY, this.cy, clamp(dt * 3, 0, 1));
    var self = this; this.grips.forEach(function (g) { if (g.st === 2) { g.vy += 900 * dt; g.wy -= g.vy * dt; } });
  };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, self = this;
    ctx.fillStyle = '#efe3cf'; ctx.fillRect(0, 0, w, h);
    for (var r = 0; r < 12; r++) { var yy = ((this.camY * 1 + r * 90) % (12 * 90)); D.line(ctx, [[0, h - yy], [w, h - yy + 10]], { lw: 1.5, seed: 2101 + r, ink: 'rgba(150,120,80,.25)' }); }
    this.deco.forEach(function (d, i) { var y = self.screenY(d.y - 200); if (y < -20 || y > h + 20) return; D.ellipse(ctx, d.x * w, y, d.r, d.r * 0.8, d.c, { seed: 2110 + i % 9, lw: 1.5 }); });
    // Glocke oben (Ziel nach der Runde)
    if (this.finishing) U.hint(ctx, '🔔 Gipfel erreicht!', w / 2, h * 0.3, this.t, 22);
    // Griffe
    this.grips.forEach(function (g) { if (g.st === 3) return; var y = self.screenY(g.wy), R = 34;
      if (g.hl) { ctx.lineWidth = 6; ctx.strokeStyle = C.greenD; ctx.beginPath(); ctx.arc(g.x, y, R + 12, 0, 7); ctx.stroke(); }
      var pts = []; for (var k = 0; k < 9; k++) { var a = k / 9 * Math.PI * 2, rr = R * (0.85 + 0.2 * Math.sin(k * 2 + g.shape)); pts.push([g.x + Math.cos(a) * rr * 1.2, y + Math.sin(a) * rr]); }
      D.shape(ctx, pts, g.st === 2 ? C.grey : g.col, { seed: 2120 + g.shape, shade: 'rgba(0,0,0,.12)' });
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(g.x, y, R * 0.62, 0, 7); ctx.fill(); U.numText(ctx, g.v, g.x, y + 1, R * 1.15, 20); });
    // Seil + Kletterer
    var cy = this.screenY(this.cy), sl = Math.sin(this.slip * 14) * 8 * this.slip;
    ctx.strokeStyle = C.red; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(this.cx, cy - 40); ctx.lineTo(this.cx + 6, h + 10); ctx.stroke();
    D.pencil(ctx, this.cx + sl, cy + 10 + this.slip * 20, clamp(h / 800, 0.6, 0.9), { t: this.t, happy: !!this.target, stumble: this.slip });
    if (this.drag) { ctx.strokeStyle = 'rgba(46,42,58,.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(this.cx + 12, cy - 70); ctx.lineTo(this.drag.x, this.drag.y); ctx.stroke(); D.ellipse(ctx, this.drag.x, this.drag.y, 9, 9, '#fff', { seed: 2130 }); }
    // Höhenanzeige
    ctx.fillStyle = D.INK; ctx.font = '600 16px Fredoka, sans-serif'; ctx.textAlign = 'right'; ctx.fillText(this.height + ' Griffe hoch', w - 12, h - 14);
    this.parts.draw(ctx);
    if (!this.locked && !this.drag && this.qn <= 2 && this.t - this.t0 < 5) { U.hint(ctx, 'Zieh die Hand zum richtigen Griff!', w / 2, cy + 46 > h - 30 ? h - 40 : cy + 46, this.t, 15); var g0 = this.grips[0]; if (g0) var hk = ((this.t * 0.6) % 1) * 0.65; U.hand(ctx, lerp(this.cx, g0.x, hk), lerp(cy - 70, this.screenY(g0.wy), hk), this.t); }
  };
  P.thumb = function () { this.question({ answer: 8 }, [8, 6, 9]); this.drag = { x: lerp(this.cx, this.grips[0].x, 0.7), y: lerp(this.screenY(0) - 70, this.screenY(this.grips[0].wy), 0.7) }; };
  G.register({ id: 'klettern', song: 'wolkenreise', name: 'Kletterwand', desc: 'Zieh die Hand zum richtigen Griff', input: 'choice', nChoices: 3, make: function (w, h, env) { return new Climb(w, h, env); } });
})(this);
