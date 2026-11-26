/* RechenFlitzer – Lehrplan-Themen (Klasse 1–4) + adaptive Aufgaben-Engine mit Wiederholung.
 * Eine Aufgabe: { parts:[...], answer:Number, key:String, topic:String, prompt?:String }
 * In parts steht '□' für die Lücke, die das Kind schreibt. Antworten bleiben kurz und schreibbar. */
(function (root) {
  'use strict';
  function ri(a, b, r) { return a + Math.floor((r || Math.random)() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); } // 250.000
  var B = '□';
  function eq(a, op, b, ans, key, extra) {
    var q = { parts: [fmt(a), op, fmt(b), '=', B], answer: ans, key: key || (a + op + b) };
    if (extra) for (var k in extra) q[k] = extra[k];
    return q;
  }
  function plus(maxSum, minSum) { var s = ri(minSum || 2, maxSum), a = Math.random() < 0.1 ? 0 : ri(1, s - 1); if (Math.random() < .5) a = s - a; return eq(a, '+', s - a, s); }
  function minus(max) { var a = ri(2, max), b = Math.random() < 0.1 ? pick([0, a]) : ri(1, a - 1); return eq(a, '−', b, a - b); }
  function crossing20(op) { // Zehnerübergang bis 20
    if (op === '+') { var a = ri(3, 9), b = ri(11 - a, 9); return eq(a, '+', b, a + b); }
    var m = ri(11, 18), s = ri(m - 9, 9); if (m - s >= 10) s = m - 9; return eq(m, '−', s, m - s);
  }
  function mult(a, b) { return eq(a, '·', b, a * b, Math.min(a, b) + '·' + Math.max(a, b)); }
  function div(a, b) { return eq(a * b, ':', a, b, (a * b) + ':' + a); }

  var T = {};
  function topic(id, klasse, name, sample, gen) { T[id] = { id: id, klasse: klasse, name: name, sample: sample, gen: gen }; }

  // ---------- Klasse 1 ----------
  topic('k1_zahlen', 1, 'Zahlen bis 20', '12, 13, □', function (L) {
    var step = L >= 3 ? pick([1, 2, -1]) : L === 2 ? pick([1, 2]) : 1, max = L === 1 ? 10 : 20;
    var start = step > 0 ? ri(0, max - 2 * step) : ri(2, max);
    var seq = [start, start + step, start + 2 * step];
    var hole = L === 1 ? 2 : ri(0, 2);
    var parts = seq.map(function (v, i) { return i === hole ? B : String(v); });
    return { parts: [parts[0], ',', parts[1], ',', parts[2]], answer: seq[hole],
      prompt: 'Welche Zahl fehlt?', key: 'z' + seq.join(',') };
  });
  topic('k1_plus10', 1, 'Plus bis 10', '3 + 4', function (L) { return plus(L === 1 ? 6 : 10); });
  topic('k1_minus10', 1, 'Minus bis 10', '8 − 3', function (L) { return minus(L === 1 ? 6 : 10); });
  topic('k1_zerlegen', 1, 'Zerlegen', '6 + □ = 10', function (L) {
    var n = L === 1 ? ri(3, 6) : L === 2 ? ri(5, 10) : 10, a = ri(0, n);
    return { parts: [String(a), '+', B, '=', String(n)], answer: n - a, key: a + '+?=' + n };
  });
  topic('k1_plus20', 1, 'Plus bis 20', '8 + 7', function (L) {
    if (L === 1 || Math.random() < 0.3) { var a = ri(10, 18), b = ri(0, 19 - a); return eq(a, '+', b, a + b); } // 13 + 4
    return crossing20('+');
  });
  topic('k1_minus20', 1, 'Minus bis 20', '15 − 7', function (L) {
    if (L === 1 || Math.random() < 0.3) { var a = ri(11, 19), b = ri(0, a - 10); return eq(a, '−', b, a - b); }
    return crossing20('-');
  });
  topic('k1_doppelt', 1, 'Verdoppeln & Halbieren', 'Doppelt 7', function (L) {
    var n = ri(1, L === 1 ? 5 : 10);
    if (Math.random() < 0.5) return { parts: [String(n), '+', String(n), '=', B], answer: 2 * n, key: 'd' + n, prompt: 'Verdopple!' };
    return { parts: ['Hälfte von', String(2 * n), '=', B], answer: n, key: 'h' + 2 * n, prompt: 'Halbiere!' };
  });

  // ---------- Klasse 2 ----------
  topic('k2_plus100', 2, 'Plus bis 100', '38 + 7', function (L) {
    var t = L === 1 ? pick(['ze', 'zz']) : L === 2 ? pick(['ue', 'zz', 'ue']) : pick(['ue', 'zeze']);
    if (t === 'zz') { var a = ri(1, 8) * 10, b = ri(1, 9 - a / 10) * 10; return eq(a, '+', b, a + b); }
    if (t === 'ze') { var x = ri(1, 8) * 10 + ri(0, 5), y = ri(1, 9 - x % 10); return eq(x, '+', y, x + y); }
    if (t === 'ue') { var p = ri(1, 8) * 10 + ri(3, 9), q = ri(11 - p % 10, 9); if (p + q > 100) p -= 10; return eq(p, '+', q, p + q); }
    var m = ri(12, 59), n = ri(11, 99 - m); return eq(m, '+', n, m + n);
  });
  topic('k2_minus100', 2, 'Minus bis 100', '52 − 6', function (L) {
    var t = L === 1 ? pick(['zz', 'ze']) : L === 2 ? pick(['ue', 'zz', 'ue']) : pick(['ue', 'zeze']);
    if (t === 'zz') { var a = ri(2, 10) * 10, b = ri(1, a / 10 - 1) * 10; return eq(a, '−', b, a - b); }
    if (t === 'ze') { var x = ri(2, 9) * 10 + ri(4, 9), y = ri(1, x % 10); return eq(x, '−', y, x - y); }
    if (t === 'ue') { var p = ri(2, 9) * 10 + ri(0, 6), q = ri(p % 10 + 1, 9); return eq(p, '−', q, p - q); }
    var m = ri(40, 99), n = ri(11, m - 10); return eq(m, '−', n, m - n);
  });
  topic('k2_ergaenzen', 2, 'Ergänzen bis 100', '64 + □ = 100', function (L) {
    var a = L === 1 ? ri(1, 9) * 10 : ri(11, 95);
    return { parts: [String(a), '+', B, '=', '100'], answer: 100 - a, key: a + '+?=100' };
  });
  topic('k2_kern', 2, 'Kernaufgaben 1·1', '5 · 6', function (L) {
    var a = pick(L === 1 ? [1, 2, 10] : [1, 2, 5, 10]), b = ri(1, 10);
    return Math.random() < 0.5 ? mult(a, b) : mult(b, a);
  });
  topic('k2_1x1', 2, 'Einmaleins (alle Reihen)', '7 · 8', function (L) {
    var a = ri(L === 1 ? 1 : 2, 10), b = ri(L === 3 ? 3 : 1, 10); return mult(a, b);
  });
  topic('k2_geteilt', 2, 'Geteilt im 1·1', '42 : 6', function (L) {
    var a = ri(L === 1 ? 2 : 2, L === 1 ? 5 : 10), b = ri(1, 10); if (L === 1 && Math.random() < .5) a = pick([2, 5, 10]); return div(a, b);
  });

  // ---------- Klasse 3 ----------
  topic('k3_zahlen', 3, 'Zahlen bis 1000', '300 + 40 + 5', function (L) {
    if (Math.random() < 0.5) { var h = ri(1, 9), z = ri(0, 9), e = ri(0, 9);
      var parts = [h * 100 + '', '+', z * 10 + '', '+', e + '', '=', B];
      if (L >= 2 && Math.random() < .5) parts = [e + '', '+', h * 100 + '', '+', z * 10 + '', '=', B];
      return { parts: parts, answer: h * 100 + z * 10 + e, key: 'st' + h + z + e, prompt: 'Stellenwerte' }; }
    var step = pick(L === 1 ? [10, 100] : [10, 100, 50, 25]), s = ri(1, Math.floor((1000 - 3 * step) / step)) * step + (step === 10 && L > 1 ? ri(1, 9) * 0 : 0);
    var seq = [s, s + step, s + 2 * step];
    return { parts: [String(seq[0]), ',', String(seq[1]), ',', B], answer: seq[2], key: 'zr' + seq.join(','), prompt: 'Wie geht die Reihe weiter?', sep: true };
  });
  topic('k3_plusminus', 3, 'Plus & Minus bis 1000', '450 + 300', function (L) {
    var t = L === 1 ? pick(['hh', 'hz']) : L === 2 ? pick(['hz', 'hze', 'ue']) : pick(['ue', 'hzhz']);
    var minusOp = Math.random() < 0.5, a, b;
    if (t === 'hh') { a = ri(1, 8) * 100; b = ri(1, 9 - a / 100) * 100; }
    else if (t === 'hz') { a = ri(1, 8) * 100 + ri(1, 5) * 10; b = ri(1, 4) * 10; }
    else if (t === 'hze') { a = ri(100, 880); b = ri(1, 9) * (Math.random() < .5 ? 100 : 1); if (a + b > 999) a -= 100; }
    else if (t === 'ue') { a = ri(1, 8) * 100 + ri(3, 9) * 10 + ri(0, 9) * (L > 2 ? 1 : 0); b = ri(2, 9) * 10; }
    else { a = ri(110, 600); b = ri(110, 380); }
    if (a + b > 1000) b = 1000 - a;
    if (minusOp) return eq(a + b, '−', b, a);
    return eq(a, '+', b, a + b);
  });
  topic('k3_1x1mix', 3, 'Einmaleins vermischt', '□ · 7 = 42', function (L) {
    var a = ri(2, 10), b = ri(2, 10), r = Math.random();
    if (r < 0.4) return mult(a, b);
    if (r < 0.7) return div(a, b);
    return { parts: [B, '·', String(a), '=', String(a * b)], answer: b, key: '?·' + a + '=' + a * b };
  });
  topic('k3_rest', 3, 'Geteilt mit Rest', '23 : 5 = 4 R □', function (L) {
    var d = ri(L === 1 ? 2 : 3, L === 1 ? 5 : 9), q = ri(1, L === 3 ? 10 : 9), r = ri(1, d - 1), n = d * q + r;
    if (Math.random() < 0.5) return { parts: [n + ' : ' + d, '=', String(q), 'Rest', B], answer: r, key: n + ':' + d + 'R', prompt: 'Wie groß ist der Rest?' };
    return { parts: [n + ' : ' + d, '=', B, 'Rest', String(r)], answer: q, key: n + ':' + d + 'Q' };
  });
  topic('k3_zehner', 3, 'Zehner-Einmaleins', '30 · 4', function (L) {
    var a = ri(2, 9), b = ri(2, 9), r = Math.random();
    if (r < 0.5) return Math.random() < .5 ? eq(a * 10, '·', b, a * b * 10, a * 10 + '·' + b) : eq(b, '·', a * 10, a * b * 10, a * 10 + '·' + b);
    return eq(a * b * 10, ':', b, a * 10, a * b * 10 + ':' + b);
  });

  // ---------- Klasse 4 ----------
  topic('k4_million', 4, 'Rechnen bis 1 Million', '300.000 + 200.000', function (L) {
    var u = pick(L === 1 ? [100000, 10000] : [100000, 10000, 1000]), t = pick(['plus', 'minus', 'erg']);
    var a = ri(1, 8) * u, b = ri(1, 9) * u;
    if (L >= 2 && u >= 10000) { a += ri(1, 9) * (u / 10); }
    if (t === 'erg' && u === 100000) { var x = ri(1, 9) * 100000 + (L > 1 ? pick([0, 50000]) : 0); return { parts: [fmt(x), '+', B, '=', '1.000.000'], answer: 1000000 - x, key: fmt(x) + '+?=1M' }; }
    if (t === 'minus') { if (a < b) { var tmp = a; a = b; b = tmp; } if (a === b) a += u; return eq(a, '−', b, a - b); }
    if (a + b >= 1000000) b = 1000000 - a - u;
    if (b <= 0) { a = 4 * u; b = 3 * u; }
    return eq(a, '+', b, a + b);
  });
  topic('k4_rund1x1', 4, 'Großes Einmaleins rund', '60 · 70', function (L) {
    var a = ri(2, 9), b = ri(2, 9), r = Math.random();
    if (r < 0.35) return eq(a * 100, '·', b, a * b * 100, a * 100 + '·' + b);
    if (r < 0.6) return eq(a * 10, '·', b * 10, a * b * 100, a * 10 + '·' + b * 10);
    if (r < 0.8) return eq(a * b * 100, ':', b, a * 100, a * b * 100 + ':' + b);
    return eq(a * 1000, '·', b, a * b * 1000, a * 1000 + '·' + b);
  });
  topic('k4_halbschriftlich', 4, 'Mal & Geteilt (halbschriftlich)', '6 · 34', function (L) {
    var r = Math.random();
    if (r < 0.5) { var a = ri(2, L === 1 ? 5 : 9), b = ri(11, L === 1 ? 25 : L === 2 ? 49 : 99); return eq(a, '·', b, a * b, a + '·' + b); }
    var d = ri(2, L === 1 ? 5 : 9), q = ri(11, L === 1 ? 30 : 99); return eq(d * q, ':', d, q, d * q + ':' + d);
  });
  topic('k4_runden', 4, 'Zahlen runden', '3.478 ≈ □ (H)', function (L) {
    var cfg = pick(L === 1 ? [[10, 'Zehner', 1000], [100, 'Hunderter', 10000]] : [[100, 'Hunderter', 10000], [1000, 'Tausender', 100000], [10, 'Zehner', 10000]]);
    var n = ri(cfg[0] + 1, cfg[2] - 1); if (n % cfg[0] === 0) n += 3;
    var ans = Math.round(n / cfg[0]) * cfg[0];
    return { parts: [fmt(n), '≈', B], answer: ans, key: 'r' + n + '/' + cfg[0], prompt: 'Runde auf ' + cfg[1] + '!' };
  });

  var CLASS_NAMES = { 1: 'Klasse 1', 2: 'Klasse 2', 3: 'Klasse 3', 4: 'Klasse 4' };
  function topicsFor(k) { return Object.keys(T).map(function (id) { return T[id]; }).filter(function (t) { return t.klasse === k; }); }

  /* Engine: wählt Aufgaben, passt Level (1–3) pro Thema an, wiederholt Fehler (Leitner-Boxen). */
  function Engine(state, klasse, topicIds) {
    this.s = state; // persistent object: { levels:{}, hist:{}, facts:{} , n:0 }
    this.s.levels = this.s.levels || {}; this.s.hist = this.s.hist || {}; this.s.facts = this.s.facts || {}; this.s.n = this.s.n || 0;
    this.k = klasse; this.ids = topicIds.length ? topicIds : topicsFor(klasse).map(function (t) { return t.id; });
    this.recent = []; this.queue = []; // in-session retries: {q, at}
    this.count = 0;
  }
  Engine.prototype.level = function (id) { return this.s.levels[id] || 1; };
  Engine.prototype.next = function () {
    this.count++; this.s.n++;
    var self = this;
    // 1) in-session retry of a missed fact (2–4 questions later)
    for (var i = 0; i < this.queue.length; i++) if (this.queue[i].at <= this.count) { var r = this.queue.splice(i, 1)[0]; return this._stamp(r.q, true); }
    // 2) spaced repetition from earlier sessions
    if (Math.random() < 0.25) {
      var due = Object.keys(this.s.facts).map(function (k) { return self.s.facts[k]; })
        .filter(function (f) { return self.ids.indexOf(f.q.topic) >= 0 && f.box < 3 && f.due <= self.s.n; });
      if (due.length) { var f = pick(due); return this._stamp(JSON.parse(JSON.stringify(f.q)), true); }
    }
    // 3) fresh question, avoid recent repeats
    var q, tries = 0;
    do { var id = pick(this.ids); q = T[id].gen(this.level(id)); q.topic = id; tries++; }
    while (this.recent.indexOf(q.key) >= 0 && tries < 12);
    return this._stamp(q, false);
  };
  Engine.prototype._stamp = function (q, review) { q.review = review; this.recent.push(q.key); if (this.recent.length > 8) this.recent.shift(); return q; };
  Engine.prototype.record = function (q, correct, ms) {
    var h = this.s.hist[q.topic] = this.s.hist[q.topic] || [];
    h.push(correct ? (ms < 6000 ? 2 : 1) : 0); if (h.length > 10) h.shift();
    var lv = this.level(q.topic);
    if (h.length >= 6) {
      var acc = h.filter(function (v) { return v > 0; }).length / h.length, fast = h.filter(function (v) { return v === 2; }).length / h.length;
      if (acc >= 0.85 && fast >= 0.6 && lv < 3) { this.s.levels[q.topic] = lv + 1; this.s.hist[q.topic] = []; }
      else if (acc < 0.6 && lv > 1) { this.s.levels[q.topic] = lv - 1; this.s.hist[q.topic] = []; }
    }
    var f = this.s.facts[q.key];
    if (!correct) {
      this.s.facts[q.key] = { q: strip(q), box: 0, due: this.s.n + 6, wrong: ((f && f.wrong) || 0) + 1 };
      if (!q.review || this.queue.length < 3) this.queue.push({ q: strip(q), at: this.count + 2 + Math.floor(Math.random() * 3) });
    } else if (f) {
      f.box++; f.due = this.s.n + [6, 20, 60, 150][Math.min(f.box, 3)];
      if (f.box >= 4) delete this.s.facts[q.key];
    }
  };
  function strip(q) { var c = JSON.parse(JSON.stringify(q)); delete c.review; return c; }

  var api = { topics: T, topicsFor: topicsFor, Engine: Engine, CLASS_NAMES: CLASS_NAMES, fmt: fmt, BLANK: B };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Questions = api;
})(this);
