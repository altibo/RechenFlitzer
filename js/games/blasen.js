/* Welt 5: Blasen-Pop – der Frosch pustet Zahlenblasen; tippe die Blase mit der richtigen Antwort. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  var TINTS = ['rgba(95,168,255,.22)', 'rgba(255,143,171,.22)', 'rgba(123,211,137,.24)', 'rgba(182,148,255,.24)'];
  function Bub(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.bubs = []; this.q = null; this.locked = true; this.blow = 0; this.qn = 0; this.mood = 0; this.finishing = false; this.cb = null; this.popped = 0; }
  var P = Bub.prototype;
  P.resize = function (w, h) { this.w = w; this.h = h; };
  P.R = function () { return clamp(Math.min(this.w, this.h) * 0.11, 42, 70); };
  P.frogPos = function () { return { x: this.w / 2, y: this.h * 0.92 }; };
  P.question = function (q, choices, again) {
    this.q = q; this.ch = choices; this.locked = false; this.t0 = this.t; if (!again) this.qn++; this.again = !!again;
    var n = choices.length, slots = [], R = this.R(), self = this, f = this.frogPos();
    for (var i = 0; i < n; i++) slots.push((i + 0.5) / n); slots.sort(function () { return Math.random() - 0.5; });
    var span = Math.min(this.w - 2 * R - 20, Math.max(this.w * 0.8, n * R * 2.3));
    this.bubs = choices.map(function (v, i) {
      var tx = self.w / 2 + (slots[i] - 0.5) * span;
      return { v: v, x: f.x, y: f.y - 40, tx: tx, r: R * rnd(0.92, 1.05), born: self.t + i * 0.28, vy: (again ? 0.75 : 1) * self.h * rnd(0.07, 0.095), ph: rnd(0, 6), state: 0, shake: 0, tint: TINTS[i % 4], seed: 200 + i, dy: (Math.round(slots[i] * n - 0.5) % 2) * R * 1.5 };
    });
    this.blow = 1; root.Sfx && root.Sfx.play('tap');
  };
  P.posOf = function (b) {
    var age = this.t - b.born; if (age < 0) return null;
    var k = clamp(age / 0.6, 0, 1), f = this.frogPos();
    var x = lerp(f.x, b.tx, k) + Math.sin(this.t * 1.3 + b.ph) * 14 * k + Math.sin(b.shake * 30) * 8 * b.shake;
    var y = lerp(f.y - 40, this.h * 0.78 - b.dy, k) - Math.max(0, age - 0.6) * b.vy;
    return { x: x, y: y, s: 0.3 + 0.7 * k };
  };
  P.pointer = function (type, x, y) {
    if (type !== 'down' || this.locked) return;
    for (var i = this.bubs.length - 1; i >= 0; i--) { var b = this.bubs[i], p = this.posOf(b); if (!p || b.state) continue;
      if (Math.hypot(x - p.x, y - p.y) < b.r * p.s * 1.12 + 8) { this.pick(b); return; } }
  };
  P.pick = function (b) { this.locked = true; this.picked = b; this.env.answer && this.env.answer(b.v, this.t - this.t0 < 3.2); };
  P.key = function () {};
  P.test = function (wrong) { if (this.locked) return null; var q = this.q, b = this.bubs.filter(function (b) { return (b.v === q.answer) !== !!wrong; })[0], p = b && this.posOf(b); if (!p || p.s < 1 || this.t - b.born < 0.9) return null; return { action: 'tap', x: p.x, y: p.y }; };
  P.popB = function (b, big) { var p = this.posOf(b); if (!p) return; b.state = 3; this.parts.burst(p.x, p.y, big ? 24 : 8, big ? U.CONF : ['#fff', '#cfe6ff'], big ? 300 : 120); };
  P.correct = function () { var self = this; this.popB(this.picked, true); this.popped++; this.mood = 1.2; root.Sfx && root.Sfx.play('pop');
    this.bubs.forEach(function (b, i) { if (!b.state) setTimeout(function () { if (!b.state) { self.popB(b, false); root.Sfx && root.Sfx.play('plop'); } }, 250 + i * 90); });
    setTimeout(function () { self.env.ready && self.env.ready(); }, 700); };
  P.wrong = function () { var q = this.q, self = this; this.picked.state = 2; this.picked.shake = 1; 
    this.bubs.forEach(function (b) { if (b.v === q.answer) b.state = 1; });
    setTimeout(function () { self.bubs.forEach(function (b) { if (b.state !== 3) self.popB(b, false); }); self.env.ready && self.env.ready(); }, 1700); };
  P.finish = function (cb) { this.finishing = true; this.cb = cb; this.finT = 0; this.locked = true; var f = this.frogPos();
    for (var i = 0; i < 4; i++) this.parts.burst(f.x + rnd(-120, 120), this.h * rnd(0.3, 0.6), 14, U.CONF, 260); };
  P.placement = function () { return 0; };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.blow = Math.max(0, this.blow - dt * 1.5); this.mood = Math.max(0, this.mood - dt);
    var self = this; this.bubs.forEach(function (b) { b.shake = Math.max(0, b.shake - dt * 1.5); });
    if (!this.locked && this.bubs.length) {
      var gone = this.bubs.every(function (b) { var p = self.posOf(b); return p && p.y < -b.r; });
      if (gone) { this.env.popup && this.env.popup('Nochmal – tippe eine Blase!', 'soft'); this.question(this.q, this.ch, true); }
    }
    if (this.finishing) { this.finT += dt; if (this.finT > 1.6 && this.cb) { var cb = this.cb; this.cb = null; cb(); } }
  };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, self = this, f = this.frogPos();
    var g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e6f4ff'); g.addColorStop(1, '#d9f2e4'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    D.sun(ctx, 60, 60, 20, this.t); D.cloud(ctx, w * 0.7, 70, 0.6, 4);
    // Teich + Schilf
    D.ellipse(ctx, w / 2, h * 0.97, w * 0.62, h * 0.1, '#8fd0ff', { seed: 210, shadeBottom: C.blueD });
    for (var i = 0; i < 7; i++) { var rx = (i < 4 ? i * 0.07 + 0.03 : 0.72 + (i - 4) * 0.09) * w, sw = Math.sin(this.t * 1.2 + i) * 4; D.line(ctx, [[rx, h], [rx + sw, h * 0.8]], { lw: 3, seed: 220 + i, ink: C.greenD }); D.ellipse(ctx, rx + sw, h * 0.8, 5, 14, '#a5683a', { seed: 230 + i, lw: 2 }); }
    D.ellipse(ctx, f.x, f.y + 4, 62, 16, C.green, { seed: 240, shadeBottom: C.greenD });
    D.frog(ctx, f.x, f.y, 1.5 + this.blow * 0.1, this.t);
    if (this.blow > 0) D.ellipse(ctx, f.x, f.y - 18, 7 + this.blow * 6, 5 + this.blow * 4, C.pink, { seed: 241, lw: 2 });
    if (this.mood > 0) D.star(ctx, f.x + 50, f.y - 70 - (1.2 - this.mood) * 30, 12, C.yellow, 5);
    this.bubs.forEach(function (b) {
      if (b.state === 3) return; var p = self.posOf(b); if (!p) return; var r = b.r * p.s;
      ctx.save(); ctx.globalAlpha = b.state === 2 ? 0.55 : 1;
      ctx.fillStyle = b.state === 2 ? 'rgba(154,161,176,.35)' : b.tint; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(46,42,58,.75)'; ctx.stroke();
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.72, -2.5, -1.7); ctx.stroke();
      if (b.state === 1) { ctx.lineWidth = 6; ctx.strokeStyle = C.greenD; ctx.beginPath(); ctx.arc(p.x, p.y, r + 7, 0, 7); ctx.stroke(); }
      if (p.s > 0.6) U.numText(ctx, b.v, p.x, p.y + 2, r * 1.55, Math.round(r * 0.62));
      ctx.restore();
    });
    this.parts.draw(ctx);
    for (var k = 0; k < Math.min(this.popped, 15); k++) D.star(ctx, 22 + (k % 8) * 22, h * 0.86 + Math.floor(k / 8) * 22 - 70, 9, C.yellow, k + 1);
    if (!this.locked && (this.qn <= 2 || this.again) && this.t - this.t0 < 4) { U.hint(ctx, 'Tippe die Blase mit der richtigen Zahl!', w / 2, h * 0.14, this.t, 16); }
  };
  P.thumb = function () { this.question({ answer: 15 }, [12, 15, 18, 14]); this.t += 2; };
  G.register({ id: 'blasen', song: 'froschteich', name: 'Blasen-Pop', desc: 'Tippe die richtige Zahlenblase!', input: 'choice', nChoices: 4, make: function (w, h, env) { return new Bub(w, h, env); } });
})(this);
