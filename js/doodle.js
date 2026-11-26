/* RechenFlitzer – Kritzel-Grafik: wackelige Konturen, Marker-Farben, Figuren (Bleistift-Held, Blob-Monster, Frosch). */
(function (root) {
  'use strict';
  var INK = '#2e2a3a';
  var C = { yellow: '#ffd23f', yellowD: '#e9ad1d', pink: '#ff8fab', pinkD: '#e66a8a', red: '#ef476f', blue: '#5fa8ff', blueD: '#3d7fd6',
    green: '#7bd389', greenD: '#4fae63', purple: '#b694ff', purpleD: '#8d68e0', orange: '#ffa94d', orangeD: '#e9852a', teal: '#5fd4c8',
    paper: '#fdfbf3', line: '#a9c8ef', margin: '#f08a8a', wood: '#f6c995', grey: '#cfd3dc', greyD: '#9aa1b0', white: '#ffffff', sky: '#eef6ff' };
  function hash(n) { n = (n << 13) ^ n; return 1 - ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 1073741824; }
  // jittered polygon path (stable per seed)
  function wob(ctx, pts, seed, amt, closed) {
    amt = amt == null ? 1.2 : amt;
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i][0] + hash(seed * 31 + i * 7) * amt, y = pts[i][1] + hash(seed * 17 + i * 13) * amt;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    if (closed !== false) ctx.closePath();
  }
  function shape(ctx, pts, fill, opt) {
    opt = opt || {};
    wob(ctx, pts, opt.seed || 1, opt.wob, opt.closed);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (opt.shade) { ctx.save(); ctx.clip(); ctx.fillStyle = opt.shade; ctx.beginPath(); opt.shadeFn ? opt.shadeFn(ctx) : null; ctx.fill(); ctx.restore(); wob(ctx, pts, opt.seed || 1, opt.wob, opt.closed); }
    if (opt.stroke !== false) { ctx.lineWidth = opt.lw || 3; ctx.strokeStyle = opt.ink || INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  }
  function rect(ctx, x, y, w, h, fill, opt) {
    opt = opt || {}; var seg = Math.max(2, Math.round(Math.max(w, h) / 40)), pts = [], i;
    for (i = 0; i < seg; i++) pts.push([x + w * i / seg, y]);
    for (i = 0; i < seg; i++) pts.push([x + w, y + h * i / seg]);
    for (i = 0; i < seg; i++) pts.push([x + w - w * i / seg, y + h]);
    for (i = 0; i < seg; i++) pts.push([x, y + h - h * i / seg]);
    if (opt.shadeR) { // cel-shade right side
      opt.shade = opt.shadeR; var sw = w * (opt.shadeW || 0.28);
      opt.shadeFn = function (c) { c.rect(x + w - sw, y - 5, sw + 10, h + 10); };
    }
    shape(ctx, pts, fill, opt);
  }
  function ellipse(ctx, cx, cy, rx, ry, fill, opt) {
    opt = opt || {}; var n = Math.max(12, Math.round((rx + ry) / 3)), pts = [];
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    if (opt.shadeBottom) { opt.shade = opt.shadeBottom; opt.shadeFn = function (c) { c.ellipse(cx + rx * 0.25, cy + ry * 0.35, rx, ry, 0, 0, Math.PI * 2); }; }
    shape(ctx, pts, fill, opt);
  }
  function line(ctx, pts, opt) { opt = opt || {}; shape(ctx, pts, null, { closed: false, lw: opt.lw || 3, ink: opt.ink, seed: opt.seed, wob: opt.wob }); }
  function eyes(ctx, x, y, s, look, blink) {
    [-1, 1].forEach(function (side, i) {
      var ex = x + side * 6 * s;
      if (blink) { line(ctx, [[ex - 4 * s, y], [ex + 4 * s, y]], { lw: 2.5 * Math.max(0.6, s), seed: 5 + i }); return; }
      ellipse(ctx, ex, y, 5 * s, 6.5 * s, '#fff', { lw: 2.2 * Math.max(0.6, s), seed: 3 + i, wob: 0.4 });
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + (look || 0) * 1.8 * s, y + 1 * s, 2.6 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + (look || 0) * 1.8 * s + 1 * s, y - 0.3 * s, 0.9 * s, 0, 7); ctx.fill();
    });
  }
  /* Bleistift-Held. (x,y) = Fußpunkt. pose: {t, run, jump, stumble, wave, happy} */
  function pencil(ctx, x, y, s, pose) {
    pose = pose || {}; var t = pose.t || 0, run = pose.run || 0, ph = t * 12;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (pose.stumble) ctx.rotate(Math.sin(t * 18) * 0.25 * pose.stumble);
    var bob = run ? Math.abs(Math.sin(ph)) * 3 : Math.sin(t * 3) * 1;
    // legs + sneakers
    var lA = run ? Math.sin(ph) * 9 : 0, lB = -lA;
    if (pose.jump) { lA = -6; lB = 7; }
    [[-6, lA], [6, lB]].forEach(function (l, i) {
      line(ctx, [[l[0], -22 - bob], [l[0] + l[1] * 0.6, -8], [l[0] + l[1], -4]], { lw: 3, seed: 40 + i });
      var fx = l[0] + l[1];
      shape(ctx, [[fx - 7, -1], [fx - 6, -8], [fx + 3, -9], [fx + 10, -3], [fx + 10, 0]], C.red, { seed: 50 + i, lw: 2.5 });
      line(ctx, [[fx - 6, -1], [fx + 10, -1]], { lw: 2, ink: '#fff', seed: 52 + i });
    });
    ctx.translate(0, -bob);
    // body
    rect(ctx, -13, -78, 26, 56, C.yellow, { seed: 11, shadeR: C.yellowD, shadeW: 0.3 });
    line(ctx, [[-4, -76], [-4, -24]], { lw: 1.6, seed: 12, ink: 'rgba(46,42,58,.45)' });
    line(ctx, [[4, -76], [4, -24]], { lw: 1.6, seed: 13, ink: 'rgba(46,42,58,.45)' });
    // wooden tip (bottom)
    shape(ctx, [[-13, -22], [13, -22], [5, -14], [-5, -14]], C.wood, { seed: 14, lw: 2.5 });
    // ferrule + eraser on top
    rect(ctx, -14, -88, 28, 10, C.grey, { seed: 15, lw: 2.5, shadeR: C.greyD });
    shape(ctx, [[-13, -88], [-12, -100], [-6, -104], [6, -104], [12, -100], [13, -88]], C.pink, { seed: 16, lw: 2.8 });
    // face
    eyes(ctx, 0, -60, 1, pose.look || 0.6, (Math.floor(t * 0.7) % 4 === 0) && (t * 0.7 % 1) < 0.12);
    if (pose.happy || pose.jump) { shape(ctx, [[-6, -48], [0, -42], [6, -48]], '#c94f6a', { seed: 17, lw: 2.2 }); }
    else if (pose.stumble) { ellipse(ctx, 0, -46, 3, 3.5, '#c94f6a', { lw: 2, seed: 18 }); }
    else line(ctx, [[-5, -48], [0, -45], [5, -48]], { lw: 2.4, seed: 19 });
    ellipse(ctx, -9, -51, 3, 2, 'rgba(255,120,140,.55)', { stroke: false }); ellipse(ctx, 9, -51, 3, 2, 'rgba(255,120,140,.55)', { stroke: false });
    // arms
    var aA = run ? -Math.sin(ph) * 8 : 0, up = pose.jump || pose.happy ? -20 : 0, wave = pose.wave ? Math.sin(t * 8) * 6 : 0;
    line(ctx, [[-13, -50], [-22, -42 + aA + up * 0.6], [-27, -34 + aA + up]], { lw: 3, seed: 21 });
    line(ctx, [[13, -50], [22, -42 - aA + up * 0.6 + wave], [27, -34 - aA + up + wave * 2]], { lw: 3, seed: 22 });
    ctx.fillStyle = '#fff'; [[-27, -34 + aA + up], [27, -34 - aA + up + wave * 2]].forEach(function (h, i) { ellipse(ctx, h[0], h[1], 3.6, 3.6, '#fff', { lw: 2.2, seed: 23 + i }); });
    ctx.restore();
  }
  /* Blob-Monster (x,y = Boden-Mitte) */
  function blob(ctx, x, y, r, col, colD, t, opt) {
    opt = opt || {}; t = t || 0;
    var sq = 1 + Math.sin(t * 4 + (opt.seed || 0)) * 0.05, pts = [], n = 18;
    for (var i = 0; i < n; i++) {
      var a = Math.PI + i / (n - 1) * Math.PI, rr = r * (1 + 0.06 * Math.sin(i * 2.3 + (opt.seed || 0)));
      pts.push([x + Math.cos(a) * rr / sq, y - r * 0.15 + Math.sin(a) * rr * 1.1 * sq]);
    }
    pts.push([x + r / sq, y]); pts.push([x - r / sq, y]);
    if (opt.horns) { line(ctx, [[x - r * .4, y - r * 1.15 * sq], [x - r * .55, y - r * 1.5 * sq]], { lw: 3, seed: 61 }); line(ctx, [[x + r * .4, y - r * 1.15 * sq], [x + r * .55, y - r * 1.5 * sq]], { lw: 3, seed: 62 });
      ellipse(ctx, x - r * .55, y - r * 1.55 * sq, 4, 4, colD, { lw: 2, seed: 63 }); ellipse(ctx, x + r * .55, y - r * 1.55 * sq, 4, 4, colD, { lw: 2, seed: 64 }); }
    shape(ctx, pts, col, { seed: opt.seed || 7, shade: colD, shadeFn: function (c) { c.ellipse(x + r * 0.45, y - r * 0.3, r * 0.55, r * 1.2, 0, 0, 7); } });
    var es = r / 22;
    if (opt.oneEye) { ellipse(ctx, x, y - r * 0.6, 8 * es, 9 * es, '#fff', { lw: 2.4, seed: 65 }); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x - 2 * es, y - r * .58, 3.5 * es, 0, 7); ctx.fill(); }
    else eyes(ctx, x, y - r * 0.6, es, -0.6, opt.blink);
    if (opt.tongue) { shape(ctx, [[x - 5 * es, y - r * .3], [x + 5 * es, y - r * .3], [x + 3 * es, y - r * .3 + 9 * es], [x - 3 * es, y - r * .3 + 9 * es]], C.pink, { seed: 66, lw: 2 }); }
    else if (opt.sad) line(ctx, [[x - 5 * es, y - r * .22], [x, y - r * .3], [x + 5 * es, y - r * .22]], { lw: 2.4, seed: 67 });
    else shape(ctx, [[x - 6 * es, y - r * .32], [x, y - r * .2], [x + 6 * es, y - r * .32]], '#7a2f45', { seed: 68, lw: 2.2 });
  }
  function frog(ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ellipse(ctx, 0, -16, 24, 16, C.green, { seed: 81, shadeBottom: C.greenD });
    ellipse(ctx, -11, -32, 8, 8, C.green, { seed: 82 }); ellipse(ctx, 11, -32, 8, 8, C.green, { seed: 83 });
    eyes(ctx, 0, -33, 0.85, 0.3); ctx.translate(0, 0);
    line(ctx, [[-10, -12], [0, -8], [10, -12]], { lw: 2.4, seed: 84 });
    ctx.restore();
  }
  function star(ctx, x, y, r, fill, seed) {
    var pts = []; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    shape(ctx, pts, fill || C.yellow, { seed: seed || 91, lw: 2.5 });
  }
  function cloud(ctx, x, y, s, seed) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    var pts = [], n = 22; for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; var bump = 1 + 0.18 * Math.abs(Math.sin(a * 3)); pts.push([Math.cos(a) * 46 * bump, Math.sin(a) * 18 * bump]); }
    shape(ctx, pts, '#fff', { seed: seed || 5, lw: 2.5, ink: 'rgba(46,42,58,.75)' });
    ctx.restore();
  }
  function sun(ctx, x, y, r, t) {
    for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2 + t * 0.2; line(ctx, [[x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3], [x + Math.cos(a) * r * 1.75, y + Math.sin(a) * r * 1.75]], { lw: 2.5, seed: 100 + i, ink: C.orangeD }); }
    ellipse(ctx, x, y, r, r, C.yellow, { seed: 99, ink: C.orangeD });
  }
  // lined notebook paper (cached)
  var paperCache = {};
  function paper(ctx, w, h, opt) {
    opt = opt || {}; var key = w + 'x' + h + (opt.margin === false ? 'n' : 'm') + (opt.gap || 30);
    if (!paperCache[key]) {
      var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d');
      g.fillStyle = C.paper; g.fillRect(0, 0, w, h);
      var gap = opt.gap || 30; g.strokeStyle = C.line; g.lineWidth = 1.2;
      for (var y = gap * 1.5; y < h; y += gap) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      if (opt.margin !== false) { g.strokeStyle = C.margin; g.lineWidth = 1.6; g.beginPath(); g.moveTo(Math.min(70, w * 0.1), 0); g.lineTo(Math.min(70, w * 0.1), h); g.stroke(); }
      paperCache = {}; paperCache[key] = c;
    }
    ctx.drawImage(paperCache[key], 0, 0);
  }
  root.Doodle = { C: C, INK: INK, hash: hash, shape: shape, rect: rect, ellipse: ellipse, line: line, eyes: eyes, pencil: pencil, blob: blob, frog: frog, star: star, cloud: cloud, sun: sun, paper: paper };
})(this);
