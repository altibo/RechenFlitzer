/* Welt 4: Fallschirm-Gleiter – mit dem Finger (oder Pfeiltasten) lenken und durch den Wolkenring mit der richtigen Zahl gleiten. */
(function (root) {
  'use strict';
  var D = root.Doodle, C = D.C, G = root.Games, U = G.U, lerp = U.lerp, clamp = U.clamp, rnd = U.rnd;
  var RISE_T = 6.2; // Sekunden, bis die Ringreihe beim Gleiter ist
  function Glide(w, h, env) {
    this.env = env || {}; this.w = w; this.h = h; this.t = 0; this.parts = new U.Particles();
    this.hx = w / 2; this.tx = w / 2; this.vx = 0; this.keyDir = 0; this.bump = 0; this.wob = 0;
    this.row = null; this.done = 0; this.total = (env && env.roundLen) || 15; this.qn = 0;
    this.clouds = []; for (var i = 0; i < 9; i++) this.clouds.push({ x: rnd(0, 1), y: rnd(0, 1.4), s: rnd(0.5, 1.1), d: rnd(0.4, 1), seed: i + 2 });
    this.wind = []; this.finishing = false; this.cb = null; this.land = 0;
  }
  var P = Glide.prototype;
  P.resize = function (w, h) { var f = w / this.w; this.hx *= f; this.tx *= f; this.w = w; this.h = h; };
  P.sc = function () { return clamp(this.h / 760, 0.55, 1); };
  P.heroY = function () { return Math.max(this.h * 0.4, 128 + 196 * this.sc()); };
  P.ringR = function () { return clamp(Math.min(this.w * 0.13, this.h * 0.11), 40, 66); };
  P.question = function (q, choices) { this.qn++; this.spawnRow(q, choices, false); };
  P.spawnRow = function (q, choices, again) {
    var xs = [0.18, 0.48, 0.78];
    if (this.w > this.h * 1.2) xs = [0.28, 0.5, 0.72];
    this.row = { q: q, ch: choices.slice(), xs: xs, y: this.h + this.ringR() + 20, v: (this.h + this.ringR() + 20 - this.heroY()) / RISE_T, passed: false, hit: -1, ok: null, t0: this.t, alignT: null, again: again };
  };
  P.ringX = function (i) { return this.row.xs[i] * this.w; };
  P.correct = function (fast) {
    this.bump = 1; root.Sfx && root.Sfx.play('boost'); var self = this; this.done++;
    for (var i = 0; i < 10; i++) this.wind.push({ x: this.hx + rnd(-60, 60), y: this.heroY() + rnd(40, 140), life: 1 });
    setTimeout(function () { self.env.ready && self.env.ready(); }, 600);
  };
  P.wrong = function () { this.wob = 1.2; root.Sfx && root.Sfx.play('skid'); this.done++; var self = this; setTimeout(function () { self.env.ready && self.env.ready(); }, 1600); };
  P.pointer = function (type, x) { if (type === 'down' || type === 'move') { if (type === 'down') this.dragging = true; if (this.dragging) this.tx = clamp(x, 30, this.w - 30); } else if (type === 'up') this.dragging = false; };
  P.key = function (k, down) { if (k === 'ArrowLeft') this.keyDir = down ? -1 : (this.keyDir === -1 ? 0 : this.keyDir); if (k === 'ArrowRight') this.keyDir = down ? 1 : (this.keyDir === 1 ? 0 : this.keyDir); };
  P.test = function (wrong) { var r = this.row; if (!r || r.passed) return null; var ci = r.ch.indexOf(r.q.answer); if (wrong) ci = (ci + 1) % 3; var x = this.ringX(ci); if (Math.abs(this.tx - x) < 8) return null; return { action: 'tap', x: x, y: this.h * 0.6 }; };
  P.finish = function (cb) { this.finishing = true; this.cb = cb; this.finT = 0; this.row = null; };
  P.placement = function () { return 0; };
  P.update = function (dt) {
    var w = this.w, h = this.h, hy = this.heroY(); this.t += dt; this.parts.update(dt);
    if (this.keyDir) this.tx = clamp(this.tx + this.keyDir * 420 * dt, 30, w - 30);
    var nv = clamp((this.tx - this.hx) * 6, -560, 560); this.vx = lerp(this.vx, nv, clamp(dt * 8, 0, 1)); this.hx = clamp(this.hx + this.vx * dt, 30, w - 30);
    this.bump = Math.max(0, this.bump - dt * 1.3); this.wob = Math.max(0, this.wob - dt);
    var fall = this.finishing ? 40 : 70 * (1 - this.bump * 0.8);
    this.clouds.forEach(function (c) { c.y -= fall * c.d * dt / h; if (c.y < -0.2) { c.y = 1.2 + rnd(0, 0.3); c.x = rnd(0, 1); } });
    this.wind = this.wind.filter(function (q) { q.y -= 260 * dt; q.life -= dt * 1.4; return q.life > 0; });
    var r = this.row, R = this.ringR();
    if (r) {
      r.y -= r.v * dt;
      var ci = r.ch.indexOf(r.q.answer);
      if (!r.passed && r.alignT == null && Math.abs(this.hx - this.ringX(ci)) < R * 0.8) r.alignT = this.t - r.t0;
      if (!r.passed && r.y <= hy) {
        r.passed = true; var best = -1;
        for (var i = 0; i < 3; i++) if (Math.abs(this.hx - this.ringX(i)) < R * 1.05) best = i;
        if (best < 0) { // keinen Ring getroffen: gleiche Aufgabe nochmal
          r.miss = true; this.env.popup && this.env.popup('Flieg durch einen Ring!', 'soft'); root.Sfx && root.Sfx.play('plop');
          var q = r.q, ch = r.ch.slice(); ch.sort(function () { return Math.random() - 0.5; }); var self = this;
          setTimeout(function () { if (!self.finishing && self.row === r) self.spawnRow(q, ch, true); }, 900);
        } else {
          r.hit = best; r.ok = r.ch[best] === r.q.answer;
          this.parts.burst(this.ringX(best), hy, r.ok ? 26 : 8, r.ok ? U.CONF : ['#fff', C.greyD], r.ok ? 300 : 120);
          this.env.answer && this.env.answer(r.ch[best], r.ok && r.alignT != null && r.alignT < 3);
        }
      }
      if (r.y < -R * 2) this.row = r.miss ? this.row : null;
    }
    if (this.finishing) { this.finT += dt; this.land = Math.min(1, this.finT / 2.4); this.tx = w / 2;
      if (this.finT > 3.3 && this.cb) { var cb = this.cb; this.cb = null; cb(); } }
  };
  P.drawRing = function (ctx, x, y, R, val, state, front, idx) {
    // state: 0 normal, 1 richtig (grün), 2 falsch getroffen
    var col = state === 1 ? C.green : state === 2 ? C.greyD : [C.pink, C.blue, C.orange][idx];
    ctx.save(); ctx.lineWidth = 11; ctx.strokeStyle = '#2e2a3a';
    ctx.beginPath(); if (front) ctx.ellipse(x, y, R, R * 0.36, 0, 0, Math.PI); else ctx.ellipse(x, y, R, R * 0.36, 0, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = col; ctx.stroke(); ctx.restore();
    if (!front) { // Zahlenwolke über dem Ring
      D.cloud(ctx, x, y - R * 0.62, Math.max(0.62, R / 66), 7 + idx);
      U.numText(ctx, val, x, y - R * 0.6, R * 1.45, Math.round(R * 0.56));
    }
  };
  P.draw = function (ctx) {
    var w = this.w, h = this.h, hy = this.heroY(), R = this.ringR(), self = this;
    var g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#cfe6ff'); g.addColorStop(1, '#f4fbff'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    this.clouds.forEach(function (c) { ctx.globalAlpha = 0.55 + c.d * 0.4; D.cloud(ctx, c.x * w, c.y * h, c.s * c.d, c.seed); }); ctx.globalAlpha = 1;
    // Ziel-Insel beim Landen
    if (this.finishing) { var iy = lerp(h + 80, hy + 112, this.land);
      D.ellipse(ctx, w / 2, iy + 40, w * 0.42, 60, C.green, { seed: 77, shadeBottom: C.greenD });
      D.shape(ctx, [[w / 2 - w * 0.36, iy + 52], [w / 2, iy + 190], [w / 2 + w * 0.36, iy + 52]], C.wood, { seed: 78 });
      D.line(ctx, [[w / 2 + 70, iy + 10], [w / 2 + 70, iy - 50]], { lw: 3, seed: 79 }); D.shape(ctx, [[w / 2 + 70, iy - 50], [w / 2 + 108, iy - 40], [w / 2 + 70, iy - 30]], C.red, { seed: 80 }); }
    var r = this.row, ci = r ? r.ch.indexOf(r.q.answer) : -1;
    function rings(front) { if (!r) return; for (var i = 0; i < 3; i++) { var st = r.ok != null && r.passed ? (i === ci ? 1 : i === r.hit ? 2 : 0) : 0; if (r.miss && i === ci && r.passed) st = 1; self.drawRing(ctx, self.ringX(i), r.y, R, r.ch[i], st, front, i); } }
    // Ringe hinter dem Gleiter (wenn sie schon vorbei sind, sind sie "vorne"/oben)
    rings(false);
    // Aufwind-Linien
    ctx.strokeStyle = 'rgba(95,168,255,.55)'; ctx.lineWidth = 3; this.wind.forEach(function (q) { ctx.globalAlpha = q.life; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x, q.y + 34); ctx.stroke(); }); ctx.globalAlpha = 1;
    // Gleiter: Schirm + Bleistift
    var tilt = clamp(this.vx / 900, -0.35, 0.35) + Math.sin(this.wob * 9) * 0.25 * this.wob, y = hy - this.bump * 46 * Math.sin(this.bump * Math.PI) + Math.sin(this.t * 2) * 3;
    if (this.finishing) y = lerp(y, hy + 112 - 6, this.land);
    var fold = this.finishing ? this.land : 0;
    ctx.save(); ctx.translate(this.hx, y); ctx.rotate(tilt); var hs = this.sc(); ctx.scale(hs, hs);
    var cw = 74 * (1 - fold * 0.6), ch = 44 * (1 - fold * 0.7), ct = -150;
    [-0.9, -0.3, 0.3, 0.9].forEach(function (f, i) { D.line(ctx, [[f * cw, ct + 4], [i < 2 ? -10 : 10, -60]], { lw: 1.6, seed: 120 + i, ink: 'rgba(46,42,58,.7)' }); });
    var pts = []; for (var k = 0; k <= 16; k++) { var a = Math.PI + k / 16 * Math.PI; pts.push([Math.cos(a) * cw, ct + Math.sin(a) * ch]); } pts.push([cw * 0.75, ct + 8]); pts.push([cw * 0.25, ct + 2]); pts.push([-cw * 0.25, ct + 2]); pts.push([-cw * 0.75, ct + 8]);
    D.shape(ctx, pts, C.red, { seed: 130, shade: C.pink, shadeFn: function (c) { c.rect(-cw * 0.33, ct - ch - 4, cw * 0.66, ch + 12); } });
    D.pencil(ctx, 0, 0, 0.85, { t: this.t, happy: this.bump > 0.2 || this.finishing, stumble: this.wob > 0 ? this.wob : 0, jump: !this.finishing });
    ctx.restore();
    rings(true);
    // Höhenmesser
    var prog = this.finishing ? 1 : clamp(this.done / this.total, 0, 1), ax = w - 12, at = Math.max(80, h * 0.2), ab = h - 30;
    D.rect(ctx, ax - 5, at, 10, ab - at, '#fff', { seed: 140, lw: 2 });
    var my = lerp(at + 8, ab - 8, prog); D.shape(ctx, [[ax - 15, my - 7], [ax - 5, my], [ax - 15, my + 7]], C.red, { seed: 141, lw: 2 });
    D.ellipse(ctx, ax, ab + 12, 10, 5, C.green, { seed: 142, lw: 2 });
    this.parts.draw(ctx);
    if (r && !r.passed && r.y > h * 0.62 && (this.qn <= 2 || r.again)) { U.hint(ctx, r.again ? 'Nochmal! Lenk in einen Ring.' : 'Lenk mit dem Finger zum richtigen Ring!', w / 2, h * 0.5, this.t, 16); U.hand(ctx, w / 2 + Math.sin(this.t * 1.6) * 60, h * 0.5 + 56, this.t); }
  };
  P.thumb = function () { this.question({ answer: 8 }, [6, 8, 9]); this.row.y = this.heroY() + 120; this.hx = this.tx = this.w * 0.45; };
  G.register({ id: 'gleiter', song: 'wolkenreise', name: 'Fallschirm-Gleiter', desc: 'Lenk durch den richtigen Ring!', input: 'choice', nChoices: 3, make: function (w, h, env) { return new Glide(w, h, env); } });
})(this);
