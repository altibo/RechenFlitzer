/* Welt 1: Dach-Sprint – Antwort schreiben, dann im richtigen Moment tippen (Super-Sprung holt den Stern). */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd, Particles = U.Particles;
  function Rooftop(w, h, env) {
    this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new Particles();
    this.roofs = []; var x = -200;
    for (var i = 0; i < 22; i++) { var rw = i === 0 ? 700 : rnd(300, 420); this.roofs.push(this.mkRoof(x, rw, i)); x += rw + (i === 0 ? 110 : rnd(90, 140)); }
    this.hero = { x: 120, y: 0, state: 'run', vx: 150, roof: 0, jt: 0, st: 0 };
    this.go = false; this.cam = 0; this.bridges = []; this.finishing = false; this.done = null; this.stars = [];
    for (var j = 0; j < this.roofs.length - 1; j++) { var a = this.roofs[j], b = this.roofs[j + 1]; this.stars.push({ x: (a.x + a.w + b.x) / 2, y: Math.min(a.top, b.top) - 95, got: false, idx: j }); }
    this.sky = []; for (var k = 0; k < 14; k++) this.sky.push({ x: k * 160 + rnd(-30, 30), hh: rnd(60, 160), ww: rnd(60, 110) });
  }
  Rooftop.prototype.mkRoof = function (x, w, i) {
    var cols = [[C.blue, C.blueD], [C.purple, C.purpleD], [C.orange, C.orangeD], [C.teal, '#3fb0a5'], [C.pink, C.pinkD]];
    var c = cols[i % cols.length];
    return { x: x, w: w, top: rnd(-30, 30), col: c[0], colD: c[1], seed: i * 7 + 3, tower: Math.random() < 0.5, ant: Math.random() < 0.5 };
  };
  Rooftop.prototype.resize = function (w, h) { this.w = w; this.h = h; };
  Rooftop.prototype.baseY = function () { return this.h * 0.66; };
  Rooftop.prototype.roofAt = function (x) { for (var i = 0; i < this.roofs.length; i++) { var r = this.roofs[i]; if (x >= r.x - 4 && x <= r.x + r.w + 4) return i; } return -1; };
  Rooftop.prototype.question = function () { this.go = false; };
  Rooftop.prototype.correct = function (fast) { this.go = fast ? 'fast' : true; this.tapped = false; this.waitT = 0; this.needReady = true; };
  Rooftop.prototype.edge = function () { var r = this.roofs[this.hero.roof]; return r.x + r.w - 26; };
  Rooftop.prototype.pointer = function (type) {
    if (type !== 'down') return; var h = this.hero;
    if ((this.go === true || this.go === 'fast') && (h.state === 'run' || h.state === 'wait')) {
      if (this.edge() - h.x < 170) this.jump(true); else this.tapped = true;
    }
  };
  Rooftop.prototype.key = function (k, down) { if (down && (k === ' ' || k === 'ArrowUp')) this.pointer('down'); };
  Rooftop.prototype.test = function () { var h = this.hero; if ((this.go === true || this.go === 'fast') && (h.state === 'run' || h.state === 'wait') && this.edge() - h.x < 150) return { action: 'tap', x: this.w / 2, y: this.h / 2 }; return null; };
  Rooftop.prototype.jump = function (sup) {
    var h = this.hero, r = this.roofs[h.roof], nx = this.roofs[h.roof + 1], by = this.baseY();
    h.state = 'jump'; h.jt = 0; h.jx0 = h.x; h.jy0 = r.top; h.jx1 = nx.x + 50; h.jy1 = nx.top; h.jd = sup ? 0.75 : 0.6; h.jh = sup ? 175 : 95; h.sup = sup; root.Sfx && root.Sfx.play('jump');
    var st = this.stars[h.roof];
    if (sup && st && !st.got) { st.got = true; this.parts.burst(st.x, by + st.y, 16, U.CONF); root.Sfx && root.Sfx.play('star'); this.env.bonus && this.env.bonus(5, 'Super-Sprung! +5'); }
  };
  Rooftop.prototype.wrong = function () {
    var h = this.hero; h.state = 'stumble'; h.st = 0.9; this.needReady = true;
    var r = this.roofs[h.roof], n = this.roofs[h.roof + 1];
    if (n) this.bridges.push({ x0: r.x + r.w - 14, x1: n.x + 14, y0: r.top, y1: n.top, t: 0, roof: h.roof });
    this.go = 'bridge';
  };
  Rooftop.prototype.finish = function (cb) { this.finishing = true; this.done = cb; this.finT = 0; };
  Rooftop.prototype.placement = function () { return 0; };
  Rooftop.prototype.update = function (dt) {
    this.t += dt; this.parts.update(dt);
    var h = this.hero, r = this.roofs[h.roof], by = this.baseY();
    this.bridges.forEach(function (b) { b.t = Math.min(1, b.t + dt * 2.2); });
    if (h.state === 'stumble') { h.st -= dt; if (h.st <= 0) h.state = 'run'; }
    else if (h.state === 'run' || h.state === 'wait') {
      var edge = r.x + r.w - 26, sp = this.go === 'fast' ? 520 : this.go === true ? 400 : this.go === 'bridge' ? 150 : 170;
      if (this.finishing && !this.go) { sp = 200; }
      h.x += sp * dt; h.state = 'run';
      var bridge = this.bridges.filter(function (b) { return b.roof === h.roof; })[0];
      if (h.x >= edge) {
        if (this.go === 'bridge' && bridge && bridge.t >= 1) {
          // walk over the ruler bridge
          if (h.x > r.x + r.w + 4) { var nr = this.roofs[h.roof + 1]; if (h.x >= nr.x) { h.roof++; this.go = false; if (this.needReady) { this.needReady = false; this.env.ready && this.env.ready(); } } }
        } else if (this.go && this.go !== 'bridge') {
          h.x = edge; h.state = 'wait'; this.waitT += dt;
          if (this.tapped || this.waitT > 1.3) this.jump(false);
        } else if (this.finishing) {
          h.x = edge; h.state = 'wait';
        } else { h.x = edge; h.state = 'wait'; }
      }
    } else if (h.state === 'jump') {
      h.jt += dt / h.jd; var tt = Math.min(1, h.jt);
      h.x = lerp(h.jx0, h.jx1, tt);
      if (tt >= 1) { h.state = 'run'; h.roof++; this.go = false; this.parts.burst(h.x, by + h.jy1, 6, [C.greyD, '#fff'], 90); root.Sfx && root.Sfx.play('land');
        if (this.needReady) { this.needReady = false; this.env.ready && this.env.ready(); } }
    }
    if (this.finishing) { this.finT += dt; if (this.finT > 1.6 && this.done) { var cb = this.done; this.done = null; cb(); } }
    // camera
    var target = h.x - this.w * 0.32; this.cam = lerp(this.cam, target, clamp(dt * 5, 0, 1));
  };
  Rooftop.prototype.heroY = function () {
    var h = this.hero, r = this.roofs[h.roof];
    if (h.state === 'jump') { var t = Math.min(1, h.jt); return lerp(h.jy0, h.jy1, t) - Math.sin(t * Math.PI) * (h.jh || 110); }
    var bridge = this.bridges.filter(function (b) { return b.roof === h.roof; })[0];
    if (bridge && h.x > r.x + r.w) { var u = clamp((h.x - bridge.x0) / (bridge.x1 - bridge.x0), 0, 1); return lerp(bridge.y0, bridge.y1, u); }
    return r.top;
  };
  Rooftop.prototype.draw = function (ctx) {
    var w = this.w, h = this.h, by = this.baseY(), cam = this.cam, self = this;
    D.paper(ctx, w, h);
    D.sun(ctx, w - 70, 60, 24, this.t);
    for (var c = 0; c < 4; c++) { var cx = ((c * 260 - cam * 0.15) % (w + 300) + w + 300) % (w + 300) - 150; D.cloud(ctx, cx, 50 + (c % 2) * 45, 0.7 + (c % 3) * 0.15, c + 1); }
    // far skyline
    ctx.globalAlpha = 0.55;
    this.sky.forEach(function (s, i) { var x = ((s.x - cam * 0.35) % 2240 + 2240) % 2240 - 200; D.rect(ctx, x, by - 40 - s.hh, s.ww, s.hh + 200, '#dfe9fb', { seed: i + 300, lw: 2, ink: '#7f97c4' }); });
    ctx.globalAlpha = 1;
    // roofs/buildings
    this.roofs.forEach(function (r, i) {
      var x = r.x - cam; if (x > w + 50 || x + r.w < -50) return;
      var y = by + r.top;
      D.rect(ctx, x, y, r.w, h - y + 20, r.col, { seed: r.seed, shadeR: r.colD, shadeW: 0.18 });
      // windows
      ctx.globalAlpha = 0.9;
      for (var wy = y + 34; wy < h; wy += 46) for (var wx = x + 22; wx < x + r.w - 40; wx += 52) D.rect(ctx, wx, wy, 22, 26, '#fff8d8', { seed: (wx * 3 + wy) | 0, lw: 2, wob: 0.8 });
      ctx.globalAlpha = 1;
      D.rect(ctx, x - 6, y - 8, r.w + 12, 12, C.grey, { seed: r.seed + 1, lw: 2.5 });
      if (r.tower) { var tx = x + r.w * 0.6; D.line(ctx, [[tx, y - 8], [tx - 6, y - 40]], { seed: 1 }); D.line(ctx, [[tx + 30, y - 8], [tx + 36, y - 40]], { seed: 2 }); D.rect(ctx, tx - 12, y - 82, 56, 44, C.wood, { seed: r.seed + 5, shadeR: '#dca46a' }); }
      if (r.ant) { var ax = x + r.w * 0.2; D.line(ctx, [[ax, y - 8], [ax, y - 60]], { seed: 3 }); D.line(ctx, [[ax - 12, y - 48], [ax + 12, y - 48]], { seed: 4 }); }
      if (i === self.roofs.length - 1 || (self.finishing && i === self.hero.roof)) {}
    });
    // bridges (lineal)
    this.bridges.forEach(function (b) {
      var x0 = b.x0 - cam, len = b.x1 - b.x0, ang = (1 - b.t) * -1.3 + Math.atan2(b.y1 - b.y0, len);
      ctx.save(); ctx.translate(x0, by + b.y0 - 6); ctx.rotate(ang);
      D.rect(ctx, 0, -8, len + 4, 12, '#ffe58a', { seed: 77, lw: 2.5 });
      for (var k = 8; k < len; k += 10) D.line(ctx, [[k, -8], [k, k % 50 < 10 ? -1 : -4]], { lw: 1.5, seed: k });
      ctx.restore();
    });
    // stars
    this.stars.forEach(function (s) { if (s.got) return; var x = s.x - cam; if (x < -40 || x > w + 40) return; D.star(ctx, x, by + s.y + Math.sin(self.t * 3 + s.idx) * 6, 15, C.yellow, s.idx + 1); });
    // finish flag on hero's roof when finishing
    if (this.finishing) { var fr = this.roofs[this.hero.roof], fx = fr.x + fr.w - 30 - cam, fy = by + fr.top - 8;
      D.line(ctx, [[fx, fy], [fx, fy - 90]], { lw: 3.5, seed: 9 });
      for (var q = 0; q < 4; q++) for (var p = 0; p < 2; p++) { ctx.fillStyle = (q + p) % 2 ? '#fff' : C.INK || '#2e2a3a'; ctx.fillRect(fx + q * 12, fy - 90 + p * 12, 12, 12); }
      ctx.strokeStyle = D.INK; ctx.lineWidth = 2.5; ctx.strokeRect(fx, fy - 90, 48, 24); }
    var hh = this.hero, hy = by + this.heroY() - 6;
    D.pencil(ctx, hh.x - cam, hy, Math.min(1.15, h / 520), { t: this.t, run: hh.state === 'run' ? 1 : 0, jump: hh.state === 'jump', stumble: hh.state === 'stumble' ? 1 : 0, happy: this.finishing && hh.state === 'wait', wave: this.finishing && hh.state === 'wait' });
    this.parts.draw(ctx, cam, 0);
    if ((this.go === true || this.go === 'fast') && (hh.state === 'run' || hh.state === 'wait') && !this.tapped) {
      var near = this.edge() - hh.x < 170;
      U.hint(ctx, near ? 'Jetzt tippen – Super-Sprung!' : 'Tippe am Rand zum Springen!', w / 2, h * 0.3, this.t, 18);
      if (near) U.hand(ctx, hh.x - cam + 40, hy - 40, this.t);
    }
  };

  Rooftop.prototype.thumb = function () { this.correct(true); for (var i = 0; i < 70; i++) this.update(1 / 60); };
  G.register({ id: 'dach', song: 'sonnenschein', name: 'Dach-Sprint', desc: 'Schreiben & im richtigen Moment tippen', input: 'hand', make: function (w, h, env) { return new Rooftop(w, h, env); } });
})(this);
