/* Welt 19: Schneeball – vom unteren Rand Richtung Schneemann mit der richtigen Zahl wischen (oder ihn antippen). */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  function Snow(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.men = []; this.ball = null; this.swipe = null; this.locked = true; this.qn = 0; this.hits = 0;
    this.flakes = []; for (var i = 0; i < 40; i++) this.flakes.push([Math.random(), Math.random(), rnd(1, 3), rnd(0, 6)]); }
  var P = Snow.prototype; U.base(P);
  P.rowY = function () { return this.h * 0.5; };
  P.origin = function () { return { x: this.w / 2, y: this.h * 0.93 }; };
  P.question = function (q, ch) { this.q = q; this.locked = false; this.t0 = this.t; this.qn++; var self = this, n = ch.length;
    this.men = ch.map(function (v, i) { return { v: v, x: self.w * (i + 0.5) / n, pop: 0, ph: rnd(0, 6), st: 0, col: [C.red, C.blue, C.green][i % 3] }; }); };
  P.throwTo = function (tx, ty) { var o = this.origin(); this.ball = { x0: o.x, y0: o.y, x1: tx, y1: ty, t: 0 }; root.Sfx && root.Sfx.play('flick'); };
  P.pointer = function (type, x, y) {
    if (this.locked || this.ball) return;
    if (type === 'down') this.swipe = { x0: x, y0: y, x: x, y: y, t0: this.t };
    else if (type === 'move' && this.swipe) { this.swipe.x = x; this.swipe.y = y; }
    else if (type === 'up' && this.swipe) { var s = this.swipe; this.swipe = null; var dx = s.x - s.x0, dy = s.y - s.y0, ry = this.rowY() - 40;
      if (dy < -30) { var k = (ry - s.y0) / dy; this.throwTo(s.x0 + dx * k, ry); } // Wischen: Richtung verlängern
      else if (Math.abs(dx) < 15 && Math.abs(dy) < 15) this.throwTo(x, ry);       // Antippen
    }
  };
  P.test = function (wrong) { if (this.locked || this.ball || this.swipe) return null; var q = this.q, m = this.men.filter(function (m) { return (m.v === q.answer) !== !!wrong; })[0]; if (!m || m.pop < 1) return null; var o = this.origin(); return { action: 'drag', x0: o.x, y0: o.y - 10, x1: lerp(o.x, m.x, 0.45), y1: lerp(o.y - 10, this.rowY() - 40, 0.45) }; };
  P.correct = function () { var m = this.hit; m.st = 2; this.hits++; this.parts.burst(m.x, this.rowY() - 60, 26, ['#fff', '#dff1ff', C.yellow], 300); root.Sfx && root.Sfx.play('pop'); this.ready(900); };
  P.wrong = function () { var m = this.hit, q = this.q; m.st = 3; root.Sfx && root.Sfx.play('plop'); this.men.forEach(function (o) { if (o.v === q.answer) o.hl = true; }); this.ready(1800); };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.tickFinish(dt); var self = this;
    this.men.forEach(function (m) { if (m.st !== 2) m.pop = Math.min(1, m.pop + dt * 2.5); else m.pop = Math.max(0, m.pop - dt * 3); });
    var b = this.ball;
    if (b) { b.t += dt / 0.55; if (b.t >= 1) { this.ball = null; var hit = null, mw = this.mw();
        this.men.forEach(function (m) { if (Math.abs(m.x - b.x1) < mw * 0.55) hit = m; });
        this.parts.burst(b.x1, b.y1, 10, ['#fff', '#e6f2ff'], 160);
        if (hit && !this.locked) { this.locked = true; this.hit = hit; this.env.answer && this.env.answer(hit.v, this.t - this.t0 < 4.5); }
        else { root.Sfx && root.Sfx.play('land'); this.env.popup && this.env.popup('Daneben – nochmal!', 'soft'); } } }
  };
  P.mw = function () { return clamp(this.w / 3.4, 80, 170); };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, ry = this.rowY(), self = this, mw = this.mw();
    var g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#cfe3f7'); g.addColorStop(1, '#eef6ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    D.shape(ctx, [[0, ry - 90], [w * 0.25, ry - 150], [w * 0.5, ry - 100], [w * 0.75, ry - 160], [w, ry - 110], [w, ry], [0, ry]], '#fff', { seed: 2001, ink: 'rgba(46,42,58,.5)' });
    // Schneemänner hinter Schneewall
    this.men.forEach(function (m) { var s = mw / 140, up = (1 - m.pop) * 120 * s + Math.sin(self.t * 2 + m.ph) * 3, x = m.x, y = ry + up;
      ctx.globalAlpha = m.st === 3 ? 0.6 : 1;
      D.ellipse(ctx, x, y - 50 * s, 44 * s, 40 * s, '#fff', { seed: 2010 });
      D.ellipse(ctx, x, y - 110 * s, 30 * s, 28 * s, '#fff', { seed: 2011 });
      ctx.fillStyle = D.INK; ctx.beginPath(); ctx.arc(x - 10 * s, y - 116 * s, 3.5 * s, 0, 7); ctx.arc(x + 10 * s, y - 116 * s, 3.5 * s, 0, 7); ctx.fill();
      D.shape(ctx, [[x, y - 106 * s], [x + 22 * s, y - 102 * s], [x, y - 98 * s]], C.orange, { seed: 2012, lw: 1.5 });
      D.rect(ctx, x - 22 * s, y - 150 * s, 44 * s, 14 * s, m.col, { seed: 2013, lw: 2 }); D.rect(ctx, x - 14 * s, y - 172 * s, 28 * s, 24 * s, m.col, { seed: 2014, lw: 2 });
      if (m.hl) { ctx.lineWidth = 6; ctx.strokeStyle = C.greenD; ctx.beginPath(); ctx.arc(x, y - 80 * s, 80 * s, 0, 7); ctx.stroke(); }
      U.sign(ctx, m.v, x, y - 52 * s, mw * 0.62, 36 * s + 6, m.st === 3 ? '#ffd9c7' : '#fff', 2015, Math.round(22 * s + 6)); ctx.globalAlpha = 1; });
    D.rect(ctx, -10, ry, w + 20, 40, '#fff', { seed: 2020, ink: 'rgba(46,42,58,.6)' });
    ctx.fillStyle = '#f7fbff'; ctx.fillRect(0, ry + 38, w, h - ry);
    // Schneeball-Haufen + Wurf
    var o = this.origin(); for (var i = 0; i < 3; i++) D.ellipse(ctx, o.x - 50 + i * 24, o.y + 8, 12, 10, '#fff', { seed: 2030 + i, ink: 'rgba(46,42,58,.6)' });
    if (!this.ball && !this.locked) D.ellipse(ctx, o.x, o.y - 12, 16, 15, '#fff', { seed: 2035 });
    var b = this.ball; if (b) { var x = lerp(b.x0, b.x1, b.t), y = lerp(b.y0, b.y1, b.t) - Math.sin(b.t * Math.PI) * 80, r = 16 * (1 - b.t * 0.55); D.ellipse(ctx, x, y, r, r, '#fff', { seed: 2036 }); }
    if (this.swipe) { ctx.strokeStyle = 'rgba(60,110,180,.5)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(this.swipe.x0, this.swipe.y0); ctx.lineTo(this.swipe.x, this.swipe.y); ctx.stroke(); }
    this.flakes.forEach(function (f) { var fx = (f[0] * w + Math.sin(self.t + f[3]) * 10), fy = ((f[1] * h + self.t * 30 * f[2]) % h); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(fx, fy, f[2], 0, 7); ctx.fill(); });
    for (var k = 0; k < Math.min(this.hits, 12); k++) D.star(ctx, 16 + k * 20, h - 14, 8, C.yellow, k);
    this.parts.draw(ctx);
    if (!this.locked && !this.ball && this.qn <= 2 && this.t - this.t0 < 5) { U.hint(ctx, 'Wisch den Schneeball zum richtigen Schneemann!', w / 2, h * 0.72, this.t, 15); U.hand(ctx, o.x + 30, o.y - 20 - (this.t * 60) % 80, this.t); }
  };
  P.thumb = function () { this.question({ answer: 35 }, [30, 35, 40]); this.men.forEach(function (m) { m.pop = 1; }); this.ball = { x0: this.w / 2, y0: this.h * 0.93, x1: this.men[1].x, y1: this.rowY() - 40, t: 0.6 }; };
  G.register({ id: 'schneeball', song: 'winterzauber', name: 'Schneeball', desc: 'Wisch zum richtigen Schneemann', input: 'choice', nChoices: 3, make: function (w, h, env) { return new Snow(w, h, env); } });
})(this);
