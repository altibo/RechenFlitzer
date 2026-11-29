/* RechenFlitzer – gemeinsame Bausteine für alle Welten.
 * Eine Welt: G.register({ id, name, desc, input:'hand'|'choice', nChoices, make(w,h,env) }).
 * env: answer(value, fast) [nur choice], ready() (nächste Aufgabe), popup(text, cls), bonus(points), sfx(name)
 * Spiel-Objekt: resize, update(dt), draw(ctx), question(q, choices), correct(fast), wrong(), finish(cb),
 *               placement(), pointer(type,x,y), key(key,down), test() (Hilfe für automatische Tests), thumb() */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C;
  var U = {
    lerp: function (a, b, t) { return a + (b - a) * t; },
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    rnd: function (a, b) { return a + Math.random() * (b - a); },
    CONF: [C.yellow, C.pink, C.blue, C.green, C.purple, C.orange],
    fmt: function (n) { return root.Questions ? root.Questions.fmt(n) : String(n); }
  };
  function Particles() { this.p = []; }
  Particles.prototype.burst = function (x, y, n, cols, speed) {
    for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, v = U.rnd(60, speed || 260);
      this.p.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: U.rnd(0.7, 1.3), age: 0, col: cols[i % cols.length], r: U.rnd(4, 9), star: Math.random() < 0.4, rot: Math.random() * 6, g: 520 }); }
  };
  Particles.prototype.update = function (dt) {
    this.p = this.p.filter(function (q) { q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g == null ? 520 : q.g) * dt; q.rot += dt * 4; return q.age < q.life; });
  };
  Particles.prototype.draw = function (ctx, ox, oy) {
    this.p.forEach(function (q) {
      ctx.globalAlpha = U.clamp(1 - q.age / q.life, 0, 1) * 0.95;
      if (q.star) D.star(ctx, q.x - (ox || 0), q.y - (oy || 0), q.r * 1.3, q.col, 3);
      else { ctx.save(); ctx.translate(q.x - (ox || 0), q.y - (oy || 0)); ctx.rotate(q.rot); ctx.fillStyle = q.col; ctx.fillRect(-q.r / 2, -q.r / 4, q.r, q.r / 2); ctx.restore(); }
    });
    ctx.globalAlpha = 1;
  };
  U.Particles = Particles;
  // Hinweis-Sprechblase (sanft wippend, kein Blinken)
  U.hint = function (ctx, text, x, y, t, size) {
    size = size || 20; ctx.font = '600 ' + size + 'px Fredoka, sans-serif';
    var w = ctx.measureText(text).width + 28, h = size + 18, yy = y + Math.sin((t || 0) * 2.5) * 3;
    D.rect(ctx, x - w / 2, yy - h / 2, w, h, '#fff', { seed: 900, lw: 2.5 });
    ctx.fillStyle = D.INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, yy + 1); ctx.textBaseline = 'alphabetic';
  };
  // Zahlenschild (für Antworten in den Fingerspielen)
  U.numText = function (ctx, n, x, y, maxW, size) {
    var s = U.fmt(n), f = size; ctx.font = '600 ' + f + 'px Fredoka, sans-serif';
    while (ctx.measureText(s).width > maxW && f > 10) { f -= 2; ctx.font = '600 ' + f + 'px Fredoka, sans-serif'; }
    ctx.fillStyle = D.INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); ctx.textBaseline = 'alphabetic';
  };
  U.hand = function (ctx, x, y, t) { // Zeige-Hand als Bedienhinweis
    ctx.save(); ctx.translate(x, y + Math.sin(t * 3) * 6); ctx.rotate(-0.3);
    D.shape(ctx, [[-8, 0], [-8, -26], [-2, -30], [4, -26], [4, -12], [14, -10], [18, 4], [10, 18], [-6, 18], [-12, 8]], '#ffe0c2', { seed: 901, lw: 2.5 });
    ctx.restore();
  };
  // Zahlenschild (Holz/Karton) – für viele Welten
  U.sign = function (ctx, val, x, y, w, h, fill, seed, size) {
    D.rect(ctx, x - w / 2, y - h / 2, w, h, fill || '#fff', { seed: seed || 700, lw: 2.5 });
    U.numText(ctx, val, x, y + 1, w - 10, size || Math.round(h * 0.62));
  };
  U.dist = function (ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); };
  U.shuffle = function (a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  // Standard-Methoden für Welten (überschreibbar)
  U.base = function (P, finT) {
    if (!P.resize) P.resize = function (w, h) { this.w = w; this.h = h; };
    if (!P.placement) P.placement = function () { return 0; };
    if (!P.key) P.key = function () {};
    if (!P.pointer) P.pointer = function () {};
    if (!P.finish) P.finish = function (cb) { this.finishing = true; this.finCb = cb; this.finT = 0; if (this.onFinish) this.onFinish(); };
    P.tickFinish = function (dt) { if (this.finishing) { this.finT += dt; if (this.finT > (finT || 1.6) && this.finCb) { var cb = this.finCb; this.finCb = null; cb(); } } };
    P.later = function (ms, fn) { var self = this; setTimeout(function () { fn.call(self); }, ms); };
    P.ready = function (ms) { var e = this.env; setTimeout(function () { e.ready && e.ready(); }, ms || 0); };
  };
  var LIST = [];
  root.Games = {
    U: U, list: LIST,
    register: function (def) { LIST.push(def); },
    get: function (id) { return LIST.filter(function (g) { return g.id === id; })[0]; }
  };
})(this);
