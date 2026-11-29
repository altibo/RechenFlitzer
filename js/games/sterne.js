/* Welt 11: Sternbilder – richtige Antwort lässt einen Stern leuchten; mit dem Finger eine Linie zum neuen Stern ziehen. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  var SHAPES = [
    { name: 'Großer Wagen', p: [[0.12, 0.35], [0.3, 0.42], [0.45, 0.4], [0.58, 0.5], [0.62, 0.72], [0.86, 0.74], [0.88, 0.5]] },
    { name: 'Haus', p: [[0.25, 0.85], [0.25, 0.5], [0.5, 0.2], [0.75, 0.5], [0.75, 0.85], [0.25, 0.85]] },
    { name: 'Fisch', p: [[0.15, 0.5], [0.35, 0.3], [0.6, 0.35], [0.75, 0.5], [0.9, 0.3], [0.9, 0.7], [0.75, 0.5], [0.6, 0.65], [0.35, 0.7], [0.15, 0.5]] },
    { name: 'Rakete', p: [[0.5, 0.12], [0.62, 0.35], [0.62, 0.7], [0.75, 0.88], [0.25, 0.88], [0.38, 0.7], [0.38, 0.35], [0.5, 0.12]] },
    { name: 'Herz', p: [[0.5, 0.85], [0.18, 0.5], [0.25, 0.25], [0.5, 0.38], [0.75, 0.25], [0.82, 0.5], [0.5, 0.85]] }
  ];
  function Stars(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.si = Math.floor(Math.random() * SHAPES.length); this.lit = 1; this.links = 0; this.want = false; this.drag = null; this.cloud = 0; this.done = []; this.idle = 0;
    this.bg = []; for (var i = 0; i < 60; i++) this.bg.push([Math.random(), Math.random(), rnd(0.6, 1.8), rnd(0, 6)]); }
  var P = Stars.prototype; U.base(P);
  P.box = function () { var top = this.h * 0.22, bot = this.h * 0.95, s = Math.min(this.w * 0.9, (bot - top) * 1.2); return { x: (this.w - s) / 2, y: top, w: s, h: bot - top }; };
  P.pt = function (i) { var b = this.box(), p = SHAPES[this.si].p[i]; return { x: b.x + p[0] * b.w, y: b.y + p[1] * b.h }; };
  P.question = function () { this.want = false; };
  P.correct = function () { this.lit++; this.want = true; this.idle = 0; root.Sfx && root.Sfx.play('star'); var p = this.pt(this.lit - 1); this.parts.burst(p.x, p.y, 10, [C.yellow, '#fff'], 160); };
  P.wrong = function () { this.cloud = 1.6; root.Sfx && root.Sfx.play('plop'); this.ready(1700); };
  P.connect = function () {
    this.links++; this.want = false; root.Sfx && root.Sfx.play('pop');
    var n = SHAPES[this.si].p.length;
    if (this.lit >= n) { // Sternbild fertig
      var self = this, nm = SHAPES[this.si].name; this.env.bonus && this.env.bonus(5, nm + '! +5'); this.parts.burst(this.w / 2, this.h * 0.5, 40, [C.yellow, '#fff', C.blue], 340);
      this.done.push(this.si); this.later(1200, function () { self.si = (self.si + 1 + Math.floor(Math.random() * (SHAPES.length - 1))) % SHAPES.length; self.lit = 1; self.links = 0; self.ready(0); });
    } else this.ready(250);
  };
  P.pointer = function (type, x, y) {
    if (!this.want) return; var a = this.pt(this.lit - 2), b = this.pt(this.lit - 1);
    if (type === 'down' && U.dist(x, y, a.x, a.y) < 60) this.drag = { x: x, y: y };
    else if (type === 'move' && this.drag) { this.drag.x = x; this.drag.y = y; if (U.dist(x, y, b.x, b.y) < 44) { this.drag = null; this.connect(); } }
    else if (type === 'up') this.drag = null;
  };
  P.key = function (k, down) { if (down && k === ' ' && this.want) this.connect(); };
  P.test = function () { if (!this.want || this.drag) return null; var a = this.pt(this.lit - 2), b = this.pt(this.lit - 1); return { action: 'drag', x0: a.x, y0: a.y, x1: b.x, y1: b.y }; };
  P.update = function (dt) { this.t += dt; this.parts.update(dt); this.tickFinish(dt); this.cloud = Math.max(0, this.cloud - dt); if (this.want && !this.drag) { this.idle += dt; if (this.idle > 9) { this.idle = 0; this.connect(); } } };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, self = this, sh = SHAPES[this.si], n = sh.p.length;
    var g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d2350'); g.addColorStop(1, '#3a3f7a'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    this.bg.forEach(function (s) { ctx.globalAlpha = 0.45 + 0.35 * Math.sin(self.t * 0.8 + s[3]); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s[0] * w, s[1] * h, s[2], 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
    D.ellipse(ctx, w * 0.88, h * 0.12, 26, 26, '#fff6c2', { seed: 1201, ink: 'rgba(255,255,255,.6)' });
    // Verbindungen
    ctx.lineCap = 'round';
    for (var i = 1; i <= this.links; i++) { var a = this.pt(i - 1), b = this.pt(i); ctx.strokeStyle = 'rgba(255,230,120,.9)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    if (this.drag) { var a2 = this.pt(this.lit - 2); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(a2.x, a2.y); ctx.lineTo(this.drag.x, this.drag.y); ctx.stroke(); ctx.setLineDash([]); }
    // Sterne (Zielpunkte)
    for (var k = 0; k < n; k++) { var p = this.pt(k), on = k < this.lit, nw = this.want && k === this.lit - 1;
      if (k > 0 && sh.p[k][0] === sh.p[0][0] && sh.p[k][1] === sh.p[0][1]) continue;
      var r = on ? 15 + (nw ? 4 * Math.sin(this.t * 4) + 4 : 0) : 7;
      D.star(ctx, p.x, p.y, r, on ? C.yellow : 'rgba(255,255,255,.35)', 1210 + k); }
    if (this.cloud > 0) { D.cloud(ctx, lerp(-100, w + 100, 1 - this.cloud / 1.6), h * 0.5, 1.4, 9); }
    this.parts.draw(ctx);
    ctx.fillStyle = '#fff'; ctx.font = '600 16px Fredoka, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('Sternbild: ' + (this.lit >= n ? sh.name : '?'), 14, h - 14);
    for (var d = 0; d < this.done.length; d++) D.star(ctx, w - 18 - d * 20, h - 18, 8, C.yellow, d);
    if (this.want && !this.drag) { var a3 = this.pt(this.lit - 2), b3 = this.pt(this.lit - 1); U.hint(ctx, 'Verbinde die Sterne mit dem Finger!', w / 2, h * 0.3, this.t, 16); U.hand(ctx, lerp(a3.x, b3.x, (this.t * 0.7) % 1), lerp(a3.y, b3.y, (this.t * 0.7) % 1) + 10, this.t); }
  };
  P.thumb = function () { this.si = 0; this.lit = 5; this.links = 3; this.want = true; this.drag = { x: lerp(this.pt(3).x, this.pt(4).x, 0.6), y: lerp(this.pt(3).y, this.pt(4).y, 0.6) }; };
  G.register({ id: 'sterne', song: 'weltraum', name: 'Sternbilder', desc: 'Schreiben, dann Sterne verbinden', input: 'hand', make: function (w, h, env) { return new Stars(w, h, env); } });
})(this);
