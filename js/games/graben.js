/* Welt 6: Schatz-Graben – richtige Antwort = Bohr-Energie; mit dem Finger durch die Erde reiben, Edelsteine freilegen, am Ende die Schatzkiste. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  var GEMC = [C.pink, C.blue, C.purple, C.green, C.orange];
  function Dig(w, h, env) {
    this.env = env || {}; this.t = 0; this.parts = new U.Particles(); this.energy = 0; this.drill = null; this.idle = 0; this.carves = 0;
    this.finishing = false; this.cb = null; this.found = 0; this.klonk = 0; this.chestOpen = 0; this.w = w; this.h = h; this.build();
  }
  var P = Dig.prototype;
  P.gy = function () { return Math.round(this.h * 0.24); };
  P.build = function () {
    var w = this.w, h = this.h, gy = this.gy(), c = document.createElement('canvas'); c.width = w; c.height = h - gy; var g = c.getContext('2d');
    var cols = ['#c98b55', '#b5773f', '#a0642f', '#8a5426'];
    for (var i = 0; i < 4; i++) { g.fillStyle = cols[i]; g.fillRect(0, i * c.height / 4, w, c.height / 4 + 1); }
    g.fillStyle = 'rgba(60,30,10,.25)'; for (var k = 0; k < w * c.height / 900; k++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * c.height, rnd(1.5, 4), 0, 7); g.fill(); }
    g.fillStyle = '#d9d3c7'; g.strokeStyle = '#2e2a3a'; g.lineWidth = 2; for (var s = 0; s < 10; s++) { g.beginPath(); g.ellipse(Math.random() * w, rnd(20, c.height - 10), rnd(8, 16), rnd(6, 10), rnd(0, 3), 0, 7); g.fill(); g.stroke(); }
    var old = this.mask; this.mask = c; this.mg = g;
    if (old) { g.globalCompositeOperation = 'destination-in'; g.drawImage(old, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }
    if (!this.gems) { this.gems = []; for (var j = 0; j < 9; j++) this.gems.push({ u: rnd(0.08, 0.92), v: rnd(0.14, 0.8), col: GEMC[j % 5], got: false, fly: 0 }); }
    this.chest = { u: 0.5, v: 0.9 };
  };
  P.resize = function (w, h) { this.w = w; this.h = h; this.build(); };
  P.pos = function (o) { var gy = this.gy(); return { x: o.u * this.w, y: gy + o.v * (this.h - gy) }; };
  P.question = function () { };
  P.correct = function (fast) { this.energy = fast ? 1.3 : 1; this.idle = 0; this.spent = 0; root.Sfx && root.Sfx.play('boost'); };
  P.wrong = function () { this.klonk = 1.4; root.Sfx && root.Sfx.play('plop'); var self = this; setTimeout(function () { self.env.ready && self.env.ready(); }, 1700); };
  P.carveTo = function (x, y) {
    var gy = this.gy(), d = this.drill || { x: x, y: gy - 4 }, dist = Math.hypot(x - d.x, y - d.y), n = Math.max(1, Math.ceil(dist / 8)), R = clamp(this.w * 0.05, 20, 30);
    var g = this.mg; g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    for (var i = 1; i <= n; i++) { var px = lerp(d.x, x, i / n), py = lerp(d.y, y, i / n) - gy; g.beginPath(); g.arc(px, py, R, 0, 7); g.fill(); this.check(px, py + gy, R); }
    g.globalCompositeOperation = 'source-over';
    this.drill = { x: x, y: y, a: Math.atan2(y - d.y, x - d.x) }; this.carves += dist;
    if (dist > 2 && Math.random() < 0.5) this.parts.burst(x, y, 1, ['#a0642f', '#c98b55'], 90);
    return dist;
  };
  P.check = function (x, y, R) {
    var self = this;
    this.gems.forEach(function (gm) { if (gm.got) return; var p = self.pos(gm); if (Math.hypot(p.x - x, p.y - y) < R + 6) { gm.got = true; gm.fly = 1; self.found++; self.parts.burst(p.x, p.y, 14, [gm.col, '#fff', C.yellow], 220); root.Sfx && root.Sfx.play('star'); self.env.bonus && self.env.bonus(3, 'Edelstein! +3'); } });
  };
  P.pointer = function (type, x, y) {
    var gy = this.gy();
    if (type === 'down') { this.rub = true; if (this.energy > 0 && (!this.drill || Math.hypot(x - this.drill.x, y - this.drill.y) > 60)) this.drill = null; }
    if (type === 'up') { this.rub = false; return; }
    if (!this.rub || this.energy <= 0 || y < gy - 10) return;
    y = clamp(y, gy + 4, this.h - 8); x = clamp(x, 8, this.w - 8);
    if (this.drill && Math.hypot(x - this.drill.x, y - this.drill.y) > 160) { this.drill = { x: x, y: y, a: 1.57 }; }
    this.spend(this.carveTo(x, y)); this.idle = 0;
  };
  P.spend = function (d) {
    if (this.energy <= 0) return; this.energy -= d / (this.h * 1.5);
    if (this.energy <= 0) { this.energy = 0; this.rub = false; var self = this; setTimeout(function () { self.env.ready && self.env.ready(); }, 250); }
  };
  P.target = function () { var self = this, d = this.drill || { x: this.w / 2, y: this.gy() }, best = null, bd = 1e9;
    this.gems.forEach(function (g) { if (g.got) return; var p = self.pos(g), dd = Math.hypot(p.x - d.x, p.y - d.y); if (dd < bd) { bd = dd; best = p; } });
    if (best && bd > 24) return best;
    if (!this.wander || Math.hypot(this.wander.x - d.x, this.wander.y - d.y) < 30) { var gy = this.gy(); this.wander = { x: rnd(0.1, 0.9) * this.w, y: gy + rnd(0.1, 0.75) * (this.h - gy) }; }
    return best || this.wander; };
  P.key = function (k, down) { if (down && k === ' ' && this.energy > 0) this.idle = 99; };
  P.test = function () { if (this.energy <= 0) return null; var d = this.drill || { x: this.w / 2, y: this.gy() + 6 }, tg = this.target(), pts = [];
    for (var i = 0; i <= 12; i++) pts.push([lerp(d.x, tg.x, i / 12), lerp(Math.max(d.y, this.gy() + 6), tg.y, i / 12)]);
    return { action: 'rub', pts: pts }; };
  P.finish = function (cb) { this.finishing = true; this.cb = cb; this.finT = 0; this.energy = 0; };
  P.placement = function () { return 0; };
  P.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.klonk = Math.max(0, this.klonk - dt);
    this.gems.forEach(function (g) { if (g.fly > 0) g.fly = Math.max(0, g.fly - dt * 1.4); });
    if (this.energy > 0 && !this.rub) { this.idle += dt;
      if (this.idle > 7) { var d = this.drill || { x: this.w / 2, y: this.gy() + 6 }, tg = this.target(), dx = tg.x - d.x, dy = tg.y - d.y, L = Math.hypot(dx, dy) || 1, st = Math.min(L, 260 * dt);
        this.spend(this.carveTo(d.x + dx / L * st, Math.max(this.gy() + 4, d.y + dy / L * st))); } }
    if (this.finishing) { this.finT += dt; var c = this.pos(this.chest);
      if (this.finT < 1.6) { var d2 = this.drill || { x: this.w / 2, y: this.gy() + 6 }; this.carveTo(lerp(d2.x, c.x, 0.12), lerp(d2.y, c.y - 10, 0.12)); }
      else if (!this.chestOpen) { this.chestOpen = 0.01; this.parts.burst(c.x, c.y - 30, 40, [C.yellow, C.yellowD, '#fff', C.pink], 380); root.Sfx && root.Sfx.play('finish'); }
      if (this.chestOpen) this.chestOpen = Math.min(1, this.chestOpen + dt * 2);
      if (this.finT > 3 && this.cb) { var cb = this.cb; this.cb = null; cb(); } }
  };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, gy = this.gy(), self = this;
    var g = ctx.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, '#cfe6ff'); g.addColorStop(1, '#eef6ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, gy);
    D.sun(ctx, w - 50, 40, 16, this.t); D.cloud(ctx, w * 0.3, 36, 0.5, 6);
    // Tunnel-Hintergrund (freigelegt)
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(0, gy, w, h - gy);
    // Edelsteine + Kiste (unter der Erde)
    this.gems.forEach(function (gm) { var p = self.pos(gm); if (gm.got && gm.fly <= 0) return; var yy = p.y - (gm.got ? (1 - gm.fly) * 60 : 0); ctx.globalAlpha = gm.got ? gm.fly : 1;
      D.shape(ctx, [[p.x, yy - 16], [p.x + 13, yy - 4], [p.x, yy + 15], [p.x - 13, yy - 4]], gm.col, { seed: 300, lw: 2.5 }); D.line(ctx, [[p.x - 13, yy - 4], [p.x + 13, yy - 4]], { lw: 1.5, seed: 301 }); ctx.globalAlpha = 1; });
    var c = this.pos(this.chest), cw = 74, chh = 44;
    D.rect(ctx, c.x - cw / 2, c.y - chh, cw, chh, '#c27b3a', { seed: 310, shadeR: '#9c5e28' });
    ctx.save(); ctx.translate(c.x - cw / 2, c.y - chh); ctx.rotate(-this.chestOpen * 1.1); D.rect(ctx, 0, -18, cw, 18, '#d48a44', { seed: 311 }); ctx.restore();
    D.rect(ctx, c.x - 7, c.y - chh - 2, 14, 14, C.yellow, { seed: 312, lw: 2 });
    if (this.chestOpen) for (var m = 0; m < 5; m++) D.ellipse(ctx, c.x - 22 + m * 11, c.y - chh - 4 - (m % 2) * 6, 7, 7, C.yellow, { seed: 313 + m, lw: 2 });
    // Erde darüber
    ctx.drawImage(this.mask, 0, gy);
    D.rect(ctx, -10, gy - 8, w + 20, 14, C.green, { seed: 320, lw: 3, shadeR: C.greenD, shadeW: 0.02 });
    // Bohrer-Bleistift
    var d = this.drill || { x: w / 2, y: gy, a: 1.57 };
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate((d.a || 1.57) + 1.57 + Math.sin(this.t * 30) * (this.rub && this.energy > 0 ? 0.05 : 0)); D.pencil(ctx, 0, -10, 0.6, { t: this.t, happy: this.energy > 0 }); ctx.restore();
    if (this.klonk > 0) { U.hint(ctx, 'Klonk! Stein im Weg.', w / 2, gy + 50, this.t, 18); }
    // Energie-Leiste
    var bw = Math.min(220, w * 0.5), bx = w / 2 - bw / 2, by = h - 28;
    D.rect(ctx, bx, by, bw, 18, '#fff', { seed: 330, lw: 2.5 });
    if (this.energy > 0) { ctx.fillStyle = C.yellow; ctx.fillRect(bx + 3, by + 3, (bw - 6) * clamp(this.energy / 1.3, 0, 1), 12); }
    ctx.fillStyle = D.INK; ctx.font = '600 13px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('Bohr-Energie', w / 2, by - 5);
    for (var i = 0; i < this.found; i++) { var gx = 16 + i * 20, gyy = h - 58; D.shape(ctx, [[gx, gyy], [gx + 8, gyy + 8], [gx, gyy + 18], [gx - 8, gyy + 8]], GEMC[i % 5], { seed: 340 + i, lw: 2 }); }
    this.parts.draw(ctx);
    if (this.energy > 0 && !this.rub && this.carves < 900) { U.hint(ctx, 'Reib mit dem Finger durch die Erde!', w / 2, gy + 60, this.t, 16); var tg = this.target(); U.hand(ctx, lerp(w / 2, tg.x, 0.5 + Math.sin(this.t * 2) * 0.3), lerp(gy + 30, tg.y, 0.5 + Math.sin(this.t * 2) * 0.3), this.t); }
  };
  P.thumb = function () { this.correct(); for (var i = 0; i < 12; i++) this.carveTo(this.w * (0.5 - i * 0.02), this.gy() + 10 + i * 9); };
  G.register({ id: 'graben', song: 'werkstatt', name: 'Schatz-Graben', desc: 'Schreiben, dann graben & Edelsteine finden', input: 'hand', make: function (w, h, env) { return new Dig(w, h, env); } });
})(this);
