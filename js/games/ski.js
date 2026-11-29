/* Welt 16: Ski-Slalom – Finger links/rechts gedrückt halten lenkt den Skifahrer durchs Tor mit der richtigen Zahl. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  var GATE_T = 6.5;
  function Ski(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.x = w / 2; this.head = 0; this.steer = 0; this.row = null; this.trail = []; this.trees = []; this.boost = 0; this.wob = 0; this.qn = 0;
    for (var i = 0; i < 14; i++) this.trees.push({ x: Math.random() < 0.5 ? rnd(0, 0.1) : rnd(0.9, 1), y: rnd(0, 1.2) }); }
  var P = Ski.prototype; U.base(P);
  P.skierY = function () { return this.h * 0.3; };
  P.speed = function () { return this.h * 0.16 * (1 + this.boost * 0.8) * (1 - this.wob * 0.4); };
  P.question = function (q, ch, again) { this.qn++; var R = this.h + 40; this.row = { q: q, ch: ch, y: R, done: false, t0: this.t, again: again, alignT: null }; this.row.v = (R - this.skierY()) / GATE_T; };
  P.gx = function (i) { return this.w * [0.2, 0.5, 0.8][i]; };
  P.gw = function () { return clamp(this.w * 0.2, 70, 150); };
  P.pointer = function (type, x) { if (type === 'down' || (type === 'move' && this.held)) { this.held = true; this.steer = x < this.w / 2 ? -1 : 1; } if (type === 'up') { this.held = false; this.steer = 0; } };
  P.key = function (k, down) { if (k === 'ArrowLeft') this.steer = down ? -1 : 0; if (k === 'ArrowRight') this.steer = down ? 1 : 0; };
  P.test = function (wrong) { var r = this.row; if (!r || r.done) return null; var ci = r.ch.indexOf(r.q.answer); if (wrong) ci = (ci + 1) % 3; var tx = this.gx(ci), d = tx - (this.x + this.head * this.w * 0.5 / 2.2);
    if (Math.abs(d) < 12) return null; return { action: 'hold', x: d > 0 ? this.w * 0.85 : this.w * 0.15, y: this.h * 0.7, ms: clamp(Math.abs(d) * 0.8, 40, 300) }; };
  P.correct = function () { this.boost = 1; root.Sfx && root.Sfx.play('boost'); this.ready(600); };
  P.wrong = function () { this.wob = 1.2; root.Sfx && root.Sfx.play('skid'); this.ready(1700); };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.tickFinish(dt); this.boost = Math.max(0, this.boost - dt * 0.7); this.wob = Math.max(0, this.wob - dt);
    // Kurvenfahren: gedrückt halten dreht, loslassen richtet langsam gerade
    if (this.steer) this.head = clamp(this.head + this.steer * 2.6 * dt, -1, 1); else this.head = lerp(this.head, 0, clamp(dt * 2.2, 0, 1));
    this.x = clamp(this.x + this.head * this.w * 0.5 * dt, 24, this.w - 24);
    var sp = this.speed(), self = this;
    this.trees.forEach(function (t) { t.y -= sp * dt / self.h; if (t.y < -0.1) { t.y = 1.15; t.x = Math.random() < 0.5 ? rnd(0, 0.1) : rnd(0.9, 1); } });
    this.trail.forEach(function (p) { p[1] -= sp * dt; }); if (this.t % 0.05 < dt) this.trail.push([this.x, this.skierY() + 10]); this.trail = this.trail.filter(function (p) { return p[1] > -10; });
    var r = this.row;
    if (r) { r.y -= r.v * dt * (1 + this.boost * 0.5);
      var ci = r.ch.indexOf(r.q.answer); if (!r.done && r.alignT == null && Math.abs(this.x - this.gx(ci)) < this.gw() * 0.4) r.alignT = this.t - r.t0;
      if (!r.done && r.y <= this.skierY()) { r.done = true; var hit = -1; for (var i = 0; i < 3; i++) if (Math.abs(this.x - this.gx(i)) < this.gw() / 2) hit = i;
        if (hit < 0) { r.miss = true; this.env.popup && this.env.popup('Fahr durch ein Tor!', 'soft'); var q = r.q, ch = U.shuffle(r.ch.slice()); this.later(700, function () { if (self.row === r) self.question(q, ch, true); }); }
        else { r.hit = hit; r.ok = r.ch[hit] === r.q.answer; this.parts.burst(this.x, this.skierY(), r.ok ? 20 : 8, r.ok ? U.CONF : ['#fff'], 220); this.env.answer && this.env.answer(r.ch[hit], r.ok && r.alignT != null && r.alignT < 3.5); } }
    }
  };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, self = this, sy = this.skierY(), r = this.row;
    ctx.fillStyle = '#f7fbff'; ctx.fillRect(0, 0, w, h);
    for (var k = 0; k < 10; k++) { var yy = ((k * 0.13 * h - this.t * this.speed() * 0.3) % h + h) % h; D.line(ctx, [[w * ((k * 37) % 100) / 100, yy], [w * ((k * 37) % 100) / 100 + 30, yy + 4]], { lw: 1.5, seed: 1700 + k, ink: 'rgba(120,160,210,.4)' }); }
    ctx.strokeStyle = 'rgba(140,170,210,.6)'; ctx.lineWidth = 2; ctx.beginPath(); this.trail.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke();
    this.trees.forEach(function (t, i) { var x = t.x * w, y = t.y * h; D.shape(ctx, [[x, y - 50], [x + 22, y], [x - 22, y]], '#3c9a5a', { seed: 1710 + i % 6 }); D.shape(ctx, [[x, y - 50], [x + 9, y - 36], [x - 9, y - 36]], '#fff', { seed: 1720 + i % 6, lw: 1.5 }); });
    if (r) { var ci = r.ch.indexOf(r.q.answer), gw = this.gw();
      for (var i = 0; i < 3; i++) { var gx = this.gx(i), col = [C.red, C.blue, C.orange][i];
        var st = r.done && !r.miss ? (i === ci ? 1 : i === r.hit ? 2 : 0) : (r.miss && i === ci ? 1 : 0);
        [-1, 1].forEach(function (sd) { D.line(ctx, [[gx + sd * gw / 2, r.y], [gx + sd * gw / 2, r.y - 50]], { lw: 3, seed: 1730 + i }); D.shape(ctx, [[gx + sd * gw / 2, r.y - 50], [gx + sd * gw / 2 - sd * 22, r.y - 42], [gx + sd * gw / 2, r.y - 34]], col, { seed: 1735 + i, lw: 2 }); });
        U.sign(ctx, r.ch[i], gx, r.y - 66, gw * 0.75, 34, st === 1 ? '#c9f2cf' : st === 2 ? '#ffd9c7' : '#fff', 1740 + i, 22); } }
    // Skifahrer (Bleistift mit Skiern)
    ctx.save(); ctx.translate(this.x, sy); ctx.rotate(this.head * 0.5 + Math.sin(this.wob * 12) * 0.2 * this.wob);
    D.line(ctx, [[-8, 2], [-8, 34]], { lw: 5, seed: 1750, ink: C.red }); D.line(ctx, [[8, 2], [8, 34]], { lw: 5, seed: 1751, ink: C.red });
    D.pencil(ctx, 0, 14, 0.6, { t: this.t, happy: this.boost > 0.2, stumble: this.wob > 0 ? this.wob : 0 });
    ctx.restore();
    this.parts.draw(ctx);
    if (r && !r.done && r.y > h * 0.6 && (this.qn <= 2 || r.again)) { U.hint(ctx, 'Halte links oder rechts gedrückt zum Lenken!', w / 2, h * 0.5, this.t, 15); U.hand(ctx, w * (0.25 + 0.5 * ((Math.floor(this.t / 1.5)) % 2)), h * 0.58, this.t); }
  };
  P.thumb = function () { this.question({ answer: 12 }, [12, 14, 21]); this.row.y = this.h * 0.62; this.x = this.w * 0.3; this.head = -0.3; };
  G.register({ id: 'ski', song: 'winterzauber', name: 'Ski-Slalom', desc: 'Lenk durchs richtige Tor', input: 'choice', nChoices: 3, make: function (w, h, env) { return new Ski(w, h, env); } });
})(this);
