/* RechenFlitzer – offline handwriting digit recognizer (plain JS, no dependencies).
 * Small CNN trained on MNIST + augmentation (see train/), int8 weights in model/digits.bin.
 * Pipeline: strokes -> segment into digits (horizontal gaps) -> rasterize MNIST-style 28x28
 * (20px box, centre of mass centred) -> CNN -> probabilities. Works in browser and Node. */
(function (root) {
  'use strict';
  var W = null; // weights by name -> Float32Array

  function loadWeights(buf, meta) {
    var bytes = new Int8Array(buf); W = {};
    meta.forEach(function (m) {
      var a = new Float32Array(m.len);
      for (var i = 0; i < m.len; i++) a[i] = bytes[m.offset + i] * m.scale;
      W[m.name] = a;
    });
  }

  // conv 3x3 pad 1 + relu, then 2x2 maxpool (floor)
  function convReluPool(inp, C, H, Wd, w, b, O) {
    var out = new Float32Array(O * H * Wd), y, x, o, c, ky, kx;
    for (o = 0; o < O; o++) {
      var bo = b[o];
      for (y = 0; y < H; y++) for (x = 0; x < Wd; x++) {
        var s = bo;
        for (c = 0; c < C; c++) {
          var ib = c * H * Wd, wb = (o * C + c) * 9;
          for (ky = -1; ky <= 1; ky++) {
            var yy = y + ky; if (yy < 0 || yy >= H) continue;
            for (kx = -1; kx <= 1; kx++) {
              var xx = x + kx; if (xx < 0 || xx >= Wd) continue;
              s += inp[ib + yy * Wd + xx] * w[wb + (ky + 1) * 3 + (kx + 1)];
            }
          }
        }
        out[o * H * Wd + y * Wd + x] = s > 0 ? s : 0;
      }
    }
    var H2 = H >> 1, W2 = Wd >> 1, p = new Float32Array(O * H2 * W2);
    for (o = 0; o < O; o++) for (y = 0; y < H2; y++) for (x = 0; x < W2; x++) {
      var i0 = o * H * Wd + 2 * y * Wd + 2 * x;
      p[o * H2 * W2 + y * W2 + x] = Math.max(out[i0], out[i0 + 1], out[i0 + Wd], out[i0 + Wd + 1]);
    }
    return p;
  }
  function dense(inp, w, b, O, relu) {
    var N = inp.length, out = new Float32Array(O);
    for (var o = 0; o < O; o++) {
      var s = b[o], wb = o * N;
      for (var i = 0; i < N; i++) s += inp[i] * w[wb + i];
      out[o] = relu && s < 0 ? 0 : s;
    }
    return out;
  }
  function predict(img) { // img Float32Array(784), 0..1
    var x = convReluPool(img, 1, 28, 28, W['c1.weight'], W['c1.bias'], 16);
    x = convReluPool(x, 16, 14, 14, W['c2.weight'], W['c2.bias'], 32);
    x = convReluPool(x, 32, 7, 7, W['c3.weight'], W['c3.bias'], 64);
    x = dense(x, W['f1.weight'], W['f1.bias'], 128, true);
    x = dense(x, W['f2.weight'], W['f2.bias'], 10, false);
    var m = -1e9, i, sum = 0, p = new Array(10);
    for (i = 0; i < 10; i++) m = Math.max(m, x[i]);
    for (i = 0; i < 10; i++) { p[i] = Math.exp(x[i] - m); sum += p[i]; }
    for (i = 0; i < 10; i++) p[i] /= sum;
    return p;
  }

  function bbox(strokes) {
    var b = { minX: 1e9, minY: 1e9, maxX: -1e9, maxY: -1e9 };
    strokes.forEach(function (s) { s.forEach(function (p) {
      if (p.x < b.minX) b.minX = p.x; if (p.x > b.maxX) b.maxX = p.x;
      if (p.y < b.minY) b.minY = p.y; if (p.y > b.maxY) b.maxY = p.y;
    }); });
    return b;
  }

  // Rasterize a group of strokes to a 28x28 MNIST-like image.
  function rasterize(strokes, opts) {
    opts = opts || {};
    var R = opts.radius || 1.15, soft = 0.9;
    var b = bbox(strokes), w = b.maxX - b.minX, h = b.maxY - b.minY;
    var big = Math.max(w, h, 1e-3), s = 20 / big;
    // tiny marks (dots) shouldn't be blown up to full size
    if (opts.refH && big < opts.refH * 0.18) s = 20 / (opts.refH * 0.6);
    var segs = [];
    function seg(ox, oy) {
      segs = [];
      strokes.forEach(function (st) {
        var pts = st.map(function (p) { return { x: (p.x - b.minX) * s + ox, y: (p.y - b.minY) * s + oy }; });
        if (pts.length === 1) pts.push({ x: pts[0].x + 0.01, y: pts[0].y });
        for (var i = 1; i < pts.length; i++) segs.push([pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y]);
      });
    }
    function draw() {
      var img = new Float32Array(784);
      for (var k = 0; k < segs.length; k++) {
        var g = segs[k], ax = g[0], ay = g[1], bx = g[2], by = g[3], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-9;
        var x0 = Math.max(0, Math.floor(Math.min(ax, bx) - R - soft - 1)), x1 = Math.min(27, Math.ceil(Math.max(ax, bx) + R + soft + 1));
        var y0 = Math.max(0, Math.floor(Math.min(ay, by) - R - soft - 1)), y1 = Math.min(27, Math.ceil(Math.max(ay, by) + R + soft + 1));
        for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
          var px = x + 0.5, py = y + 0.5, t = ((px - ax) * dx + (py - ay) * dy) / L;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          var ex = ax + t * dx - px, ey = ay + t * dy - py, d = Math.sqrt(ex * ex + ey * ey);
          var v = d <= R ? 1 : d >= R + soft ? 0 : 1 - (d - R) / soft;
          if (v > img[y * 28 + x]) img[y * 28 + x] = v;
        }
      }
      return img;
    }
    seg(14 - w * s / 2, 14 - h * s / 2);
    var img = draw(), mx = 0, my = 0, m = 0;
    for (var y = 0; y < 28; y++) for (var x = 0; x < 28; x++) { var v = img[y * 28 + x]; m += v; mx += v * (x + 0.5); my += v * (y + 0.5); }
    if (m > 0) {
      var cx = mx / m, cy = my / m;
      seg(14 - w * s / 2 + (14 - cx), 14 - h * s / 2 + (14 - cy));
      img = draw();
    }
    return img;
  }

  // Split strokes into digit groups using horizontal gaps / overlap.
  function segment(strokes) {
    var items = strokes.filter(function (s) { return s.length; }).map(function (s, i) {
      var b = bbox([s]); return { strokes: [s], minX: b.minX, maxX: b.maxX, minY: b.minY, maxY: b.maxY, t: i };
    });
    if (!items.length) return [];
    var H = Math.max.apply(null, items.map(function (it) { return it.maxY - it.minY; })) || 1;
    items.sort(function (a, b) { return (a.minX + a.maxX) - (b.minX + b.maxX); });
    var groups = [];
    function overlap(a, b) { return Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX); }
    function near(a, b) { // smallest distance between the points of two stroke sets
      var m = 1e9; a.strokes.forEach(function (sa) { b.strokes.forEach(function (sb) {
        for (var i = 0; i < sa.length; i += 2) for (var j = 0; j < sb.length; j += 2) {
          var dx = sa[i].x - sb[j].x, dy = sa[i].y - sb[j].y, d = dx * dx + dy * dy; if (d < m) m = d; } }); });
      return Math.sqrt(m);
    }
    function small(it) { return Math.max(it.maxX - it.minX, it.maxY - it.minY) < 0.45 * H; }
    items.forEach(function (it) {
      var best = null, bestScore = -1e9;
      groups.forEach(function (g) {
        var ov = overlap(g, it), minw = Math.max(Math.min(g.maxX - g.minX, it.maxX - it.minX), 0.12 * H);
        var ok = ov > 0.3 * minw || (small(it) && ov > -0.06 * H) || (small(g) && ov > -0.06 * H && g.strokes.length === 1 && (g.maxY - g.minY) < 0.3 * H);
        if (!ok && ov > -0.06 * H && Math.min(g.maxX - g.minX, it.maxX - it.minX) < 0.25 * H && near(g, it) < 0.07 * H) ok = true;
        if (ok && ov / minw > bestScore) { bestScore = ov / minw; best = g; }
      });
      if (best) {
        best.strokes = best.strokes.concat(it.strokes);
        best.minX = Math.min(best.minX, it.minX); best.maxX = Math.max(best.maxX, it.maxX);
        best.minY = Math.min(best.minY, it.minY); best.maxY = Math.max(best.maxY, it.maxY);
      } else groups.push({ strokes: it.strokes.slice(), minX: it.minX, maxX: it.maxX, minY: it.minY, maxY: it.maxY });
    });
    groups.sort(function (a, b) { return a.minX - b.minX; });
    return groups.map(function (g) { g.refH = H; return g; });
  }

  function recognize(strokes) {
    if (!W) return null;
    var groups = segment(strokes);
    var digits = groups.map(function (g) {
      var p = predict(rasterize(g.strokes, { refH: g.refH }));
      var order = p.map(function (v, i) { return i; }).sort(function (a, b) { return p[b] - p[a]; });
      return { probs: p, best: order[0], second: order[1], conf: p[order[0]], box: g };
    });
    return { digits: digits, text: digits.map(function (d) { return d.best; }).join('') };
  }

  // Lenient match for kids: accept the expected answer if every digit is the top guess,
  // or the clear runner-up (>= 0.25) when the model is unsure.
  function matches(result, expected) {
    var e = String(expected);
    if (!result || result.digits.length !== e.length) return false;
    for (var i = 0; i < e.length; i++) {
      var d = result.digits[i], want = +e[i];
      if (d.best === want) continue;
      if (d.second === want && d.probs[want] >= 0.25) continue;
      return false;
    }
    return true;
  }

  var api = { loadWeights: loadWeights, predict: predict, rasterize: rasterize, segment: segment, recognize: recognize, matches: matches, ready: function () { return !!W; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Recognizer = api;
})(this);
