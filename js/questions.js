/* RechenFlitzer – Lehrplan-Themen (Klasse 1–4) + adaptive Aufgaben-Engine mit Wiederholung.
 * Orientiert an LehrplanPLUS Bayern (Jgst. 1/2 und 3/4), KMK-Bildungsstandards Primarbereich
 * und typischen Schulbuch-Abfolgen. Stufe 1 = Schuljahresanfang, 2 = Mitte, 3 = Ende.
 * Eine Aufgabe: { parts:[...], answer:Number, key:String, topic:String, prompt?:String }; '□' = Lücke. */
(function (root) {
  'use strict';
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  var B = '□';
  function eq(a, op, b, ans, key, extra) {
    var q = { parts: [fmt(a), op, fmt(b), '=', B], answer: ans, key: key || (a + op + b) };
    if (extra) for (var k in extra) q[k] = extra[k];
    return q;
  }
  function add(a, b) { return eq(a, '+', b, a + b); }
  function sub(a, b) { return eq(a, '−', b, a - b); }
  function mult(a, b) { return eq(a, '·', b, a * b, Math.min(a, b) + '·' + Math.max(a, b)); }
  function div(a, b) { return eq(a * b, ':', a, b, (a * b) + ':' + a); } // (a·b) : a = b
  function swap(a, b) { return Math.random() < 0.5 ? [a, b] : [b, a]; }

  var T = {};
  // from = ab welcher Phase (1 Anfang, 2 Mitte, 3 Ende) das Thema im Mix vorkommt
  function topic(id, klasse, name, sample, from, gen) { T[id] = { id: id, klasse: klasse, name: name, sample: sample, from: from, gen: gen }; }

  // ================= Klasse 1: Zahlenraum bis 20 =================
  topic('k1_zahlen', 1, 'Zahlen bis 20', '5, 6, □', 1, function (L) {
    var max = L === 1 ? 10 : 20, step = L === 3 ? pick([1, 2, -1]) : 1;
    var start = step > 0 ? ri(0, max - 2 * step) : ri(2, max);
    var seq = [start, start + step, start + 2 * step], hole = L === 1 ? 2 : ri(0, 2);
    var p = seq.map(function (v, i) { return i === hole ? B : String(v); });
    return { parts: [p[0], ',', p[1], ',', p[2]], answer: seq[hole], prompt: 'Welche Zahl fehlt?', key: 'z' + seq.join(',') };
  });
  topic('k1_plus10', 1, 'Plus bis 10', '3 + 4', 1, function (L) {
    var s = ri(2, L === 1 ? 6 : 10), a = ri(1, s - 1);
    if (L === 3 && Math.random() < 0.35) return { parts: [String(a), '+', B, '=', String(s)], answer: s - a, key: a + '+?=' + s };
    return add(a, s - a);
  });
  topic('k1_minus10', 1, 'Minus bis 10', '8 − 3', 1, function (L) {
    var a = ri(2, L === 1 ? 6 : 10), b = ri(1, a - (L === 3 ? 0 : 1)); return sub(a, b);
  });
  topic('k1_zerlegen', 1, 'Zerlegen', '6 + □ = 10', 1, function (L) {
    var n = L === 1 ? 5 : L === 2 ? ri(6, 10) : 10, a = ri(1, n - 1);
    return { parts: [String(a), '+', B, '=', String(n)], answer: n - a, key: a + '+?=' + n, prompt: L === 3 ? 'Zehnerfreunde' : 'Zerlege!' };
  });
  topic('k1_doppelt', 1, 'Verdoppeln & Halbieren', '7 + 7', 2, function (L) {
    var n = ri(1, L === 1 ? 5 : 10);
    if (L === 1 || Math.random() < 0.6) return { parts: [String(n), '+', String(n), '=', B], answer: 2 * n, key: 'd' + n, prompt: 'Verdopple!' };
    return { parts: ['Hälfte von', String(2 * n), '=', B], answer: n, key: 'h' + 2 * n, prompt: 'Halbiere!' };
  });
  topic('k1_plus20', 1, 'Plus bis 20', '8 + 7', 2, function (L) {
    if (L === 1) { var e = ri(0, 8); return Math.random() < 0.4 ? eq(10, '+', e, 10 + e) : add(10 + e, ri(1, 9 - e)); } // 13 + 4, ohne Übergang
    if (L === 2) { var a = pick([9, 9, 8]), b = ri(11 - a, 9); var ab = swap(a, b); return add(ab[0], ab[1]); }     // 9 + 5, 8 + 6
    var x = ri(3, 9), y = ri(Math.max(2, 11 - x), 9); return add(x, y);
  });
  topic('k1_minus20', 1, 'Minus bis 20', '15 − 7', 2, function (L) {
    if (L === 1) { var m = ri(11, 19); return Math.random() < 0.3 ? sub(m, m - 10) : sub(m, ri(1, m - 10)); }    // 17 − 4, 17 − 7
    if (L === 2) { var n = ri(11, 14), s = ri(n - 9, Math.min(9, n - 10 + 3)); if (n - s >= 10) s = n - 9; return sub(n, s); } // 12 − 3
    var p = ri(11, 18), q = ri(p - 9, 9); if (p - q >= 10) q = p - 9; return sub(p, q);
  });

  // ================= Klasse 2: Zahlenraum bis 100, Einmaleins-Kernaufgaben =================
  topic('k2_wdh20', 2, 'Plus & Minus bis 20', '8 + 5', 1, function (L) {
    var a = ri(4, 9), b = ri(11 - a, 9);
    return Math.random() < 0.5 ? add(a, b) : sub(a + b, b);
  });
  topic('k2_zehner', 2, 'Rechnen mit Zehnern', '30 + 40', 1, function (L) {
    if (L === 1) { var a = ri(1, 8), b = ri(1, 9 - a); return Math.random() < .5 ? add(a * 10, b * 10) : sub((a + b) * 10, b * 10); } // 30 + 40, 70 − 20
    if (L === 2) { var z = ri(1, 9) * 10, e = ri(1, 9); return Math.random() < .5 ? add(z, e) : sub(z + e, e); }                 // 40 + 6, 46 − 6
    var x = ri(1, 7) * 10 + ri(1, 9), t = ri(1, 9 - Math.floor(x / 10)) * 10; return Math.random() < .5 ? add(x, t) : sub(x + t, t); // 34 + 20
  });
  topic('k2_plus100', 2, 'Plus bis 100', '34 + 5', 1, function (L) {
    if (L === 1) { var a = ri(1, 8) * 10 + ri(1, 5), b = ri(1, 9 - a % 10); return add(a, b); }                    // 34 + 5 (ohne Übergang)
    if (L === 2) { var c = ri(1, 6) * 10 + ri(1, 5), d = ri(1, 8 - Math.floor(c / 10)) * 10 + ri(1, 9 - c % 10); return add(c, d); } // 34 + 25 (ohne Übergang)
    if (Math.random() < 0.5) { var p = ri(1, 8) * 10 + ri(4, 9), q = ri(11 - p % 10, 9); if (p + q > 100) p -= 10; return add(p, q); } // 38 + 7
    var m = ri(12, 59), n = ri(11, 89 - m); return add(m, n);                                                    // 47 + 25
  });
  topic('k2_minus100', 2, 'Minus bis 100', '47 − 5', 1, function (L) {
    if (L === 1) { var a = ri(2, 9) * 10 + ri(3, 9), b = ri(1, a % 10); return sub(a, b); }                       // 47 − 5
    if (L === 2) { var c = ri(3, 9) * 10 + ri(3, 9), d = ri(1, Math.floor(c / 10) - 1) * 10 + ri(1, c % 10); return sub(c, d); } // 68 − 25
    if (Math.random() < 0.5) { var p = ri(2, 9) * 10 + ri(0, 6), q = ri(p % 10 + 1, 9); return sub(p, q); }         // 52 − 6
    var m = ri(40, 99), n = ri(11, m - 10); if (m % 10 >= n % 10) n = n - n % 10 + Math.min(9, m % 10 + 1); if (n >= m) n = m - 11; return sub(m, n);
  });
  topic('k2_ergaenzen', 2, 'Ergänzen', '34 + □ = 40', 2, function (L) {
    if (L === 1) { var z = ri(1, 9) * 10, a = z - ri(1, 9); return { parts: [String(a), '+', B, '=', String(z)], answer: z - a, key: a + '+?=' + z, prompt: 'Bis zum nächsten Zehner' }; }
    var x = L === 2 ? ri(1, 9) * 10 : ri(11, 95); if (x % 10 === 0 && L === 3) x += ri(1, 9);
    return { parts: [String(x), '+', B, '=', '100'], answer: 100 - x, key: x + '+?=100', prompt: 'Ergänze bis 100' };
  });
  topic('k2_mal', 2, 'Malaufgaben 2er, 5er, 10er', '5 · 4', 2, function (L) {
    var rows = L === 1 ? [2, 10] : L === 2 ? [2, 5, 10] : [1, 2, 5, 10], r = pick(rows), n = ri(L === 3 ? 0 : 1, 10);
    var ab = Math.random() < (L === 1 ? 0.2 : 0.5) ? [n, r] : [r, n]; return mult(ab[0], ab[1]);
  });
  topic('k2_kern', 2, 'Kernaufgaben & Quadrate', '6 · 6', 3, function (L) {
    var r = Math.random();
    if (r < 0.35 || L === 1) { var s = ri(1, 10); return eq(s, '·', s, s * s, s + '·' + s); }                     // Quadratsätze
    if (r < 0.7) { var a = pick([1, 2, 5, 10]), b = ri(1, 10); var ab = swap(a, b); return mult(ab[0], ab[1]); }
    var k = pick([2, 5, 10]), x = ri(3, 9), y = k === 10 ? 9 : k + pick([-1, 1]);                                  // Nachbaraufgaben: 9 · 8, 4 · 6
    if (L === 2) y = k === 10 ? 9 : k; return mult(y, x);
  });
  topic('k2_geteilt', 2, 'Geteilt (2er, 5er, 10er)', '35 : 5', 3, function (L) {
    var a = pick(L === 1 ? [2, 10] : L === 2 ? [2, 5, 10] : [2, 5, 10, 3, 4]), b = ri(1, 10); return div(a, b);
  });

  // ================= Klasse 3: Zahlenraum bis 1000, ganzes Einmaleins =================
  topic('k3_1x1', 3, 'Einmaleins (alle Reihen)', '7 · 8', 1, function (L) {
    var rows = L === 1 ? [2, 3, 4, 5, 10] : [2, 3, 4, 5, 6, 7, 8, 9, 10], a = pick(rows), b = ri(L === 1 ? 1 : 2, 10);
    if (L === 3 && Math.random() < 0.35) return { parts: [B, '·', String(a), '=', String(a * b)], answer: b, key: '?·' + a + '=' + a * b };
    var ab = swap(a, b); return mult(ab[0], ab[1]);
  });
  topic('k3_geteilt', 3, 'Geteilt im 1·1', '42 : 6', 1, function (L) {
    var a = pick(L === 1 ? [2, 3, 4, 5, 10] : [3, 4, 6, 7, 8, 9]), b = ri(L === 1 ? 1 : 2, 10); return div(a, b);
  });
  topic('k3_zahlen', 3, 'Zahlen bis 1000', '300 + 40 + 5', 1, function (L) {
    if (Math.random() < 0.5) { var h = ri(1, 9), z = ri(0, 9), e = ri(0, 9);
      var parts = [h * 100 + '', '+', z * 10 + '', '+', e + '', '=', B];
      if (L === 3) parts = [e + '', '+', h * 100 + '', '+', z * 10 + '', '=', B];
      return { parts: parts, answer: h * 100 + z * 10 + e, key: 'st' + h + z + e, prompt: 'Stellenwerte' }; }
    var step = pick(L === 1 ? [100, 10] : L === 2 ? [10, 50, 100] : [10, 25, 50, -10, -100]);
    var a = Math.abs(step), s = step > 0 ? ri(1, Math.floor((1000 - 3 * a) / a)) * a : ri(3, Math.floor(1000 / a)) * a;
    if (a === 10 && L > 1) s += ri(1, 9) * 0;
    var seq = [s, s + step, s + 2 * step];
    return { parts: [String(seq[0]), ',', String(seq[1]), ',', B], answer: seq[2], key: 'zr' + seq.join(','), prompt: 'Wie geht es weiter?' };
  });
  topic('k3_hunderter', 3, 'Mit Hundertern & Zehnern', '400 + 300', 1, function (L) {
    if (L === 1) { var a = ri(1, 8), b = ri(1, 9 - a); return Math.random() < .5 ? add(a * 100, b * 100) : sub((a + b) * 100, b * 100); }  // 400 + 300
    if (L === 2) { var h = ri(1, 8) * 100 + ri(1, 5) * 10, z = ri(1, 4) * 10; return Math.random() < .5 ? add(h, z) : sub(h + z, z); }      // 340 + 50
    var x = ri(1, 8) * 100 + ri(3, 9) * 10, y = ri(2, 9) * 10; if (x + y > 1000) x -= 100; return Math.random() < .5 ? add(x, y) : sub(x + y, y); // 370 + 50
  });
  topic('k3_plusminus', 3, 'Plus & Minus bis 1000', '347 + 25', 2, function (L) {
    var minus = Math.random() < 0.5, a, b;
    if (L === 1) { a = ri(1, 8) * 100 + ri(1, 6) * 10 + ri(1, 5); b = Math.random() < .5 ? ri(1, 9 - a % 10) : ri(1, 9 - Math.floor(a / 10) % 10) * 10; } // 345 + 3, 345 + 20
    else if (L === 2) { a = ri(1, 8) * 100 + ri(1, 8) * 10 + ri(3, 9); b = ri(11 - a % 10, 9); }                                                     // 347 + 8
    else { a = ri(110, 700); b = ri(12, 99); }                                                                                                       // 347 + 25
    if (a + b > 1000) b = 1000 - a;
    return minus ? sub(a + b, b) : add(a, b);
  });
  topic('k3_zehner', 3, 'Zehner-Einmaleins', '30 · 4', 2, function (L) {
    var a = ri(2, L === 1 ? 5 : 9), b = ri(2, L === 1 ? 5 : 9);
    if (L === 3 && Math.random() < 0.4) return eq(a * b * 10, ':', b, a * 10, a * b * 10 + ':' + b);
    var ab = swap(a * 10, b); return eq(ab[0], '·', ab[1], a * b * 10, a * 10 + '·' + b);
  });
  topic('k3_rest', 3, 'Geteilt mit Rest', '23 : 5 = 4 R □', 3, function (L) {
    var d = ri(L === 1 ? 2 : 3, L === 1 ? 5 : 9), q = ri(1, 9), r = ri(1, d - 1), n = d * q + r;
    if (L === 1 || Math.random() < 0.5) return { parts: [n + ' : ' + d, '=', String(q), 'Rest', B], answer: r, key: n + ':' + d + 'R', prompt: 'Wie groß ist der Rest?' };
    return { parts: [n + ' : ' + d, '=', B, 'Rest', String(r)], answer: q, key: n + ':' + d + 'Q' };
  });

  // ================= Klasse 4: Zahlenraum bis 1 Million =================
  topic('k4_1x1', 4, 'Einmaleins fit halten', '8 · 7', 1, function (L) {
    var a = ri(3, 9), b = ri(3, 10); return Math.random() < 0.6 ? mult(a, b) : div(a, b);
  });
  topic('k4_zahlen', 4, 'Zahlen bis 1 Million', '4.000 + 300 + 5', 1, function (L) {
    if (L === 1) { var t = ri(1, 9), h = ri(0, 9), e = ri(0, 9); return { parts: [fmt(t * 1000), '+', h * 100 + '', '+', e + '', '=', B], answer: t * 1000 + h * 100 + e, key: 'st4' + t + h + e, prompt: 'Stellenwerte' }; }
    var step = pick(L === 2 ? [1000, 10000] : [5000, 10000, 100000, 50000]), s = ri(1, 6) * step + (L === 3 ? ri(0, 9) * 1000 : 0);
    if (step >= 100000) s = ri(1, 7) * step;
    return { parts: [fmt(s), ',', fmt(s + step), ',', B], answer: s + 2 * step, key: 'z4' + s + '/' + step, prompt: 'Wie geht es weiter?' };
  });
  topic('k4_million', 4, 'Rechnen mit großen runden Zahlen', '4.000 + 3.000', 1, function (L) {
    var u = L === 1 ? 1000 : L === 2 ? pick([1000, 10000]) : pick([10000, 100000]), t = pick(['plus', 'minus', 'erg']);
    var a = ri(1, 8) * u, b = ri(1, 9) * u;
    if (L === 3 && u === 10000) a += ri(1, 9) * 1000;
    if (t === 'erg' && L === 3) { var x = ri(1, 9) * 100000 + pick([0, 50000]); return { parts: [fmt(x), '+', B, '=', '1.000.000'], answer: 1000000 - x, key: fmt(x) + '+?=1M' }; }
    if (t === 'minus') { if (a < b) { var tmp = a; a = b; b = tmp; } if (a === b) a += u; return sub(a, b); }
    if (a + b >= 1000000) b = 1000000 - a - u;
    return add(a, b);
  });
  topic('k4_rund1x1', 4, 'Großes Einmaleins rund', '60 · 70', 2, function (L) {
    var a = ri(2, 9), b = ri(2, 9), r = Math.random();
    if (L === 1) return r < 0.6 ? eq(a * 100, '·', b, a * b * 100, a * 100 + '·' + b) : eq(a * b * 10, ':', b, a * 10, a * b * 10 + ':' + b);
    if (r < 0.35) return eq(a * 10, '·', b * 10, a * b * 100, a * 10 + '·' + b * 10);
    if (r < 0.65) return eq(a * b * 100, ':', b, a * 100, a * b * 100 + ':' + b);
    return eq(a * 1000, '·', b, a * b * 1000, a * 1000 + '·' + b);
  });
  topic('k4_halbschriftlich', 4, 'Mal & Geteilt (halbschriftlich)', '6 · 34', 2, function (L) {
    if (Math.random() < 0.5) { var a = ri(2, L === 1 ? 5 : 9), b = ri(11, L === 1 ? 25 : L === 2 ? 49 : 99); return eq(a, '·', b, a * b, a + '·' + b); }
    var d = ri(2, L === 1 ? 5 : 9), q = ri(11, L === 1 ? 30 : 99); return eq(d * q, ':', d, q, d * q + ':' + d);
  });
  topic('k4_runden', 4, 'Zahlen runden', '3.478 ≈ □', 1, function (L) {
    var cfg = pick(L === 1 ? [[10, 'Zehner', 1000], [100, 'Hunderter', 1000]] : L === 2 ? [[100, 'Hunderter', 10000], [1000, 'Tausender', 10000]] : [[1000, 'Tausender', 100000], [10000, 'Zehntausender', 1000000]]);
    var n = ri(cfg[0] + 1, Math.floor(cfg[2] * 0.995)); if (n % cfg[0] === 0) n += 3;
    return { parts: [fmt(n), '≈', B], answer: Math.round(n / cfg[0]) * cfg[0], key: 'r' + n + '/' + cfg[0], prompt: 'Runde auf ' + cfg[1] + '!' };
  });

  function topicsFor(k) { return Object.keys(T).map(function (id) { return T[id]; }).filter(function (t) { return t.klasse === k; }); }

  // Antwort-Auswahl für Fingerspiele: richtige Zahl + plausible falsche (Nachbarzahl, ±10, Nachbaraufgabe …)
  function choices(q, n) {
    var a = q.answer, out = [a], tries = 0;
    var p = (q.parts || []).map(function (x) { return +String(x).replace(/\./g, ''); }).filter(function (x) { return !isNaN(x) && x > 0; });
    var mag = Math.pow(10, Math.max(0, String(a).length - 2));
    var cand = [a + 1, a - 1, a + 2, a - 2, a + 10, a - 10, a + mag, a - mag, a + 10 * mag, a - 10 * mag];
    p.forEach(function (x) { if (x < a) { cand.push(a + x, a - x); } });
    if (q.parts && q.parts[1] === '·') { var f1 = p[0], f2 = p[1]; if (f1 && f2) cand.push((f1 + 1) * f2, (f1 - 1) * f2, f1 * (f2 + 1)); }
    while (out.length < n && tries < 200) {
      tries++; var c = tries < 60 ? pick(cand) : a + ri(-9, 9) * mag;
      if (c < 0 || out.indexOf(c) >= 0 || !isFinite(c)) continue;
      if (a >= 10 && c < 10 && Math.random() < 0.7) continue;
      out.push(c);
    }
    for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = out[i]; out[i] = out[j]; out[j] = t; }
    return out;
  }

  /* Engine: wählt Aufgaben, passt Stufe (1–3) pro Thema an, wiederholt Fehler (Leitner-Boxen). */
  function Engine(state, klasse, topicIds, phase) {
    this.s = state;
    this.s.levels = this.s.levels || {}; this.s.hist = this.s.hist || {}; this.s.facts = this.s.facts || {}; this.s.n = this.s.n || 0;
    this.k = klasse; this.phase = phase || 1;
    this.ids = topicIds.length ? topicIds : topicsFor(klasse).map(function (t) { return t.id; });
    this.recent = []; this.queue = []; this.count = 0;
  }
  // Startstufe: ein Thema beginnt in der Phase, in der es dazukommt, auf Stufe 1
  Engine.prototype.level = function (id) { return this.s.levels[id] || Math.max(1, Math.min(3, this.phase - ((T[id] && T[id].from) || 1) + 1)); };
  Engine.prototype.next = function () {
    this.count++; this.s.n++;
    var self = this;
    for (var i = 0; i < this.queue.length; i++) if (this.queue[i].at <= this.count) { var r = this.queue.splice(i, 1)[0]; return this._stamp(r.q, true); }
    if (Math.random() < 0.25) {
      var due = Object.keys(this.s.facts).map(function (k) { return self.s.facts[k]; })
        .filter(function (f) { return self.ids.indexOf(f.q.topic) >= 0 && f.box < 3 && f.due <= self.s.n; });
      if (due.length) { var f = pick(due); return this._stamp(JSON.parse(JSON.stringify(f.q)), true); }
    }
    var q, tries = 0;
    do { var id = pick(this.ids); q = T[id].gen(this.level(id)); q.topic = id; tries++; }
    while (this.recent.indexOf(q.key) >= 0 && tries < 12);
    return this._stamp(q, false);
  };
  Engine.prototype.again = function (q) { this.count--; this.s.n--; return q; };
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

  var PHASES = { 1: 'Schuljahresanfang', 2: 'Schuljahresmitte', 3: 'Schuljahresende' };
  var api = { topics: T, topicsFor: topicsFor, Engine: Engine, choices: choices, fmt: fmt, BLANK: B, PHASES: PHASES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Questions = api;
})(this);
