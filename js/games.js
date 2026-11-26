/* RechenFlitzer – drei Mini-Spiele, alle gesteuert von derselben Aufgaben-Engine.
 * Schnittstelle: create(w,h) -> { resize, update(dt), draw(ctx), question(q), correct(fast), wrong(), finish(cb), placement() } */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C;
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ---------- Partikel (Sterne / Konfetti) ----------
  function Particles() { this.p = []; }
  Particles.prototype.burst = function (x, y, n, cols, speed) {
    for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, v = rnd(60, speed || 260);
      this.p.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: rnd(0.7, 1.3), age: 0, col: cols[i % cols.length], r: rnd(4, 9), star: Math.random() < 0.4, rot: Math.random() * 6 }); }
  };
  Particles.prototype.update = function (dt) {
    this.p = this.p.filter(function (q) { q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 520 * dt; q.rot += dt * 4; return q.age < q.life; });
  };
  Particles.prototype.draw = function (ctx, ox, oy) {
    this.p.forEach(function (q) {
      ctx.globalAlpha = clamp(1 - q.age / q.life, 0, 1) * 0.95;
      if (q.star) D.star(ctx, q.x - (ox || 0), q.y - (oy || 0), q.r * 1.3, q.col, 3);
      else { ctx.save(); ctx.translate(q.x - (ox || 0), q.y - (oy || 0)); ctx.rotate(q.rot); ctx.fillStyle = q.col; ctx.fillRect(-q.r / 2, -q.r / 4, q.r, q.r / 2); ctx.restore(); }
    });
    ctx.globalAlpha = 1;
  };
  var CONF = [C.yellow, C.pink, C.blue, C.green, C.purple, C.orange];

  // =====================================================================
  // 1) DACH-SPRINT – über die Lücken zwischen den Dächern springen
  // =====================================================================
  function Rooftop(w, h) {
    this.w = w; this.h = h; this.t = 0; this.parts = new Particles();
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
  Rooftop.prototype.correct = function (fast) { this.go = fast ? 'fast' : true; };
  Rooftop.prototype.wrong = function () {
    var h = this.hero; h.state = 'stumble'; h.st = 0.9;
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
          if (h.x > r.x + r.w + 4) { var nr = this.roofs[h.roof + 1]; if (h.x >= nr.x) { h.roof++; this.go = false; } }
        } else if (this.go && this.go !== 'bridge') {
          var nx = this.roofs[h.roof + 1]; h.state = 'jump'; h.jt = 0; h.jx0 = h.x; h.jy0 = r.top; h.jx1 = nx.x + 50; h.jy1 = nx.top; h.jd = this.go === 'fast' ? 0.55 : 0.65; root.Sfx && root.Sfx.play('jump');
          var st = this.stars[h.roof]; if (st && !st.got) { st.got = true; this.parts.burst(st.x, by + st.y, 14, CONF); root.Sfx && root.Sfx.play('star'); }
        } else if (this.finishing) {
          h.x = edge; h.state = 'wait';
        } else { h.x = edge; h.state = 'wait'; }
      }
    } else if (h.state === 'jump') {
      h.jt += dt / h.jd; var tt = Math.min(1, h.jt);
      h.x = lerp(h.jx0, h.jx1, tt);
      if (tt >= 1) { h.state = 'run'; h.roof++; this.go = false; this.parts.burst(h.x, by + h.jy1, 6, [C.greyD, '#fff'], 90); root.Sfx && root.Sfx.play('land'); }
    }
    if (this.finishing) { this.finT += dt; if (this.finT > 1.6 && this.done) { var cb = this.done; this.done = null; cb(); } }
    // camera
    var target = h.x - this.w * 0.32; this.cam = lerp(this.cam, target, clamp(dt * 5, 0, 1));
  };
  Rooftop.prototype.heroY = function () {
    var h = this.hero, r = this.roofs[h.roof];
    if (h.state === 'jump') { var t = Math.min(1, h.jt); return lerp(h.jy0, h.jy1, t) - Math.sin(t * Math.PI) * 120; }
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
  };

  // =====================================================================
  // 2) BLEISTIFT-RENNEN – Pseudo-3D-Kartrennen, richtige Antwort = Turbo
  // =====================================================================
  var SEG = 200, DRAW = 90, ROADW = 1000, CAMH = 1000, CAMD = 0.84, PZ = 840;
  function Race(w, h) {
    this.w = w; this.h = h; this.t = 0; this.parts = new Particles();
    this.p = { z: 0, x: 0, v: 0, boost: 0, slow: 0, steer: 0 };
    var who = [{ name: 'Blubbo', col: C.green, colD: C.greenD, kind: 'blob', pace: 1100 }, { name: 'Lila', col: C.purple, colD: C.purpleD, kind: 'blob2', pace: 1250 },
      { name: 'Quaki', col: C.teal, colD: '#3fb0a5', kind: 'frog', pace: 1400 }];
    this.ai = who.map(function (o, i) { o.z = 260 + i * 260; o.x = [-0.5, 0.5, 0][i]; o.v = 0; o.sway = Math.random() * 6; return o; });
    this.started = false; this.finishing = false; this.finishZ = Infinity; this.done = null; this.order = [];
    this.props = []; for (var i = 6; i < 4000; i += 3) this.props.push({ seg: i, side: Math.random() < 0.5 ? -1 : 1, kind: Math.floor(Math.random() * 5), off: rnd(1.25, 1.9) });
  }
  Race.prototype.resize = function (w, h) { this.w = w; this.h = h; };
  Race.prototype.curve = function (s) { return Math.sin(s / 37) * 2.2 + Math.sin(s / 13) * 1.1; };
  Race.prototype.hill = function (s) { return Math.sin(s / 23) * 700 + Math.sin(s / 9) * 150; };
  Race.prototype.question = function () { this.started = true; };
  Race.prototype.correct = function (fast) { this.p.boost = fast ? 3.0 : 2.4; this.p.slow = 0; root.Sfx && root.Sfx.play('boost'); };
  Race.prototype.wrong = function () { this.p.slow = 1.4; this.p.boost = 0; root.Sfx && root.Sfx.play('skid'); };
  Race.prototype.placement = function () { var pz = this.p.z, f = this.order; if (f.length) { var i = f.indexOf('you'); if (i >= 0) return i + 1; }
    return 1 + this.ai.filter(function (a) { return a.z > pz; }).length; };
  Race.prototype.finish = function (cb) {
    this.finishing = true; this.done = cb;
    var lead = Math.max.apply(null, this.ai.map(function (a) { return a.z; }).concat([this.p.z]));
    this.finishZ = Math.ceil((lead + 2200) / SEG) * SEG;
  };
  Race.prototype.update = function (dt) {
    this.t += dt; this.parts.update(dt);
    var p = this.p, self = this;
    if (!this.started) return;
    p.boost = Math.max(0, p.boost - dt); p.slow = Math.max(0, p.slow - dt);
    var target = p.boost > 0 ? 2100 : p.slow > 0 ? 520 : 950;
    if (this.finishing && p.z < this.finishZ) target = Math.max(target, 1300);
    if (p.z >= this.finishZ) target = 300;
    p.v = lerp(p.v, target, clamp(dt * (p.boost > 0 ? 3 : 1.6), 0, 1));
    p.z += p.v * dt;
    // auto-steer around karts ahead
    var block = this.ai.filter(function (a) { var d = a.z - p.z; return d > 0 && d < 900 && Math.abs(a.x - p.x) < 0.45; })[0];
    var tx = block ? (block.x > 0 ? block.x - 0.6 : block.x + 0.6) : p.x * 0.98;
    p.x = clamp(lerp(p.x, tx, clamp(dt * 2.5, 0, 1)), -0.8, 0.8);
    p.steer = lerp(p.steer, clamp((tx - p.x) * 3 + this.curve(Math.floor(p.z / SEG)) * 0.15, -1, 1), dt * 5);
    this.ai.forEach(function (a) {
      var gap = a.z - p.z, rubber = gap > 1600 ? 0.75 : gap < -1600 ? 1.3 : 1;
      var tgt = a.pace * rubber * (1 + 0.06 * Math.sin(self.t * 0.7 + a.sway));
      if (!self.finishing) tgt *= 1; if (a.z >= self.finishZ) tgt = 300;
      a.v = lerp(a.v, tgt, clamp(dt * 1.2, 0, 1)); a.z += a.v * dt;
      a.x = clamp(a.x + Math.sin(self.t * 0.6 + a.sway) * 0.08 * dt, -0.8, 0.8);
      if (a.z >= self.finishZ && self.order.indexOf(a.name) < 0) self.order.push(a.name);
    });
    if (p.z >= this.finishZ && this.order.indexOf('you') < 0) { this.order.push('you'); this.parts.burst(this.w / 2, this.h * 0.7, 40, CONF, 360); root.Sfx && root.Sfx.play('finish'); this.finT = 0; }
    if (this.order.indexOf('you') >= 0) { this.finT += dt; if (this.finT > 1.8 && this.done) { var cb = this.done; this.done = null; cb(); } }
    if (p.boost > 0 && Math.random() < dt * 30) this.parts.p.push({ x: this.w / 2 + rnd(-30, 30), y: this.h * 0.93, vx: rnd(-40, 40), vy: rnd(40, 120), life: 0.5, age: 0, col: Math.random() < .5 ? C.orange : C.yellow, r: rnd(5, 10), star: false, rot: 0 });
  };
  Race.prototype.draw = function (ctx) {
    var w = this.w, h = this.h, p = this.p, self = this;
    D.paper(ctx, w, h, { margin: false });
    var hor = h * 0.36;
    // sky band + hills on paper
    D.sun(ctx, w * 0.82, hor * 0.42, 22, this.t);
    D.cloud(ctx, w * 0.2 - (this.curve(p.z / SEG) * 10) % 40, hor * 0.35, 0.7, 2);
    D.cloud(ctx, w * 0.6, hor * 0.2, 0.55, 4);
    var bgx = -(p.z * 0.002 + this.t * 0) % 1;
    ctx.fillStyle = '#d9efd6'; ctx.beginPath(); ctx.moveTo(0, hor + 2);
    for (var hx = 0; hx <= w; hx += 20) ctx.lineTo(hx, hor - 28 - Math.sin((hx / w + bgx) * 9) * 16 - Math.sin(hx / 47) * 6);
    ctx.lineTo(w, hor + 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(46,42,58,.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#eaf6e4'; ctx.fillRect(0, hor, w, h - hor);
    // project segments (camera behind player; PZ = player distance in front of camera)
    var base = Math.floor(p.z / SEG), frac = (p.z % SEG) / SEG, camX = p.x * ROADW, x = 0, dx = -this.curve(base) * frac;
    var camY = CAMH + this.hill(base + frac), K = (h * 0.9 - hor), XS = Math.min(w * 0.31, h * 0.42), proj = [];
    for (var n = 0; n < DRAW; n++) {
      var s = base + n, zr = (n - frac) * SEG + PZ;
      var sc = CAMD / zr;
      proj.push({ s: s, zr: zr, x: w / 2 + sc * (x - camX) * XS, y: hor + sc * (camY - this.hill(s)) * K, ww: sc * ROADW * XS });
      x += dx; dx += this.curve(s) * 2;
    }
    var maxy = h; proj[0].vis = true; this._proj = proj;
    for (n = 1; n < DRAW; n++) {
      var a = proj[n - 1], b = proj[n];
      b.vis = b.y < maxy && b.y < a.y; if (b.y < maxy) maxy = b.y;
    }
    for (n = DRAW - 1; n > 0; n--) {
      var a = proj[n - 1], b = proj[n]; if (!b.vis) continue;
      var alt = Math.floor(a.s / 2) % 2;
      ctx.fillStyle = alt ? '#e3f2dc' : '#d6ecd0'; ctx.fillRect(0, b.y, w, a.y - b.y + 1);
      quad(ctx, a.x, a.y, a.ww * 1.12, b.x, b.y, b.ww * 1.12, alt ? C.red : '#fff');
      quad(ctx, a.x, a.y, a.ww, b.x, b.y, b.ww, alt ? '#b9bec9' : '#c3c8d2');
      if (alt) quad(ctx, a.x, a.y, a.ww * 0.025, b.x, b.y, b.ww * 0.025, '#fff');
      if (a.s * SEG >= this.finishZ - SEG && a.s * SEG < this.finishZ) { for (var k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? '#fff' : D.INK; var u0 = -1 + k / 4, u1 = -1 + (k + 1) / 4;
        ctx.beginPath(); ctx.moveTo(a.x + a.ww * u0, a.y); ctx.lineTo(a.x + a.ww * u1, a.y); ctx.lineTo(b.x + b.ww * u1, b.y); ctx.lineTo(b.x + b.ww * u0, b.y); ctx.fill(); } }
    }
    // road edge ink
    ctx.strokeStyle = 'rgba(46,42,58,.7)'; ctx.lineWidth = 2; [-1.12, 1.12].forEach(function (u) { ctx.beginPath(); var st = false;
      for (var m = 0; m < DRAW; m++) { var q = proj[m]; if (m && !q.vis) { st = false; continue; } var xx = q.x + q.ww * u; if (!st) { ctx.moveTo(xx, q.y); st = true; } else ctx.lineTo(xx, q.y); } ctx.stroke(); });
    var ps = Math.min(w, h * 1.3) / 330;
    // sprites far -> near
    var sprites = [];
    function at(zrel) { var f = (zrel - PZ) / SEG + frac; var i = Math.floor(f); if (i < 0 || i >= DRAW - 1) return null; var A = proj[i], B = proj[i + 1], t = f - i;
      if (!A.vis && i > 0 && !B.vis) return null; return { x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), ww: lerp(A.ww, B.ww, t), sc: PZ / zrel, i: i }; }
    this.props.forEach(function (pr) { var zrel = pr.seg * SEG - p.z + PZ; if (zrel > 120 && zrel < DRAW * SEG) { var P = at(zrel); if (P) sprites.push({ z: zrel, P: P, kind: 'prop', pr: pr }); } });
    this.ai.forEach(function (a) { var zrel = a.z - p.z + PZ; if (zrel > 200) { var P = at(zrel); if (P) sprites.push({ z: zrel, P: P, kind: 'kart', a: a }); } });
    if (this.finishZ < Infinity) { var zf = this.finishZ - p.z + PZ; if (zf > 120) { var PF = at(zf); if (PF) sprites.push({ z: zf, P: PF, kind: 'arch' }); } }
    sprites.sort(function (a, b) { return b.z - a.z; });
    sprites.forEach(function (sp) {
      var P = sp.P, sc = P.sc;
      if (sp.kind === 'prop') prop(ctx, P.x + P.ww * sp.pr.off * sp.pr.side, P.y, sc * ps * 0.9, sp.pr.kind, sp.pr.seg);
      else if (sp.kind === 'arch') { var s2 = sc * ps, L = P.x - P.ww * 1.15, Rr = P.x + P.ww * 1.15; D.line(ctx, [[L, P.y], [L, P.y - 150 * s2]], { lw: Math.max(2, 6 * s2), seed: 3 }); D.line(ctx, [[Rr, P.y], [Rr, P.y - 150 * s2]], { lw: Math.max(2, 6 * s2), seed: 4 });
        D.rect(ctx, L, P.y - 180 * s2, Rr - L, 34 * s2, '#fff', { seed: 5, lw: 2 }); ctx.fillStyle = D.INK; ctx.font = '600 ' + Math.max(8, 24 * s2) + 'px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ZIEL', P.x, P.y - 155 * s2); }
      else kart(ctx, P.x + sp.a.x * P.ww, P.y, sc * ps, sp.a, self.t);
    });
    // player kart
    kart(ctx, w / 2 + p.x * 0, h * 0.93, ps, { kind: 'pencil', col: C.yellow, colD: C.yellowD }, this.t, p.steer, p.boost > 0, p.slow > 0);
    this.parts.draw(ctx);
    if (p.boost > 0) { ctx.globalAlpha = 0.35; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      for (var l = 0; l < 10; l++) { var ang = l / 10 * Math.PI * 2 + 0.3, r0 = w * 0.32, r1 = w * 0.62; ctx.beginPath(); ctx.moveTo(w / 2 + Math.cos(ang) * r0, h * 0.55 + Math.sin(ang) * r0 * 0.6); ctx.lineTo(w / 2 + Math.cos(ang) * r1, h * 0.55 + Math.sin(ang) * r1 * 0.6); ctx.stroke(); }
      ctx.globalAlpha = 1; }
  };
  function quad(ctx, x1, y1, w1, x2, y2, w2, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x1 - w1, y1); ctx.lineTo(x2 - w2, y2); ctx.lineTo(x2 + w2, y2); ctx.lineTo(x1 + w1, y1); ctx.closePath(); ctx.fill(); }
  function prop(ctx, x, y, s, kind, seed) {
    if (s < 0.05) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    var lw = 3;
    if (kind === 0) { // stehender Buntstift
      var col = [C.red, C.blue, C.green, C.purple][seed % 4]; D.rect(ctx, -9, -120, 18, 100, col, { seed: seed, lw: lw }); D.shape(ctx, [[-9, -120], [9, -120], [0, -142]], C.wood, { seed: seed + 1, lw: lw }); D.rect(ctx, -9, -22, 18, 22, C.grey, { seed: seed + 2, lw: lw }); }
    else if (kind === 1) { D.rect(ctx, -34, -28, 68, 28, C.pink, { seed: seed, lw: lw, shadeR: C.pinkD }); } // Radiergummi
    else if (kind === 2) { D.line(ctx, [[0, 0], [0, -60]], { lw: 5, seed: seed }); D.ellipse(ctx, 0, -85, 34, 32, C.green, { seed: seed, lw: lw, shadeBottom: C.greenD }); } // Baum
    else if (kind === 3) { D.rect(ctx, -30, -24, 60, 24, C.blue, { seed: seed, lw: lw }); D.rect(ctx, -26, -46, 52, 22, C.orange, { seed: seed + 1, lw: lw }); D.rect(ctx, -32, -66, 64, 20, C.purple, { seed: seed + 2, lw: lw }); } // Bücher
    else { D.shape(ctx, [[-26, -80], [26, -80], [20, 0], [-20, 0]], C.teal, { seed: seed, lw: lw }); D.line(ctx, [[-8, -80], [-14, -130]], { lw: 5, seed: seed + 1, ink: C.red }); D.line(ctx, [[6, -80], [12, -122]], { lw: 5, seed: seed + 2, ink: C.blueD }); } // Stiftebecher
    ctx.restore();
  }
  function kart(ctx, x, y, s, who, t, steer, boost, slow) {
    if (s < 0.04) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate((steer || 0) * 0.05);
    var bump = Math.sin(t * 30) * 0.8;
    ctx.fillStyle = 'rgba(46,42,58,.18)'; ctx.beginPath(); ctx.ellipse(0, 2, 56, 9, 0, 0, 7); ctx.fill();
    // wheels (Radiergummis)
    [-40, 40].forEach(function (wx, i) { D.rect(ctx, wx - 13, -26 + bump, 26, 28, C.pink, { seed: 200 + i, lw: 3, shadeR: C.pinkD }); });
    // body
    D.shape(ctx, [[-46, -12], [-40, -40], [40, -40], [46, -12], [30, -4], [-30, -4]], who.col, { seed: 210, lw: 3, shade: who.colD, shadeFn: function (c) { c.rect(18, -50, 40, 60); } });
    D.rect(ctx, -22, -34, 44, 10, C.grey, { seed: 211, lw: 2.5 });
    // exhaust flame
    if (boost) { D.shape(ctx, [[-30, -10], [-22, 14 + Math.sin(t * 9) * 4], [-14, -10]], C.orange, { seed: 212, lw: 2 }); D.shape(ctx, [[14, -10], [22, 14 + Math.cos(t * 9) * 4], [30, -10]], C.orange, { seed: 213, lw: 2 }); }
    if (slow) { ctx.globalAlpha = 0.7; D.ellipse(ctx, -36, -6, 10, 7, '#fff', { seed: 214, lw: 2 }); D.ellipse(ctx, 38, -4, 8, 6, '#fff', { seed: 215, lw: 2 }); ctx.globalAlpha = 1; }
    // driver
    if (who.kind === 'pencil') { ctx.save(); ctx.translate(0, -36); ctx.scale(0.62, 0.62); D.pencil(ctx, 0, 0, 1, { t: t, happy: boost, stumble: slow ? 0.3 : 0 }); ctx.restore(); }
    else if (who.kind === 'frog') D.frog(ctx, 0, -38, 1.05, t);
    else D.blob(ctx, 0, -38, 24, who.col, who.colD, t, { seed: who.kind === 'blob2' ? 4 : 1, horns: who.kind === 'blob2', oneEye: who.kind === 'blob' });
    ctx.restore();
  }

  // =====================================================================
  // 3) LINEAL-SCHLEUDER – mit dem Lineal Radiergummis auf Monster schnipsen
  // =====================================================================
  function Flick(w, h) {
    this.w = w; this.h = h; this.t = 0; this.parts = new Particles(); this.hits = 0;
    this.shot = null; this.ruler = 0; this.mon = null; this.spawn(true); this.finishing = false; this.done = null;
  }
  Flick.prototype.resize = function (w, h) { this.w = w; this.h = h; };
  Flick.prototype.ground = function () { return this.h * 0.8; };
  Flick.prototype.spawn = function (first) {
    var cols = [[C.green, C.greenD, {}], [C.purple, C.purpleD, { horns: true }], [C.orange, C.orangeD, { oneEye: true }], [C.blue, C.blueD, {}], [C.pink, C.pinkD, { horns: true }]];
    var c = cols[Math.floor(Math.random() * cols.length)];
    this.mon = { u: rnd(0.62, 0.86), books: Math.floor(rnd(0, 4)), col: c[0], colD: c[1], opt: c[2], enter: first ? 1 : 0, seed: Math.floor(rnd(1, 9)), mood: 0 };
  };
  Flick.prototype.question = function () {};
  Flick.prototype.monPos = function () { var m = this.mon, g = this.ground(), k = Math.min(1.6, Math.max(0.9, this.h / 460)); return { x: this.w * m.u + (1 - m.enter) * this.w * 0.5, y: g - m.books * 22 * k }; };
  Flick.prototype.launch = function (hit, fast) {
    var g = this.ground(), sx = Math.max(100, this.w * 0.22) + 52, sy = g - 64, mp = this.monPos();
    var tx = hit ? mp.x : lerp(sx, mp.x, rnd(0.45, 0.6)), ty = hit ? mp.y - 30 : g - 8;
    this.shot = { x0: sx, y0: sy, x1: tx, y1: ty, t: 0, d: fast ? 0.6 : 0.8, hit: hit, peak: hit ? Math.max(120, (tx - sx) * 0.45) : 80 };
    this.ruler = 1; root.Sfx && root.Sfx.play('flick');
  };
  Flick.prototype.correct = function (fast) { this.launch(true, fast); };
  Flick.prototype.wrong = function () { this.launch(false); };
  Flick.prototype.finish = function (cb) { this.finishing = true; this.done = cb; this.finT = 0; };
  Flick.prototype.placement = function () { return 0; };
  Flick.prototype.update = function (dt) {
    this.t += dt; this.parts.update(dt); this.ruler = Math.max(0, this.ruler - dt * 3);
    var m = this.mon; if (m.enter < 1) m.enter = Math.min(1, m.enter + dt * 1.6); if (m.mood > 0) m.mood -= dt;
    var s = this.shot;
    if (s) {
      s.t += dt / s.d;
      if (s.t >= 1) {
        if (s.hit) { var mp = this.monPos(); this.parts.burst(mp.x, mp.y - 30, 26, [m.col, C.yellow, '#fff', m.colD], 300); this.hits++; root.Sfx && root.Sfx.play('pop'); this.spawn(false); }
        else { this.parts.burst(s.x1, s.y1, 6, [C.pink, '#fff'], 100); m.mood = 1.4; root.Sfx && root.Sfx.play('plop'); }
        this.shot = null;
      }
    }
    if (this.finishing) { this.finT += dt; if (this.finT > 1.4 && !this.shot && this.done) { var cb = this.done; this.done = null; cb(); } }
  };
  Flick.prototype.draw = function (ctx) {
    var w = this.w, h = this.h, g = this.ground(), self = this;
    D.paper(ctx, w, h);
    D.sun(ctx, w - 60, 55, 20, this.t); D.cloud(ctx, w * 0.35, 60, 0.65, 3);
    // Tischkante
    D.rect(ctx, -10, g, w + 20, h - g + 10, '#f3d7ad', { seed: 400, lw: 3, shadeR: '#e8c38f', shadeW: 0.05 });
    for (var k = 0; k < 6; k++) D.line(ctx, [[k * w / 6 + 20, g + 14], [k * w / 6 + 90, g + 18]], { lw: 1.5, seed: 410 + k, ink: 'rgba(160,110,60,.5)' });
    // catapult: Radiergummi-Block + Lineal
    var cx = Math.max(100, this.w * 0.22), k = Math.min(1.6, Math.max(0.9, h / 460));
    D.rect(ctx, cx - 18, g - 30, 36, 30, C.pink, { seed: 420, shadeR: C.pinkD });
    ctx.save(); ctx.translate(cx, g - 30); ctx.rotate(-0.28 + this.ruler * 0.5 * Math.sin(this.ruler * 9));
    D.rect(ctx, -70, -8, 140, 14, '#ffe58a', { seed: 421, lw: 2.5 });
    for (var m = -62; m < 66; m += 9) D.line(ctx, [[m, -8], [m, (m + 62) % 45 < 9 ? -1 : -4]], { lw: 1.4, seed: m + 500 });
    if (!this.shot) D.rect(ctx, 44, -24, 24, 16, C.pink, { seed: 422, lw: 2.5, shadeR: C.pinkD });
    ctx.restore();
    D.pencil(ctx, cx - 62, g, Math.min(1.1, h / 480), { t: this.t, happy: this.ruler > 0.3, wave: false });
    // monster on books
    var mo = this.mon, mp = this.monPos();
    for (var b = 0; b < mo.books; b++) D.rect(ctx, mp.x - 44 * k + (b % 2) * 6, g - (b + 1) * 22 * k, 88 * k, 22 * k, [C.blue, C.orange, C.purple, C.green][b % 4], { seed: 430 + b, lw: 2.5 });
    var opt = { seed: mo.seed, horns: mo.opt.horns, oneEye: mo.opt.oneEye, tongue: mo.mood > 0, blink: Math.sin(this.t * 2 + mo.seed) > 0.97 };
    D.blob(ctx, mp.x, mp.y, 30 * k, mo.col, mo.colD, this.t, opt);
    // shot
    var s = this.shot;
    if (s) { var tt = Math.min(1, s.t), x = lerp(s.x0, s.x1, tt), y = lerp(s.y0, s.y1, tt) - Math.sin(tt * Math.PI) * s.peak;
      ctx.save(); ctx.translate(x, y); ctx.rotate(tt * 8); D.rect(ctx, -12, -8, 24, 16, C.pink, { seed: 423, lw: 2.5, shadeR: C.pinkD }); ctx.restore(); }
    // hit counter
    ctx.fillStyle = D.INK; ctx.font = '600 20px Fredoka, sans-serif'; ctx.textAlign = 'left';
    for (var i = 0; i < Math.min(this.hits, 15); i++) D.star(ctx, 24 + (i % 10) * 26, g + 34 + Math.floor(i / 10) * 26, 11, C.yellow, i + 1);
    this.parts.draw(ctx);
  };

  var LIST = [
    { id: 'dach', name: 'Dach-Sprint', desc: 'Spring über die Dächer!', make: function (w, h) { return new Rooftop(w, h); } },
    { id: 'rennen', name: 'Bleistift-Rennen', desc: 'Turbo für jede richtige Antwort!', make: function (w, h) { return new Race(w, h); } },
    { id: 'schleuder', name: 'Lineal-Schleuder', desc: 'Schnipse die Monster weg!', make: function (w, h) { return new Flick(w, h); } }
  ];
  root.Games = { list: LIST, get: function (id) { return LIST.filter(function (g) { return g.id === id; })[0]; } };
})(this);
