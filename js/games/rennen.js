/* Welt 2: Bleistift-Rennen – in die Spur mit der richtigen Zahl wischen; richtig = Turbo. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd, Particles = U.Particles;
  var SEG = 200, DRAW = 90, ROADW = 1000, CAMH = 1000, CAMD = 0.84, PZ = 840;
  var LANES = [-0.62, 0, 0.62], GATE_T = 7.0;
  function Race(w, h, env) {
    this.env = env || {}; this.w = w; this.h = h; this.lane = 1; this.gate = null; this.t = 0; this.parts = new Particles();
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
  Race.prototype.question = function (q, choices) {
    this.started = true; this.q = q; this.qCount = (this.qCount || 0) + 1;
    var lead = Math.max(950, this.p.v);
    this.gate = { z: this.p.z + 950 * GATE_T + Math.max(0, this.p.boost) * 1200, ch: choices, ans: q.answer, t0: this.t, hit: -1, done: false, alignAt: null };
  };
  Race.prototype.setLane = function (l) {
    l = clamp(l, 0, 2); if (l === this.lane) return; this.lane = l; root.Sfx && root.Sfx.play('tap');
    if (this.gate && !this.gate.done) { var ok = this.gate.ch[l] === this.gate.ans; this.gate.alignAt = ok ? this.t : null; }
  };
  Race.prototype.pointer = function (type, x, y) {
    if (type === 'down') { this.sx = x; this.sy = y; this.st = this.t; }
    else if (type === 'up' && this.sx != null) {
      var dx = x - this.sx; if (Math.abs(dx) > 35) this.setLane(this.lane + (dx > 0 ? 1 : -1)); else this.setLane(x < this.w / 3 ? 0 : x < this.w * 2 / 3 ? 1 : 2);
      this.sx = null;
    }
  };
  Race.prototype.key = function (k, down) { if (!down) return; if (k === 'ArrowLeft') this.setLane(this.lane - 1); if (k === 'ArrowRight') this.setLane(this.lane + 1); };
  Race.prototype.test = function (wrong) { var g = this.gate; if (!g || g.done) return null; var t = g.ch.indexOf(g.ans); if (wrong) t = (t + 1) % 3; if (t === this.lane) return null; return { action: 'tap', x: (t + 0.5) * this.w / 3, y: this.h * 0.75 }; };
  Race.prototype.thumb = function () { this.question({ answer: 12 }, [10, 12, 14]); this.p.z = 600; this.ai[0].z = 1400; this.ai[1].z = 2300; this.ai[2].z = 900; this.ai[2].x = 0.55; this.ai[0].x = -0.5; this.gate.z = 2600; };
  Race.prototype.correct = function (fast) { this.p.boost = fast ? 3.0 : 2.4; this.p.slow = 0; root.Sfx && root.Sfx.play('boost'); var e = this.env; setTimeout(function () { e.ready && e.ready(); }, 500); };
  Race.prototype.wrong = function () { this.p.slow = 1.4; this.p.boost = 0; root.Sfx && root.Sfx.play('skid'); var e = this.env; setTimeout(function () { e.ready && e.ready(); }, 1500); };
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
    if (this.gate && !this.gate.done && p.boost <= 0 && p.slow <= 0) target = 950;
    if (this.finishing && p.z < this.finishZ) target = Math.max(target, 1300);
    if (p.z >= this.finishZ) target = 300;
    p.v = lerp(p.v, target, clamp(dt * (p.boost > 0 ? 3 : 1.6), 0, 1));
    p.z += p.v * dt;
    // Spur: vom Kind gewählt
    var tx = LANES[this.lane]; p.x = lerp(p.x, tx, clamp(dt * 7, 0, 1));
    var g = this.gate;
    if (g && !g.done && p.z >= g.z) {
      g.done = true; g.doneT = this.t; g.hit = this.lane; var val = g.ch[this.lane], ok = val === g.ans;
      var fast = ok && g.alignAt != null && g.alignAt - g.t0 < 3.2;
      this.parts.burst(this.w * (0.5 + (this.lane - 1) * 0.28), this.h * 0.6, ok ? 26 : 8, ok ? U.CONF : [C.greyD, '#fff'], ok ? 320 : 120);
      this.env.answer && this.env.answer(val, fast);
    }
    p.steer = lerp(p.steer, clamp((tx - p.x) * 3 + this.curve(Math.floor(p.z / SEG)) * 0.15, -1, 1), dt * 5);
    this.ai.forEach(function (a) {
      var gap = a.z - p.z, rubber = gap > 1600 ? 0.75 : gap < -1600 ? 1.3 : 1;
      var tgt = a.pace * rubber * (1 + 0.06 * Math.sin(self.t * 0.7 + a.sway));
      if (a.z >= self.finishZ) tgt = 300;
      a.v = lerp(a.v, tgt, clamp(dt * 1.2, 0, 1)); a.z += a.v * dt;
      a.x = clamp(a.x + Math.sin(self.t * 0.6 + a.sway) * 0.08 * dt, -0.8, 0.8);
      if (a.z >= self.finishZ && self.order.indexOf(a.name) < 0) self.order.push(a.name);
    });
    if (p.z >= this.finishZ && this.order.indexOf('you') < 0) { this.order.push('you'); this.parts.burst(this.w / 2, this.h * 0.7, 40, U.CONF, 360); root.Sfx && root.Sfx.play('finish'); this.finT = 0; }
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
    if (this.gate && (!this.gate.done || this.gate.z > p.z - 300)) { var zg = this.gate.z - p.z + PZ; if (zg > 150) { var PG = at(zg); if (PG) sprites.push({ z: zg, P: PG, kind: 'gate' }); } }
    if (this.finishZ < Infinity) { var zf = this.finishZ - p.z + PZ; if (zf > 120) { var PF = at(zf); if (PF) sprites.push({ z: zf, P: PF, kind: 'arch' }); } }
    sprites.sort(function (a, b) { return b.z - a.z; });
    sprites.forEach(function (sp) {
      var P = sp.P, sc = P.sc;
      if (sp.kind === 'prop') prop(ctx, P.x + P.ww * sp.pr.off * sp.pr.side, P.y, sc * ps * 0.9, sp.pr.kind, sp.pr.seg);
      else if (sp.kind === 'arch') { var s2 = sc * ps, L = P.x - P.ww * 1.15, Rr = P.x + P.ww * 1.15; D.line(ctx, [[L, P.y], [L, P.y - 150 * s2]], { lw: Math.max(2, 6 * s2), seed: 3 }); D.line(ctx, [[Rr, P.y], [Rr, P.y - 150 * s2]], { lw: Math.max(2, 6 * s2), seed: 4 });
        D.rect(ctx, L, P.y - 180 * s2, Rr - L, 34 * s2, '#fff', { seed: 5, lw: 2 }); ctx.fillStyle = D.INK; ctx.font = '600 ' + Math.max(8, 24 * s2) + 'px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ZIEL', P.x, P.y - 155 * s2); }
      else if (sp.kind === 'gate') { var gg = self.gate;
        for (var li = 0; li < 3; li++) { var gx = P.x + LANES[li] * P.ww, s3 = sc * ps, bw = 96 * s3, bh = 64 * s3, top = P.y - 150 * s3;
          if (s3 < 0.08) continue;
          D.line(ctx, [[gx - bw * 0.35, P.y], [gx - bw * 0.35, top + bh]], { lw: Math.max(1.5, 4 * s3), seed: 30 + li }); D.line(ctx, [[gx + bw * 0.35, P.y], [gx + bw * 0.35, top + bh]], { lw: Math.max(1.5, 4 * s3), seed: 33 + li });
          var col = gg.done ? (gg.ch[li] === gg.ans ? '#c9f2cf' : li === gg.hit ? '#ffd9c7' : '#fff') : (li === self.lane ? '#fff6c2' : '#fff');
          D.rect(ctx, gx - bw / 2, top, bw, bh, col, { seed: 40 + li, lw: Math.max(1.5, 3 * s3) });
          U.numText(ctx, gg.ch[li], gx, top + bh / 2 + 1, bw * 0.86, Math.max(9, 36 * s3)); } }
      else kart(ctx, P.x + sp.a.x * P.ww, P.y, sc * ps, sp.a, self.t);
    });
    // player kart
    kart(ctx, w / 2 + p.x * 0, h * 0.93, ps, { kind: 'pencil', col: C.yellow, colD: C.yellowD }, this.t, p.steer, p.boost > 0, p.slow > 0);
    this.parts.draw(ctx);
    var gt = this.gate;
    if (gt && (!gt.done || this.t - gt.doneT < 1.2)) { // große Spur-Schilder zum Antippen
      for (var li = 0; li < 3; li++) { var bw2 = w / 3 - 14, bx2 = li * w / 3 + 7, by2 = 122, on = li === this.lane;
        var cl = gt.done ? (gt.ch[li] === gt.ans ? '#c9f2cf' : li === gt.hit ? '#ffd9c7' : '#fff') : on ? C.yellow : 'rgba(255,255,255,.92)';
        D.rect(ctx, bx2, by2, bw2, 56, cl, { seed: 600 + li, lw: on ? 4 : 2.5 }); U.numText(ctx, gt.ch[li], bx2 + bw2 / 2, by2 + 29, bw2 - 12, 30); } }
    if (this.gate && !this.gate.done && this.t - this.gate.t0 < 3.5 && this.qCount < 3) U.hint(ctx, 'Wische in die Spur mit der richtigen Zahl!', w / 2, h * 0.47, this.t, 16);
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

  G.register({ id: 'rennen', song: 'sonnenschein', name: 'Bleistift-Rennen', desc: 'Wische in die richtige Spur!', input: 'choice', nChoices: 3, make: function (w, h, env) { return new Race(w, h, env); } });
})(this);
