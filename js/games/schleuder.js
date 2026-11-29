/* Welt 3: Lineal-Schleuder – Antwort schreiben, dann Radiergummi durch Ziehen & Loslassen zielen. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  var MAXPULL = 170;
  function Flick(w, h, env) {
    this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.hits = 0;
    this.ball = null; this.scripted = null; this.ruler = 0; this.loaded = false; this.drag = null; this.tries = 0; this.idle = 0;
    this.spawn(true); this.finishing = false; this.done = null;
  }
  var P = Flick.prototype;
  P.resize = function (w, h) { this.w = w; this.h = h; };
  P.k = function () { return clamp(this.h / 460, 0.9, 1.6); };
  P.ground = function () { return this.h * 0.8; };
  P.grav = function () { return 1.5 * this.h; };
  P.vmax = function () { return Math.sqrt(this.grav() * this.w * 0.95); };
  P.origin = function () { var cx = Math.max(100, this.w * 0.22); return { x: cx + 52, y: this.ground() - 64 }; };
  P.spawn = function (first) {
    var cols = [[C.green, C.greenD, {}], [C.purple, C.purpleD, { horns: true }], [C.orange, C.orangeD, { oneEye: true }], [C.blue, C.blueD, {}], [C.pink, C.pinkD, { horns: true }]];
    var c = cols[Math.floor(Math.random() * cols.length)];
    this.mon = { u: rnd(0.6, 0.86), books: Math.floor(rnd(0, 4)), col: c[0], colD: c[1], opt: c[2], enter: first ? 1 : 0, seed: Math.floor(rnd(1, 9)), mood: 0 };
  };
  P.monPos = function () { var m = this.mon, k = this.k(); return { x: this.w * m.u + (1 - m.enter) * this.w * 0.5, y: this.ground() - m.books * 22 * k, r: 30 * k }; };
  P.question = function () { this.loaded = false; };
  P.correct = function () { this.loaded = true; this.tries = 0; this.idle = 0; root.Sfx && root.Sfx.play('tap'); };
  P.wrong = function () { // schwacher Schuss, landet zu kurz
    var o = this.origin(), mp = this.monPos(), self = this;
    this.scripted = { x0: o.x, y0: o.y, x1: lerp(o.x, mp.x, rnd(0.4, 0.55)), y1: this.ground() - 8, t: 0, d: 0.7, peak: 70, hit: false };
    this.ruler = 1; root.Sfx && root.Sfx.play('flick');
    setTimeout(function () { self.env.ready && self.env.ready(); }, 1700);
  };
  P.aimFor = function () { // Zug-Vektor, der genau trifft (für Hilfe & Tests)
    var o = this.origin(), mp = this.monPos(), g = this.grav(), T = 0.95;
    var vx = (mp.x - o.x) / T, vy = (mp.y - mp.r * 0.8 - o.y - 0.5 * g * T * T) / T, K = this.vmax() / MAXPULL;
    return { x: -vx / K, y: -vy / K };
  };
  P.fire = function (pull) {
    var K = this.vmax() / MAXPULL, o = this.origin();
    this.ball = { x: o.x, y: o.y, vx: -pull.x * K, vy: -pull.y * K, rot: 0 };
    this.loaded = false; this.ruler = 1; root.Sfx && root.Sfx.play('flick');
  };
  P.clampPull = function (dx, dy) { var L = Math.hypot(dx, dy); if (L > MAXPULL) { dx *= MAXPULL / L; dy *= MAXPULL / L; } return { x: dx, y: dy }; };
  P.pointer = function (type, x, y) {
    if (type === 'down' && this.loaded && !this.ball) { this.drag = { x0: x, y0: y, x: x, y: y }; this.idle = 0; }
    else if (type === 'move' && this.drag) { this.drag.x = x; this.drag.y = y; }
    else if (type === 'up' && this.drag) {
      var pull = this.clampPull(this.drag.x - this.drag.x0, this.drag.y - this.drag.y0); this.drag = null;
      if (Math.hypot(pull.x, pull.y) > 18) this.fire(pull);
    }
  };
  P.key = function (k, down) { if (down && k === ' ' && this.loaded && !this.ball) this.fire(this.aimFor()); };
  P.test = function () { if (!this.loaded || this.ball || this.drag) return null; var a = this.aimFor(), o = this.origin(); return { action: 'drag', x0: o.x, y0: o.y - 40, x1: o.x + a.x, y1: o.y - 40 + a.y }; };
  P.finish = function (cb) { this.finishing = true; this.done = cb; this.finT = 0; };
  P.placement = function () { return 0; };
  P.hitMonster = function (x, y) {
    var m = this.mon, mp = this.monPos();
    this.parts.burst(mp.x, mp.y - 30, 26, [m.col, C.yellow, '#fff', m.colD], 300); this.hits++; root.Sfx && root.Sfx.play('pop');
    if (this.tries === 0) this.env.bonus && this.env.bonus(5, 'Volltreffer! +5');
    this.spawn(false); var self = this; setTimeout(function () { self.env.ready && self.env.ready(); }, 500);
  };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.ruler = Math.max(0, this.ruler - dt * 3);
    var m = this.mon; if (m.enter < 1) m.enter = Math.min(1, m.enter + dt * 1.6); if (m.mood > 0) m.mood -= dt;
    if (this.loaded && !this.drag) this.idle += dt;
    var b = this.ball, g = this.ground();
    if (b) {
      b.vy += this.grav() * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += dt * 9;
      var mp = this.monPos();
      if (Math.hypot(b.x - mp.x, b.y - (mp.y - mp.r * 0.8)) < mp.r * 1.45) { this.ball = null; this.hitMonster(); }
      else if (b.y > g - 6 || b.x > this.w + 40 || b.x < -40) {
        this.ball = null; this.parts.burst(clamp(b.x, 10, this.w - 10), g - 6, 6, [C.pink, '#fff'], 100); root.Sfx && root.Sfx.play('plop'); m.mood = 1.2;
        this.tries++;
        if (this.tries >= 3) { this.fire(this.aimFor()); this.env.popup && this.env.popup('Ich helfe dir!', 'soft'); }
        else { this.loaded = true; this.env.popup && this.env.popup(b.x < mp.x ? 'Etwas stärker ziehen!' : 'Etwas schwächer!', 'soft'); }
      }
    }
    var s = this.scripted;
    if (s) { s.t += dt / s.d; if (s.t >= 1) { this.parts.burst(s.x1, s.y1, 6, [C.pink, '#fff'], 100); m.mood = 1.4; root.Sfx && root.Sfx.play('plop'); this.scripted = null; } }
    if (this.finishing) { this.finT += dt; if (this.finT > 1.4 && !this.ball && !this.scripted && this.done) { var cb = this.done; this.done = null; cb(); } }
  };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, g = this.ground(), k = this.k(), o = this.origin();
    D.paper(ctx, w, h);
    D.sun(ctx, w - 60, 55, 20, this.t); D.cloud(ctx, w * 0.35, 60, 0.65, 3);
    D.rect(ctx, -10, g, w + 20, h - g + 10, '#f3d7ad', { seed: 400, lw: 3, shadeR: '#e8c38f', shadeW: 0.05 });
    for (var q = 0; q < 6; q++) D.line(ctx, [[q * w / 6 + 20, g + 14], [q * w / 6 + 90, g + 18]], { lw: 1.5, seed: 410 + q, ink: 'rgba(160,110,60,.5)' });
    var cx = o.x - 52, pull = this.drag ? this.clampPull(this.drag.x - this.drag.x0, this.drag.y - this.drag.y0) : { x: 0, y: 0 };
    var bend = this.drag ? clamp(pull.y / MAXPULL, -1, 1) * 0.5 : 0;
    D.rect(ctx, cx - 18, g - 30, 36, 30, C.pink, { seed: 420, shadeR: C.pinkD });
    ctx.save(); ctx.translate(cx, g - 30); ctx.rotate(-0.28 + bend + this.ruler * 0.5 * Math.sin(this.ruler * 9));
    D.rect(ctx, -70, -8, 140, 14, '#ffe58a', { seed: 421, lw: 2.5 });
    for (var m = -62; m < 66; m += 9) D.line(ctx, [[m, -8], [m, (m + 62) % 45 < 9 ? -1 : -4]], { lw: 1.4, seed: m + 500 });
    if (this.loaded) D.rect(ctx, 44, -24, 24, 16, C.pink, { seed: 422, lw: 2.5, shadeR: C.pinkD });
    ctx.restore();
    D.pencil(ctx, cx - 62, g, Math.min(1.1, h / 480), { t: this.t, happy: this.ruler > 0.3 || !!this.drag });
    var mo = this.mon, mp = this.monPos();
    for (var b = 0; b < mo.books; b++) D.rect(ctx, mp.x - 44 * k + (b % 2) * 6, g - (b + 1) * 22 * k, 88 * k, 22 * k, [C.blue, C.orange, C.purple, C.green][b % 4], { seed: 430 + b, lw: 2.5 });
    D.blob(ctx, mp.x, mp.y, mp.r, mo.col, mo.colD, this.t, { seed: mo.seed, horns: mo.opt.horns, oneEye: mo.opt.oneEye, tongue: mo.mood > 0, blink: Math.sin(this.t * 2 + mo.seed) > 0.97 });
    // Flugbahn-Vorschau (punktiert). Nach 2 Fehlschüssen oder langem Warten: ganze Bahn als Hilfe
    if (this.loaded && (this.drag || this.idle > 8)) {
      var pv = this.drag ? pull : this.aimFor(), K = this.vmax() / MAXPULL, vx = -pv.x * K, vy = -pv.y * K, gr = this.grav();
      var full = this.tries >= 2 || !this.drag, tmax = full ? 2 : 0.42;
      ctx.fillStyle = full && !this.drag ? 'rgba(46,42,58,.35)' : 'rgba(46,42,58,.7)';
      for (var tt = 0.05; tt < tmax; tt += 0.05) { var px = o.x + vx * tt, py = o.y + vy * tt + 0.5 * gr * tt * tt; if (py > g) break; ctx.beginPath(); ctx.arc(px, py, 3.2, 0, 7); ctx.fill(); }
    }
    if (this.ball) { ctx.save(); ctx.translate(this.ball.x, this.ball.y); ctx.rotate(this.ball.rot); D.rect(ctx, -12, -8, 24, 16, C.pink, { seed: 423, lw: 2.5, shadeR: C.pinkD }); ctx.restore(); }
    var s = this.scripted;
    if (s) { var t2 = Math.min(1, s.t), x = lerp(s.x0, s.x1, t2), y = lerp(s.y0, s.y1, t2) - Math.sin(t2 * Math.PI) * s.peak;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t2 * 8); D.rect(ctx, -12, -8, 24, 16, C.pink, { seed: 423, lw: 2.5, shadeR: C.pinkD }); ctx.restore(); }
    for (var i = 0; i < Math.min(this.hits, 15); i++) D.star(ctx, 24 + (i % 10) * 26, g + 34 + Math.floor(i / 10) * 26, 11, C.yellow, i + 1);
    if (this.loaded && !this.drag && !this.ball) { U.hint(ctx, 'Zieh nach hinten & lass los!', w / 2, h * 0.32, this.t, 18); U.hand(ctx, o.x - 30 + Math.sin(this.t * 2) * 20, o.y + 10, this.t); }
    this.parts.draw(ctx);
  };
  P.thumb = function () { this.correct(); this.drag = { x0: 200, y0: 200, x: 120, y: 260 }; };
  G.register({ id: 'schleuder', song: 'werkstatt', name: 'Lineal-Schleuder', desc: 'Schreiben, dann zielen & schnipsen', input: 'hand', make: function (w, h, env) { return new Flick(w, h, env); } });
})(this);
