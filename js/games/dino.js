/* Welt 15: Dino-Eier – richtige Antwort wärmt das Ei; dreimal antippen, dann schlüpft ein Dino. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  var DCOL = [[C.green, C.greenD], [C.orange, C.orangeD], [C.blue, C.blueD], [C.pink, C.pinkD], [C.purple, C.purpleD], [C.teal, '#3fb0a5']];
  function Dino(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.cracks = 0; this.warm = false; this.wob = 0; this.hatched = []; this.baby = null; this.idle = 0; this.egg = 0; this.cold = 0; }
  var P = Dino.prototype; U.base(P);
  P.eggPos = function () { return { x: this.w / 2, y: this.h * 0.62, r: clamp(Math.min(this.w, this.h) * 0.16, 60, 110) }; };
  P.question = function () { };
  P.correct = function () { this.warm = true; this.idle = 0; this.cracks = 0; root.Sfx && root.Sfx.play('tap'); };
  P.wrong = function () { this.cold = 1.6; this.wob = 1; root.Sfx && root.Sfx.play('plop'); this.ready(1700); };
  P.tapEgg = function () {
    if (!this.warm) return; this.cracks++; this.wob = 0.6; var e = this.eggPos(); this.parts.burst(e.x + rnd(-30, 30), e.y - e.r * 0.4, 6, ['#fff', '#f6e7c8'], 150); root.Sfx && root.Sfx.play('land');
    if (this.cracks >= 3) { this.warm = false; var col = DCOL[this.egg % DCOL.length]; this.baby = { t: 0, col: col }; this.egg++; this.parts.burst(e.x, e.y - e.r * 0.5, 28, U.CONF, 300); root.Sfx && root.Sfx.play('pop');
      var self = this; this.later(1400, function () { self.hatched.push(col); self.baby = null; self.ready(0); }); }
  };
  P.pointer = function (type, x, y) { if (type !== 'down') return; var e = this.eggPos(); if (U.dist(x, y, e.x, e.y - e.r * 0.3) < e.r * 1.4) this.tapEgg(); };
  P.key = function (k, down) { if (down && k === ' ') this.tapEgg(); };
  P.test = function () { if (!this.warm || this.wob > 0.2) return null; var e = this.eggPos(); return { action: 'tap', x: e.x, y: e.y - e.r * 0.3 }; };
  P.update = function (dt) { this.t += dt; this.parts.update(dt); this.tickFinish(dt); this.wob = Math.max(0, this.wob - dt * 1.5); this.cold = Math.max(0, this.cold - dt); if (this.baby) this.baby.t += dt;
    if (this.warm) { this.idle += dt; if (this.idle > 7) { this.idle = 6.4; this.tapEgg(); } } };
  function dino(ctx, x, y, s, col, t, happy) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    D.shape(ctx, [[-30, 0], [-40, -10], [-62, -6], [-36, -24], [-20, -40], [10, -42], [22, -60], [44, -64], [56, -52], [50, -40], [30, -36], [26, -16], [22, 0]], col[0], { seed: 1601, shade: col[1], shadeFn: function (c) { c.rect(-40, -20, 70, 20); } });
    for (var k = 0; k < 4; k++) D.shape(ctx, [[-30 + k * 12, -30 - k * 3], [-24 + k * 12, -42 - k * 3], [-18 + k * 12, -32 - k * 3]], C.yellow, { seed: 1602 + k, lw: 2 });
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(42, -54, 6, 0, 7); ctx.fill(); ctx.fillStyle = D.INK; ctx.beginPath(); ctx.arc(44, -54, 3, 0, 7); ctx.fill();
    if (happy) D.line(ctx, [[40, -44], [48, -42], [54, -46]], { lw: 2, seed: 1606 });
    D.line(ctx, [[-14, 0], [-14, 10]], { lw: 4, seed: 1607 }); D.line(ctx, [[12, 0], [12, 10]], { lw: 4, seed: 1608 });
    ctx.restore();
  }
  P.draw = function (ctx) {
    var w = this.w, h = this.h, e = this.eggPos(), self = this;
    var g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffe7c4'); g.addColorStop(1, '#fff6e6'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    D.shape(ctx, [[0, h * 0.5], [w * 0.2, h * 0.32], [w * 0.38, h * 0.48], [w * 0.62, h * 0.28], [w * 0.85, h * 0.45], [w, h * 0.35], [w, h * 0.6], [0, h * 0.6]], '#c9a27a', { seed: 1610, lw: 3 });
    D.ellipse(ctx, w * 0.15, h * 0.3, 10, 10, C.orange, { seed: 1611, lw: 2 });
    D.rect(ctx, -10, h * 0.7, w + 20, h * 0.32, '#b7d98a', { seed: 1612, lw: 3 });
    for (var p = 0; p < 4; p++) { var px = (p * 0.31 + 0.05) * w; D.line(ctx, [[px, h * 0.72], [px - 8, h * 0.58]], { lw: 3, seed: 1613 + p, ink: C.greenD }); D.ellipse(ctx, px - 8, h * 0.56, 24, 10, C.green, { seed: 1617 + p }); }
    // Nest
    D.ellipse(ctx, e.x, e.y + e.r * 0.15, e.r * 1.35, e.r * 0.35, '#a87a46', { seed: 1620, shadeBottom: '#7f5a30' });
    // Ei oder Baby
    if (this.baby) { var b = this.baby, s = clamp(e.r / 80, 0.7, 1.4) * Math.min(1, b.t * 3);
      dino(ctx, e.x - 10, e.y - 4 - Math.abs(Math.sin(b.t * 7)) * 20, s * 1.3, b.col, this.t, true);
      D.shape(ctx, [[e.x - e.r * 0.8, e.y], [e.x - e.r * 0.6, e.y - e.r * 0.4], [e.x - e.r * 0.3, e.y - e.r * 0.2], [e.x - e.r * 0.4, e.y + 4]], '#fffaf0', { seed: 1625 });
      D.shape(ctx, [[e.x + e.r * 0.8, e.y], [e.x + e.r * 0.6, e.y - e.r * 0.5], [e.x + e.r * 0.2, e.y - e.r * 0.25], [e.x + e.r * 0.4, e.y + 4]], '#fffaf0', { seed: 1626 }); }
    else {
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(Math.sin(this.t * 22) * 0.12 * this.wob + (this.warm ? Math.sin(this.t * 3) * 0.04 : 0));
      D.ellipse(ctx, 0, -e.r * 0.55, e.r * 0.78, e.r, this.cold > 0 ? '#e6f2ff' : '#fffaf0', { seed: 1630, shade: 'rgba(0,0,0,.08)' });
      var col = DCOL[this.egg % DCOL.length][0]; [[-0.3, -0.9], [0.35, -0.6], [-0.1, -0.25], [0.4, -1.2]].forEach(function (o, i) { D.ellipse(ctx, o[0] * e.r, o[1] * e.r, e.r * 0.12, e.r * 0.09, col, { seed: 1631 + i, lw: 1.5 }); });
      var cr = [[[-0.5, -0.6], [-0.25, -0.75], [-0.05, -0.55], [0.15, -0.8]], [[0.15, -0.8], [0.35, -0.6], [0.55, -0.75]], [[-0.6, -0.35], [-0.3, -0.2], [0, -0.4], [0.3, -0.2], [0.6, -0.35]]];
      for (var c = 0; c < this.cracks; c++) D.line(ctx, cr[c].map(function (q) { return [q[0] * e.r, q[1] * e.r]; }), { lw: 3, seed: 1640 + c });
      ctx.restore();
      if (this.warm) { for (var k = 0; k < 3; k++) { var hx = e.x + (k - 1) * e.r * 0.6, hy = e.y - e.r * 1.75 - ((this.t * 30 + k * 20) % 40); ctx.globalAlpha = 0.6; D.line(ctx, [[hx, hy + 20], [hx + 4, hy + 10], [hx, hy]], { lw: 3, seed: 1650 + k, ink: C.orange }); ctx.globalAlpha = 1; } }
      if (this.cold > 0) U.hint(ctx, 'Brr, noch zu kalt!', w / 2, e.y - e.r * 2, this.t, 16);
    }
    // geschlüpfte Dinos laufen unten
    this.hatched.forEach(function (col, i) { var s2 = clamp(h / 900, 0.45, 0.7), x = ((i * 70 + self.t * 30) % (w + 80)) - 40; dino(ctx, x, h * 0.92, s2, col, self.t, true); });
    this.parts.draw(ctx);
    if (this.warm && !this.baby) { U.hint(ctx, 'Tipp das Ei an! (' + (3 - this.cracks) + 'x)', w / 2, e.y - e.r * 2.05, this.t, 17); U.hand(ctx, e.x + e.r * 0.6, e.y - e.r * 0.2, this.t); }
  };
  P.thumb = function () { this.correct(); this.cracks = 2; this.hatched = [DCOL[0], DCOL[1]]; };
  G.register({ id: 'dino', song: 'froschteich', name: 'Dino-Eier', desc: 'Schreiben, dann Ei aufklopfen', input: 'hand', make: function (w, h, env) { return new Dino(w, h, env); } });
})(this);
