/* Welt 14: Asteroiden – Raumschiff mit dem Finger unter den richtigen Asteroiden schieben, loslassen = Laser! */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  function Ast(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.sx = w / 2; this.tx = w / 2; this.rocks = []; this.bolt = null; this.locked = true; this.qn = 0; this.kills = 0; this.kd = 0;
    this.stars = []; for (var i = 0; i < 70; i++) this.stars.push([Math.random(), Math.random(), rnd(0.5, 2)]); }
  var P = Ast.prototype; U.base(P);
  P.shipY = function () { return this.h * 0.86; };
  P.R = function () { return clamp(Math.min(this.w, this.h) * 0.085, 34, 54); };
  P.question = function (q, ch, again) {
    this.q = q; this.ch = ch; this.locked = false; this.t0 = this.t; if (!again) this.qn++; this.again = !!again; var self = this, n = ch.length;
    var xs = []; for (var i = 0; i < n; i++) xs.push((i + 0.5) / n); U.shuffle(xs);
    this.rocks = ch.map(function (v, i) { return { v: v, x: xs[i] * self.w, y: self.h * 0.16 + 20 - i * 30 - rnd(0, 25), vy: self.h * rnd(0.045, 0.06) * (again ? 0.8 : 1), rot: rnd(0, 6), vr: rnd(-1, 1), st: 0, seed: 1500 + i * 3, wob: rnd(0, 6) }; });
  };
  P.pointer = function (type, x) { if (this.locked) return; if (type === 'down') this.hold = true; if (this.hold) this.tx = clamp(x, 30, this.w - 30); if (type === 'up' && this.hold) { this.hold = false; this.fire(); } };
  P.key = function (k, down) { if (k === 'ArrowLeft') this.kd = down ? -1 : 0; if (k === 'ArrowRight') this.kd = down ? 1 : 0; if (down && k === ' ') this.fire(); };
  P.fire = function () { if (this.bolt || this.locked) return; this.bolt = { x: this.tx, y: this.shipY() - 40 }; this.sx = lerp(this.sx, this.tx, 0.7); root.Sfx && root.Sfx.play('flick'); };
  P.test = function (wrong) { if (this.locked || this.bolt) return null; var q = this.q, r = this.rocks.filter(function (r) { return (r.v === q.answer) !== !!wrong && r.st === 0; })[0]; if (!r || r.y < 40) return null; return { action: 'tap', x: r.x, y: this.h * 0.8 }; };
  P.correct = function () { var r = this.hit; r.st = 2; this.kills++; this.parts.burst(r.x, r.y, 30, [C.orange, C.yellow, '#fff', C.greyD], 320); root.Sfx && root.Sfx.play('pop'); var self = this; this.rocks.forEach(function (o) { if (o !== r) o.st = 4; }); this.ready(800); };
  P.wrong = function () { var r = this.hit, q = this.q; r.st = 3; r.vy = -this.h * 0.1; root.Sfx && root.Sfx.play('plop'); this.rocks.forEach(function (o) { if (o.v === q.answer) o.hl = true; }); this.ready(1800); };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.tickFinish(dt); var self = this, R = this.R();
    if (this.kd) this.tx = clamp(this.tx + this.kd * 480 * dt, 30, this.w - 30);
    this.sx = lerp(this.sx, this.tx, clamp(dt * 10, 0, 1));
    this.rocks.forEach(function (r) { r.rot += r.vr * dt; if (r.st === 4) { r.y += self.h * 0.5 * dt; return; } r.y += r.vy * dt; if (r.st === 3) r.vy += self.h * 0.3 * dt; });
    var b = this.bolt;
    if (b) { b.y -= this.h * 1.6 * dt;
      for (var i = 0; i < this.rocks.length; i++) { var r = this.rocks[i]; if (r.st === 0 && Math.abs(r.x - b.x) < R * 1.05 && Math.abs(r.y - b.y) < R) { this.bolt = null; if (!this.locked) { this.locked = true; this.hit = r; this.env.answer && this.env.answer(r.v, this.t - this.t0 < 5); } break; } }
      if (this.bolt && b.y < -20) { this.bolt = null; } }
    if (!this.locked && this.rocks.length && this.rocks.every(function (r) { return r.y > self.shipY() - 20 || r.st !== 0; })) { this.env.popup && this.env.popup('Schild hält! Nochmal.', 'soft'); this.question(this.q, U.shuffle(this.ch.slice()), true); }
  };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, self = this, R = this.R(), sy = this.shipY();
    ctx.fillStyle = '#141833'; ctx.fillRect(0, 0, w, h);
    this.stars.forEach(function (s) { var y = (s[1] * h + self.t * 20 * s[2]) % h; ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + s[2] * 0.3) + ')'; ctx.fillRect(s[0] * w, y, s[2], s[2]); });
    D.ellipse(ctx, w * 0.85, h * 0.18, 34, 34, C.purple, { seed: 1490, ink: 'rgba(255,255,255,.5)', shadeBottom: C.purpleD });
    this.rocks.forEach(function (r) { if (r.st === 2) return;
      ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot);
      var pts = []; for (var k = 0; k < 11; k++) { var a = k / 11 * Math.PI * 2, rr = R * (0.85 + 0.15 * Math.sin(k * 2.7 + r.seed)); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      D.shape(ctx, pts, r.st === 3 ? '#777' : '#b39a7c', { seed: r.seed, ink: 'rgba(255,255,255,.75)', shade: 'rgba(0,0,0,.18)' });
      D.ellipse(ctx, -R * 0.4, -R * 0.35, R * 0.16, R * 0.12, '#8d775c', { seed: r.seed + 1, lw: 1.5 }); ctx.restore();
      if (r.hl) { ctx.lineWidth = 6; ctx.strokeStyle = C.green; ctx.beginPath(); ctx.arc(r.x, r.y, R + 9, 0, 7); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(r.x, r.y, R * 0.6, 0, 7); ctx.fill(); U.numText(ctx, r.v, r.x, r.y + 1, R * 1.1, Math.round(R * 0.62)); });
    if (this.bolt) { ctx.fillStyle = '#7dffb0'; ctx.fillRect(this.bolt.x - 4, this.bolt.y - 30, 8, 34); ctx.fillStyle = 'rgba(125,255,176,.35)'; ctx.fillRect(this.bolt.x - 9, this.bolt.y - 34, 18, 42); }
    if (this.hold) { ctx.strokeStyle = 'rgba(125,255,176,.35)'; ctx.setLineDash([6, 10]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(this.sx, sy - 40); ctx.lineTo(this.sx, 0); ctx.stroke(); ctx.setLineDash([]); }
    // Raumschiff
    var x = this.sx;
    D.shape(ctx, [[x, sy - 46], [x + 22, sy - 6], [x + 40, sy + 18], [x - 40, sy + 18], [x - 22, sy - 6]], '#e8eefc', { seed: 1510, ink: '#fff', shadeR: '#b9c6e6' });
    D.ellipse(ctx, x, sy - 14, 11, 13, C.blue, { seed: 1511, ink: '#fff' });
    ctx.fillStyle = C.orange; ctx.beginPath(); ctx.moveTo(x - 12, sy + 18); ctx.lineTo(x, sy + 34 + Math.sin(this.t * 18) * 4); ctx.lineTo(x + 12, sy + 18); ctx.fill();
    for (var i = 0; i < Math.min(this.kills, 12); i++) D.star(ctx, 16 + i * 20, h - 14, 8, C.yellow, i);
    this.parts.draw(ctx);
    if (!this.locked && (this.qn <= 2 || this.again) && this.t - this.t0 < 5) { U.hint(ctx, 'Schieb das Schiff darunter – loslassen = Laser!', w / 2, h * 0.62, this.t, 15); U.hand(ctx, x + Math.sin(this.t * 2) * 60, sy + 30, this.t); }
  };
  P.thumb = function () { this.question({ answer: 56 }, [48, 56, 54, 63]); var self = this; this.rocks.forEach(function (r, i) { r.y = self.h * (0.25 + (i % 2) * 0.15); }); this.bolt = { x: this.rocks[1].x, y: this.h * 0.55 }; this.sx = this.tx = this.rocks[1].x; };
  G.register({ id: 'asteroiden', song: 'weltraum', name: 'Asteroiden', desc: 'Schiff schieben & Laser feuern', input: 'choice', nChoices: 4, make: function (w, h, env) { return new Ast(w, h, env); } });
})(this);
