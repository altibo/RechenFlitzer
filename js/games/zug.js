/* Welt 17: Zug-Weichen – Bahnhof mit der richtigen Zahl antippen, die Weiche stellt sich um, der Zug fährt hin. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  var RUN_T = 8;
  function Train(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.sw = 1; this.tr = null; this.locked = true; this.qn = 0; this.cargo = 0; this.smoke = []; }
  var P = Train.prototype; U.base(P);
  P.jx = function () { return this.w * 0.42; }; P.jy = function () { return this.h * 0.64; };
  P.st = function (i) { return { x: this.w * 0.88, y: this.h * [0.4, 0.64, 0.9][i] }; };
  P.path = function (s, k) { // k 0..1 entlang der Strecke (Gerade bis Weiche, dann Kurve zum Bahnhof)
    var jx = this.jx(), jy = this.jy(), e = this.st(k > 0 ? s : s);
    if (k < 0.5) { var u = k / 0.5; return { x: lerp(-60, jx, u), y: jy, a: 0 }; }
    var v = (k - 0.5) / 0.5, x = lerp(jx, e.x - 40, v), yy = lerp(jy, e.y, (1 - Math.cos(Math.min(1, v * 1.6) * Math.PI)) / 2);
    return { x: x, y: yy, a: Math.atan2(e.y - jy, e.x - jx) * Math.sin(Math.min(1, v * 1.6) * Math.PI) * 0.8 };
  };
  P.question = function (q, ch) { this.q = q; this.ch = ch; this.locked = false; this.t0 = this.t; this.qn++; this.tr = { k: 0, done: false }; this.sw = 1; root.Sfx && root.Sfx.play('tap'); };
  P.pointer = function (type, x, y) {
    if (type !== 'down' || !this.tr || this.tr.k >= 0.5) return;
    for (var i = 0; i < 3; i++) { var s = this.st(i); if (Math.abs(x - s.x) < this.w * 0.2 && Math.abs(y - s.y) < this.h * 0.13) { this.setSw(i); return; } }
    if (U.dist(x, y, this.jx(), this.jy()) < 70) this.setSw((this.sw + 1) % 3);
  };
  P.setSw = function (i) { if (this.sw !== i) { this.sw = i; root.Sfx && root.Sfx.play('flick'); if (this.ch[i] === this.q.answer && this.tr.picked == null) this.tr.picked = this.t - this.t0; } };
  P.key = function (k, down) { if (!down || !this.tr || this.tr.k >= 0.5) return; if (k === 'ArrowUp') this.setSw(Math.max(0, this.sw - 1)); if (k === 'ArrowDown') this.setSw(Math.min(2, this.sw + 1)); };
  P.test = function (wrong) { if (!this.tr || this.tr.k >= 0.45) return null; var ci = this.ch.indexOf(this.q.answer); if (wrong) ci = (ci + 1) % 3; if (this.sw === ci) return null; var s = this.st(ci); return { action: 'tap', x: s.x, y: s.y }; };
  P.correct = function () { this.cargo++; this.parts.burst(this.st(this.sw).x, this.st(this.sw).y - 30, 22, U.CONF, 260); root.Sfx && root.Sfx.play('star'); this.ready(700); };
  P.wrong = function () { this.wrongSt = this.sw; root.Sfx && root.Sfx.play('skid'); this.ready(1700); };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.tickFinish(dt); var tr = this.tr;
    if (tr && !tr.done) { tr.k = Math.min(1, tr.k + dt / RUN_T); if (tr.k >= 0.97) { tr.done = true; this.locked = true; var v = this.ch[this.sw]; this.env.answer && this.env.answer(v, v === this.q.answer && tr.picked != null && tr.picked < 3); } }
    if (tr && this.t % 0.25 < dt) { var p = this.path(this.sw, tr.k); this.smoke.push({ x: p.x + 20, y: p.y - 60, r: 8, a: 0.7 }); }
    this.smoke = this.smoke.filter(function (s) { s.y -= 30 * dt; s.r += 10 * dt; s.a -= 0.4 * dt; return s.a > 0; });
  };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, self = this, jx = this.jx(), jy = this.jy();
    ctx.fillStyle = '#d8f0c8'; ctx.fillRect(0, 0, w, h);
    D.ellipse(ctx, w * 0.22, h * 0.3, w * 0.16, h * 0.06, '#a8d8f0', { seed: 1801, lw: 2.5 }); D.ellipse(ctx, w * 0.18, h * 0.29, w * 0.05, h * 0.015, '#fff', { seed: 1803, lw: 0 });
    for (var tt = 0; tt < 5; tt++) { var tx = w * (0.08 + tt * 0.08), ty = h * (0.82 + (tt % 2) * 0.06); D.ellipse(ctx, tx, ty - 26, 18, 22, C.green, { seed: 1802 + tt }); D.line(ctx, [[tx, ty], [tx, ty - 8]], { lw: 3, seed: 1808 }); }
    // Gleise
    function rails(s, hl) { ctx.lineWidth = hl ? 7 : 5; ctx.strokeStyle = hl ? '#6b4a2a' : '#9a8a78'; ctx.beginPath(); for (var k = 0.5; k <= 1.001; k += 0.02) { var p = self.path(s, k); if (k === 0.5) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); } ctx.stroke(); }
    for (var s = 0; s < 3; s++) rails(s, s === this.sw);
    ctx.lineWidth = 7; ctx.strokeStyle = '#6b4a2a'; ctx.beginPath(); ctx.moveTo(-10, jy); ctx.lineTo(jx, jy); ctx.stroke();
    for (var x = 0; x < jx; x += 22) D.line(ctx, [[x, jy - 9], [x, jy + 9]], { lw: 3, seed: 1810, ink: '#8a6a4a' });
    // Weiche (Hebel)
    D.ellipse(ctx, jx, jy, 22, 22, C.yellow, { seed: 1820 }); var a = [-0.7, 0, 0.7][this.sw]; D.line(ctx, [[jx, jy], [jx + Math.cos(a) * 40, jy + Math.sin(a) * 40]], { lw: 5, seed: 1821, ink: C.red });
    // Bahnhöfe
    for (var i = 0; i < 3; i++) { var st = this.st(i), sel = i === this.sw, bw = Math.min(w * 0.22, 140), bh = Math.min(h * 0.16, 90);
      var fill = this.tr && this.tr.done ? (this.ch[i] === this.q.answer ? '#c9f2cf' : i === this.wrongSt ? '#ffd9c7' : '#fff') : sel ? '#fff6c2' : '#fff';
      D.rect(ctx, st.x - bw / 2, st.y - bh, bw, bh * 0.8, fill, { seed: 1830 + i, lw: sel ? 4 : 2.5 });
      D.shape(ctx, [[st.x - bw / 2 - 8, st.y - bh], [st.x, st.y - bh - 26], [st.x + bw / 2 + 8, st.y - bh]], [C.red, C.blue, C.orange][i], { seed: 1835 + i });
      if (this.ch) U.numText(ctx, this.ch[i], st.x, st.y - bh * 0.6, bw * 0.85, Math.round(Math.min(32, bh * 0.4))); }
    // Zug
    if (this.tr) { var k = this.tr.k;
      for (var c = 2; c >= 0; c--) { var p = this.path(this.sw, Math.max(0, k - c * 0.06)); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
        if (c === 0) { D.rect(ctx, -34, -46, 68, 38, C.red, { seed: 1840, shadeR: '#c43a5a' }); D.rect(ctx, -30, -70, 26, 26, C.red, { seed: 1841 }); D.rect(ctx, 14, -64, 12, 18, '#444', { seed: 1842, lw: 2 }); }
        else { D.rect(ctx, -30, -38, 60, 30, [C.blue, C.yellow][c - 1], { seed: 1843 + c }); if (c === 1 && this.cargo) U.numText(ctx, this.cargo, 0, -23, 40, 16); }
        D.ellipse(ctx, -18, -6, 8, 8, '#333', { seed: 1846, lw: 2 }); D.ellipse(ctx, 18, -6, 8, 8, '#333', { seed: 1847, lw: 2 }); ctx.restore(); } }
    this.smoke.forEach(function (s) { ctx.globalAlpha = s.a; D.ellipse(ctx, s.x, s.y, s.r, s.r * 0.8, '#fff', { seed: 1850, ink: 'rgba(46,42,58,.3)' }); }); ctx.globalAlpha = 1;
    this.parts.draw(ctx);
    if (this.tr && this.tr.k < 0.4 && this.qn <= 2) { U.hint(ctx, 'Tipp den richtigen Bahnhof an!', w * 0.4, h * 0.2, this.t, 16); U.hand(ctx, this.st(0).x - 20, this.st(0).y - 20, this.t); }
  };
  P.thumb = function () { this.question({ answer: 36 }, [27, 36, 42]); this.tr.k = 0.62; this.sw = 1; };
  G.register({ id: 'zug', song: 'sonnenschein', name: 'Zug-Weichen', desc: 'Tipp den richtigen Bahnhof an', input: 'choice', nChoices: 3, make: function (w, h, env) { return new Train(w, h, env); } });
})(this);
