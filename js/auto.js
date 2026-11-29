/* RechenFlitzer – Automatik-Modus: geordneter Lernweg nach Lehrplan, Beherrschung pro Fähigkeit,
 * Einstufung durch Springen, Verschränkung neuer Fähigkeiten, Wiederholung schwacher Aufgaben (Leitner),
 * Ausblenden beherrschter Fähigkeiten (nur noch seltene Kontrolle), Zielquote ca. 80–85 %. */
(function (root) {
  'use strict';
  var Q = root.Questions || (typeof require !== 'undefined' ? require('./questions.js') : null);
  // [id, Name fürs Kind, Thema, Stufe(n), Klassen-Band]
  var PATH = [
    ['plus5', 'Plus bis 6', 'k1_plus10', [1], 1], ['zahlen10', 'Zahlen bis 10', 'k1_zahlen', [1], 1],
    ['plus10', 'Plus bis 10', 'k1_plus10', [2], 1], ['minus6', 'Minus bis 6', 'k1_minus10', [1], 1],
    ['zerlegen', 'Zerlegen', 'k1_zerlegen', [1, 2], 1], ['minus10', 'Minus bis 10', 'k1_minus10', [2, 3], 1],
    ['freunde10', 'Zehnerfreunde', 'k1_zerlegen', [3], 1], ['zahlen20', 'Zahlen bis 20', 'k1_zahlen', [2, 3], 1],
    ['doppelt', 'Verdoppeln', 'k1_doppelt', [1, 2], 1], ['plus20o', 'Plus bis 20 (leicht)', 'k1_plus20', [1], 1],
    ['minus20o', 'Minus bis 20 (leicht)', 'k1_minus20', [1], 1], ['plus20u', 'Plus über die 10', 'k1_plus20', [2, 3], 1],
    ['minus20u', 'Minus über die 10', 'k1_minus20', [2, 3], 1],
    ['zehner', 'Ganze Zehner', 'k2_zehner', [1], 2], ['zehner2', 'Zehner & Einer', 'k2_zehner', [2, 3], 2],
    ['plus100o', 'Plus bis 100 (leicht)', 'k2_plus100', [1, 2], 2], ['minus100o', 'Minus bis 100 (leicht)', 'k2_minus100', [1, 2], 2],
    ['ergaenzen', 'Ergänzen', 'k2_ergaenzen', [1, 2], 2], ['plus100u', 'Plus bis 100 über den Zehner', 'k2_plus100', [3], 2],
    ['minus100u', 'Minus bis 100 über den Zehner', 'k2_minus100', [3], 2],
    ['mal2_10', '2er- & 10er-Reihe', 'k2_mal', [1], 2], ['mal5', '5er-Reihe dazu', 'k2_mal', [2, 3], 2],
    ['kern', 'Kernaufgaben', 'k2_kern', [1, 2], 2], ['geteilt2510', 'Geteilt 2er/5er/10er', 'k2_geteilt', [1, 2, 3], 2],
    ['einmaleins', 'Ganzes Einmaleins', 'k3_1x1', [1, 2, 3], 3], ['geteilt', 'Geteilt im 1·1', 'k3_geteilt', [1, 2, 3], 3],
    ['zahlen1000', 'Zahlen bis 1000', 'k3_zahlen', [1, 2, 3], 3], ['hunderter', 'Hunderter & Zehner', 'k3_hunderter', [1, 2, 3], 3],
    ['plusminus1000', 'Plus & Minus bis 1000', 'k3_plusminus', [1, 2, 3], 3], ['zehner1x1', 'Zehner-Einmaleins', 'k3_zehner', [1, 2, 3], 3],
    ['rest', 'Geteilt mit Rest', 'k3_rest', [1, 2, 3], 3],
    ['zahlenmio', 'Zahlen bis 1 Million', 'k4_zahlen', [1, 2, 3], 4], ['million', 'Große runde Zahlen', 'k4_million', [1, 2, 3], 4],
    ['runden', 'Runden', 'k4_runden', [1, 2, 3], 4], ['rund1x1', 'Großes 1·1 rund', 'k4_rund1x1', [1, 2, 3], 4],
    ['halbschr', 'Mal & Geteilt halbschriftlich', 'k4_halbschriftlich', [1, 2, 3], 4]
  ].map(function (a, i) { return { id: a[0], name: a[1], topic: a[2], levels: a[3], band: a[4], idx: i }; });
  var BY = {}; PATH.forEach(function (s) { BY[s.id] = s; });
  var WIN = 15, JUMP = 3;

  function fastMs(q) { return 4000 + 1500 * Math.max(0, String(q.answer).length - 1); }
  function stat(sk, n) { var h = sk.h.slice(-(n || WIN)); var ok = h.filter(function (x) { return x > 0; }).length, f = h.filter(function (x) { return x === 2; }).length; return { n: h.length, acc: h.length ? ok / h.length : 0, fast: h.length ? f / h.length : 0 }; }

  function Engine(state) {
    var s = this.s = state;
    s.sk = s.sk || {}; s.n = s.n || 0; s.facts = s.facts || {}; s.recent = s.recent || [];
    if (s.front == null) s.front = 0;              // höchste freigeschaltete Stufe (Index)
    if (!s.place) s.place = { on: true, at: 0, step: JUMP, tries: [] }; // Einstufung durch Springen
    PATH.forEach(function (p) { if (!s.sk[p.id]) s.sk[p.id] = { h: [], st: 'locked', n: 0, since: 0, checks: 0 }; });
    if (s.sk[PATH[0].id].st === 'locked') s.sk[PATH[0].id].st = 'learn';
    this.recentKeys = []; this.queue = []; this.count = 0; this.events = [];
  }
  var P = Engine.prototype;
  P.skill = function (id) { return this.s.sk[id]; };
  P.gen = function (sp) { var L = sp.levels[Math.floor(Math.random() * sp.levels.length)], q, t = 0;
    do { q = Q.topics[sp.topic].gen(L); t++; } while (this.recentKeys.indexOf(q.key) >= 0 && t < 10);
    q.topic = sp.topic; q.skill = sp.id; return q; };
  P.learning = function () { var s = this.s; return PATH.filter(function (p) { return s.sk[p.id].st === 'learn'; }); };
  P.rolling = function () { var r = this.s.recent.slice(-20); return r.length ? r.filter(Boolean).length / r.length : 0.85; };
  P.unlockNext = function () {
    var s = this.s; for (var i = 0; i < PATH.length; i++) { var k = s.sk[PATH[i].id]; if (k.st === 'locked') { k.st = 'learn'; k.since = s.n; s.front = Math.max(s.front, i); this.events.push({ type: 'neu', skill: PATH[i] }); return PATH[i]; } }
    return null;
  };
  P.next = function () {
    var s = this.s, self = this; this.count++; s.n++;
    var pl = s.place;
    if (pl.on) { var sp = PATH[pl.at]; return this._stamp(this.gen(sp), 'place'); }
    if ((s.wrongRun || 0) < 3) for (var i = 0; i < this.queue.length; i++) if (this.queue[i].at <= this.count) return this._stamp(this.queue.splice(i, 1)[0].q, 'again');
    var acc = this.rolling(), r = Math.random();
    var due = Object.keys(s.facts).map(function (k) { return s.facts[k]; }).filter(function (f) { return f.due <= s.n && s.sk[f.q.skill] && s.sk[f.q.skill].st !== 'locked'; });
    if (due.length && r < 0.18) { var f = due[Math.floor(Math.random() * due.length)]; return this._stamp(JSON.parse(JSON.stringify(f.q)), 'review'); }
    // Kontrolle beherrschter Fähigkeiten: häufiger, wenn die Quote niedrig ist (leichter), seltener wenn hoch
    var keep = acc < 0.75 ? 0.4 : acc < 0.8 ? 0.25 : acc > 0.9 ? 0.05 : 0.12;
    if ((s.wrongRun || 0) >= 3) keep = 1; // nach 3 Fehlern in Folge: ein sicheres Erfolgserlebnis
    var mastered = PATH.filter(function (p) { return s.sk[p.id].st === 'mastered'; });
    var retired = PATH.filter(function (p) { return s.sk[p.id].st === 'retired'; });
    if (Math.random() < keep && (mastered.length || retired.length)) {
      var pool = mastered.length && Math.random() < 0.85 ? mastered : (retired.length ? retired : mastered);
      // frisch beherrschte öfter, alte selten
      var w = pool.map(function (p) { return 1 / (1 + (s.n - s.sk[p.id].since) / 80); });
      return this._stamp(this.gen(pool[pickW(w)]), 'check');
    }
    if ((s.wrongRun || 0) >= 3 && !(mastered.length || retired.length)) { var L0 = this.learning(); if (L0.length > 1) return this._stamp(this.gen(L0[0]), 'learn'); }
    var L = this.learning(); if (!L.length) { var u = this.unlockNext(); L = u ? [u] : mastered; if (!L.length) L = PATH.slice(-6); }
    var wl = L.map(function (p) { var st = stat(s.sk[p.id], 10); return 1 + (st.n < 4 ? 0.5 : (1 - st.acc) * 2.5) + (p === L[L.length - 1] && st.n < 8 ? 0.3 : 0); });
    return this._stamp(this.gen(L[pickW(wl)]), 'learn');
  };
  function pickW(w) { var t = w.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * t; for (var i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; } return w.length - 1; }
  P._stamp = function (q, why) { q.review = why === 'again' || why === 'review'; q.why = why; this.recentKeys.push(q.key); if (this.recentKeys.length > 8) this.recentKeys.shift(); return q; };
  P.again = function (q) { this.count--; this.s.n--; return q; };
  P.record = function (q, ok, ms) {
    var s = this.s, sk = s.sk[q.skill]; if (!sk) return [];
    this.events = [];
    var fast = ok && ms < fastMs(q), v = ok ? (fast ? 2 : 1) : 0;
    sk.h.push(v); if (sk.h.length > 30) sk.h.shift(); s.wrongRun = ok ? 0 : (s.wrongRun || 0) + 1; sk.n++; s.recent.push(ok ? 1 : 0); if (s.recent.length > 40) s.recent.shift();
    var pl = s.place;
    if (pl.on) { // Einstufung: bis zu 4 Aufgaben pro Probe-Stufe; alle richtig & meist schnell -> weit springen
      pl.tries.push(v);
      var fails = pl.tries.filter(function (x) { return x === 0; }).length;
      if (fails >= 2 || pl.tries.length >= 4) { // 4 Probe-Aufgaben, ein Ausrutscher ist erlaubt
        var pass = fails <= 1 && pl.tries.filter(function (x) { return x === 2; }).length >= 2;
        if (pass && pl.at < PATH.length - 1) {
          for (var i = 0; i <= pl.at; i++) { var k = s.sk[PATH[i].id]; if (k.st !== 'mastered') { k.st = 'mastered'; k.since = s.n; k.placed = true; } }
          pl.last = pl.at; pl.at = Math.min(PATH.length - 1, pl.at + pl.step); pl.step = Math.min(6, pl.step + 1); pl.tries = [];
        } else {
          // zurück zur ersten nicht bestandenen Stufe nach dem letzten Treffer
          var start = pl.last == null ? 0 : pl.last + 1;
          for (var j = start; j < PATH.length; j++) s.sk[PATH[j].id].st = 'locked';
          var a = PATH[Math.min(start, PATH.length - 1)]; s.sk[a.id].st = 'learn'; s.sk[a.id].since = s.n; s.front = a.idx;
          if (pass) s.sk[a.id].st = 'learn';
          pl.on = false; this.events.push({ type: 'start', skill: a });
          // Stufen zwischen last+1 und at (übersprungen, nicht geprüft) bleiben gesperrt und werden normal gelernt
        }
      }
      return this.events;
    }
    // Fakten-Wiederholung (Leitner)
    var f = s.facts[q.key];
    if (!ok) { s.facts[q.key] = { q: strip(q), box: 0, due: s.n + 5 }; if (this.queue.length < 3) this.queue.push({ q: strip(q), at: this.count + 2 + Math.floor(Math.random() * 3) }); }
    else if (f) { f.box++; f.due = s.n + [5, 15, 45, 120][Math.min(f.box, 3)]; if (f.box >= 4) delete s.facts[q.key]; }
    var st = stat(sk), acc = this.rolling(), sp = BY[q.skill];
    if (sk.st === 'learn') {
      var fastTrack = sk.h.length >= 4 && sk.h.length <= 7 && sk.h.every(function (x) { return x > 0; }) && sk.h.filter(function (x) { return x === 2; }).length >= 4;
      if ((st.n >= 12 && st.acc >= 0.9 && st.fast >= 0.5) || fastTrack) {
        sk.st = 'mastered'; sk.since = s.n; sk.checks = 0; this.events.push({ type: 'gemeistert', skill: sp });
      }
    } else if (sk.st === 'mastered' || sk.st === 'retired') {
      if (q.why === 'check' || q.why === 'learn') {
        if (ok) { sk.checks++; if (sk.st === 'mastered' && sk.checks >= 3 && s.n - sk.since > 60) { sk.st = 'retired'; this.events.push({ type: 'ausgeblendet', skill: sp }); } }
        else { var last3 = sk.h.slice(-3).filter(function (x) { return x === 0; }).length; if (last3 >= 2 || sk.placed) { sk.st = 'learn'; sk.h = sk.h.slice(-4); sk.placed = false; this.events.push({ type: 'wieder', skill: sp }); } }
      }
    }
    // neue Fähigkeit dazumischen: wenn alle aktuellen sicher genug sind und die Gesamtquote hoch ist
    var L = this.learning(), newest = L[L.length - 1];
    if (!L.length) this.unlockNext();
    else if (L.length < 2 && acc >= 0.78) {
      var ns = stat(s.sk[newest.id], 8); if (ns.n >= 8 && ns.acc >= (acc > 0.9 ? 0.75 : 0.85)) this.unlockNext();
    }
    return this.events;
  };
  function strip(q) { var c = JSON.parse(JSON.stringify(q)); delete c.review; delete c.why; return c; }
  P.progress = function () { var s = this.s; return PATH.map(function (p) { var k = s.sk[p.id], st = stat(k); return { id: p.id, name: p.name, band: p.band, st: k.st, n: k.n, acc: st.acc, fast: st.fast }; }); };
  P.current = function () { if (this.s.place.on) return PATH[this.s.place.at]; var L = this.learning(); return L.length ? L[L.length - 1] : PATH[this.s.front]; };
  var api = { PATH: PATH, Engine: Engine, stat: stat };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Auto = api;
})(this);
