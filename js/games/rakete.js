/* Welt 18: Raketenstart – richtige Antwort = Treibstoff; Finger gedrückt halten zündet die Triebwerke. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  var ZONES = [[0, 'Wiese'], [800, 'Wolken'], [2500, 'Himmel'], [5000, 'Weltraum'], [9000, 'Mond'], [14000, 'Planeten']];
  function Rocket(w, h, env) { this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles(); this.alt = 0; this.vy = 0; this.fuel = 0; this.hold = false; this.idle = 0; this.sputter = 0; this.zone = 0; this.need = false;
    this.stars = []; for (var i = 0; i < 60; i++) this.stars.push([Math.random(), Math.random(), rnd(0.5, 2)]); }
  var P = Rocket.prototype; U.base(P);
  P.ry = function () { return this.h * 0.62; };
  P.question = function () { };
  P.correct = function (fast) { this.fuel = fast ? 1.25 : 1; this.need = true; this.idle = 0; root.Sfx && root.Sfx.play('tap'); };
  P.wrong = function () { this.sputter = 1.5; root.Sfx && root.Sfx.play('plop'); this.ready(1700); };
  P.pointer = function (type) { if (type === 'down') this.hold = true; if (type === 'up') this.hold = false; };
  P.key = function (k, down) { if (k === ' ' || k === 'ArrowUp') this.hold = down; };
  P.test = function () { if (!this.need || this.hold) return null; return { action: 'hold', x: this.w / 2, y: this.h * 0.75, ms: 2600 }; };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.tickFinish(dt); this.sputter = Math.max(0, this.sputter - dt);
    var burn = this.fuel > 0 && (this.hold || this.idle > 6);
    if (this.need && !this.hold) this.idle += dt;
    if (burn) { this.fuel -= dt / 2.2; this.vy = Math.min(this.vy + 900 * dt, 700); if (Math.random() < 0.6) this.parts.burst(this.w / 2 + rnd(-8, 8), this.ry() + 60, 1, [C.orange, C.yellow, C.red], 120);
      if (this.fuel <= 0) { this.fuel = 0; this.need = false; this.idle = 0; this.ready(500); } }
    else this.vy = Math.max(0, this.vy - 500 * dt);
    this.alt += this.vy * dt;
    var z = 0; for (var i = 0; i < ZONES.length; i++) if (this.alt >= ZONES[i][0]) z = i;
    if (z > this.zone) { this.zone = z; this.env.bonus && this.env.bonus(3, ZONES[z][1] + ' erreicht! +3'); root.Sfx && root.Sfx.play('streak'); }
  };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, a = this.alt, self = this, sp = clamp(a / 6000, 0, 1);
    var top = 'rgb(' + Math.round(lerp(190, 12, sp)) + ',' + Math.round(lerp(225, 16, sp)) + ',' + Math.round(lerp(255, 50, sp)) + ')';
    var g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, sp > 0.6 ? '#1b1f44' : '#eef7ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (sp > 0.3) this.stars.forEach(function (s) { ctx.globalAlpha = (sp - 0.3) * 1.4; ctx.fillStyle = '#fff'; var y = ((s[1] * h + a * 0.05 * s[2]) % h); ctx.fillRect(s[0] * w, y, s[2], s[2]); }); ctx.globalAlpha = 1;
    for (var c = 0; c < 6; c++) { var cy = ((c * 260 + a * 0.6) % (h + 300)) - 150; if (a > 600 && a < 4500) D.cloud(ctx, ((c * 173) % w), cy, 0.8, c); }
    if (a > 8000) { var my = h * 0.2 + (a - 8000) * 0.04 - 200; D.ellipse(ctx, w * 0.25, my, 50, 50, '#eee', { seed: 1901, shadeBottom: C.grey }); }
    if (a > 13000) { var py = (a - 13000) * 0.05 - 120; D.ellipse(ctx, w * 0.78, py, 40, 40, C.orange, { seed: 1902 }); ctx.strokeStyle = C.yellowD; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(w * 0.78, py, 64, 14, -0.3, 0, 7); ctx.stroke(); }
    // Startrampe/Boden
    var gy = this.ry() + 80 + a; if (gy < h + 40) { D.rect(ctx, -10, gy, w + 20, h, '#a5dd8f', { seed: 1910, lw: 3 }); D.rect(ctx, w / 2 - 70, gy - 14, 140, 16, '#888', { seed: 1911 }); }
    // Rakete
    var x = w / 2, y = this.ry() + Math.sin(this.t * 30) * (this.vy > 10 ? 1.5 : 0) + Math.sin(this.sputter * 20) * 3;
    ctx.save(); ctx.translate(x, y);
    D.shape(ctx, [[-22, 30], [-42, 62], [-20, 56]], C.red, { seed: 1920 }); D.shape(ctx, [[22, 30], [42, 62], [20, 56]], C.red, { seed: 1921 });
    D.shape(ctx, [[0, -70], [22, -30], [24, 56], [-24, 56], [-22, -30]], '#f2f4fa', { seed: 1922, shadeR: '#cfd6e6' });
    D.ellipse(ctx, 0, -10, 13, 13, C.blue, { seed: 1923 }); D.pencil(ctx, 0, 2, 0.22, { t: this.t, happy: true });
    D.shape(ctx, [[0, -70], [12, -50], [-12, -50]], C.red, { seed: 1924, lw: 2 });
    if (this.vy > 10 || (this.hold && this.fuel > 0)) { var fl = 30 + Math.sin(this.t * 40) * 8 + this.vy * 0.04; D.shape(ctx, [[-14, 58], [0, 58 + fl], [14, 58]], C.orange, { seed: 1925, lw: 2 }); D.shape(ctx, [[-7, 58], [0, 58 + fl * 0.6], [7, 58]], C.yellow, { seed: 1926, lw: 1.5 }); }
    if (this.sputter > 0) { ctx.globalAlpha = this.sputter / 1.5; D.cloud(ctx, 0, 80, 0.5, 3); ctx.globalAlpha = 1; }
    ctx.restore();
    // Treibstoff + Höhe
    D.rect(ctx, 14, h * 0.3, 22, h * 0.4, '#fff', { seed: 1930, lw: 2.5 }); var fh = (h * 0.4 - 6) * clamp(this.fuel / 1.25, 0, 1); ctx.fillStyle = C.orange; ctx.fillRect(17, h * 0.7 - 3 - fh, 16, fh);
    ctx.fillStyle = sp > 0.5 ? '#fff' : D.INK; ctx.font = '600 15px Fredoka, sans-serif'; ctx.textAlign = 'right'; ctx.fillText(Math.round(a / 10) + ' m · ' + ZONES[this.zone][1], w - 12, h - 14);
    this.parts.draw(ctx);
    if (this.need && !this.hold) { U.hint(ctx, 'Finger gedrückt halten – Start!', w / 2, h * 0.86, this.t, 17); U.hand(ctx, w / 2 + 60, h * 0.88, this.t); }
    if (this.sputter > 0) U.hint(ctx, 'Pff… kein Treibstoff.', w / 2, h * 0.3, this.t, 16);
  };
  P.thumb = function () { this.alt = 1500; this.vy = 400; this.fuel = 0.6; this.hold = true; };
  G.register({ id: 'rakete', song: 'weltraum', name: 'Raketenstart', desc: 'Schreiben, dann gedrückt halten & abheben', input: 'hand', make: function (w, h, env) { return new Rocket(w, h, env); } });
})(this);
