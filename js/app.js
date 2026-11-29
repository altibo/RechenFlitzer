/* RechenFlitzer – App: Bildschirme, Runde, Punkte, Speicherung. */
(function () {
  'use strict';
  var Q = window.Questions, G = window.Games, D = window.Doodle;
  var ROUND = 15, KEY = 'rechenflitzer.v1';
  var $ = function (id) { return document.getElementById(id); };

  // ---------- Speicher ----------
  var store = load();
  function load() {
    var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    d = d || {};
    d.settings = d.settings || { klasse: 0, input: 'hand', sound: true, music: true, mix: {}, topic: {} };
    if (d.settings.phase == null) d.settings.phase = 0; // 0 = automatisch nach Datum
    d.engine = d.engine || {}; d.best = d.best || {}; d.total = d.total || 0; d.rounds = d.rounds || 0; d.solved = d.solved || 0;
    return d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
  var S = store.settings;
  Sfx.set({ sound: S.sound, music: S.music });

  // ---------- Screens ----------
  var screens = ['home', 'class', 'settings', 'play', 'results'], current = null, prevScreen = 'home';
  function show(name) {
    screens.forEach(function (s) { $('scr-' + s).classList.toggle('hidden', s !== name); });
    if (current !== name) prevScreen = current || 'home';
    current = name;
    if (name === 'home') renderHome();
    if (name === 'settings') renderSettings();
    if (name === 'class') renderClass();
    Sfx.music(name === 'play', R && R.def && R.def.song);
  }
  document.querySelectorAll('[data-back]').forEach(function (b) { b.onclick = function () { Sfx.play('tap'); show('home'); }; });

  // ---------- Startseite ----------
  var heroT = 0;
  function heroLoop() {
    var cv = $('hero-canvas'); if (current === 'home' && cv) { var c = cv.getContext('2d'); c.clearRect(0, 0, 150, 170); heroT += 1 / 60; D.pencil(c, 75, 162, 1.4, { t: heroT, wave: true, happy: true }); }
    requestAnimationFrame(heroLoop);
  }
  function klasse() { return S.klasse || 1; }
  function isAuto() { return S.klasse === 5; }
  function autoEng() { store.auto = store.auto || {}; return new Auto.Engine(store.auto); }
  // Schuljahres-Phase: 1 Anfang (Sep–Nov), 2 Mitte (Dez–Mär), 3 Ende (Apr–Aug)
  function autoPhase() { var m = new Date().getMonth() + 1; return m >= 9 && m <= 11 ? 1 : (m === 12 || m <= 3) ? 2 : 3; }
  function phase() { return S.phase || autoPhase(); }
  function mixIds(k) { var ph = phase(), all = Q.topicsFor(k).filter(function (t) { return t.from <= ph; }).map(function (t) { return t.id; }); var m = S.mix[k]; return m && m.length ? m.filter(function (id) { return all.indexOf(id) >= 0; }) : all; }
  function renderHome() {
    var k = klasse();
    $('class-label').textContent = isAuto() ? '✨ Automatik' : 'Klasse ' + k;
    $('topic-chips').classList.toggle('hidden', isAuto()); $('lernweg').classList.toggle('hidden', !isAuto()); if (isAuto()) renderLernweg(); $('total-stars').textContent = store.total;
    var chips = $('topic-chips'); chips.innerHTML = '';
    var sel = S.topic[k] || 'mix';
    var list = [{ id: 'mix', name: '🎲 Mix' }].concat(Q.topicsFor(k));
    list.forEach(function (t) {
      var b = document.createElement('button'); b.className = 'chip' + (t.id === 'mix' ? ' mix' : '') + (sel === t.id ? ' on' : '');
      b.textContent = t.name; b.onclick = function () { Sfx.play('tap'); S.topic[k] = t.id; save(); renderHome(); };
      chips.appendChild(b);
    });
    var cards = $('game-cards'); cards.innerHTML = '';
    G.list.forEach(function (g, i) {
      var b = document.createElement('button'); b.className = 'polaroid'; b.style.setProperty('--r', [-3, 2, -1.5, 2.5, -2, 1.5][i % 6] + 'deg');
      var best = store.best[g.id + ':' + k];
      b.innerHTML = '<img alt="" src="' + (thumbs[g.id] || BLANK) + '" data-g="' + g.id + '"><div class="cap">' + g.name + '</div><div class="sub">' + g.desc + '</div>' + (best ? '<div class="best">' + '★'.repeat(best) + '</div>' : '');
      b.onclick = function () { Sfx.unlock(); Sfx.play('tap'); startRound(g.id); };
      cards.appendChild(b);
    });
    requestAnimationFrame(fillThumbs);
  }
  var BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
  // Vorschaubilder nacheinander erzeugen (eins pro Frame), damit der Start flüssig bleibt
  function fillThumbs() {
    var img = document.querySelector('#game-cards img[src^="data:image/gif"]'); if (!img || current !== 'home') return;
    img.src = thumb(img.dataset.g); requestAnimationFrame(fillThumbs);
  }
  // Lernweg (Automatik): Trittsteine mit Sternen, aktuelle Stufe groß
  function renderLernweg() {
    var e = autoEng(), pr = e.progress(), cur = e.current(), el = $('lernweg'), ci = cur ? cur.idx : 0;
    var done = pr.filter(function (p) { return p.st === 'mastered' || p.st === 'retired'; }).length;
    var from = Math.max(0, ci - 3), to = Math.min(pr.length, from + 8), h = '';
    for (var i = from; i < to; i++) { var p = pr[i], cls = p.st === 'learn' ? 'learn' : (p.st === 'mastered' || p.st === 'retired') ? 'done' : 'lock';
      h += '<div class="stone ' + cls + (i === ci ? ' cur' : '') + '"><b>' + (cls === 'done' ? '★' : cls === 'lock' ? '🔒' : (i + 1)) + '</b><span>' + p.name + '</span></div>'; }
    var first = !(store.auto && store.auto.place && !store.auto.place.on);
    el.innerHTML = '<div class="lw-head">Dein Lernweg <small>' + done + ' von ' + pr.length + ' geschafft</small></div><div class="stones">' + h + '</div>' +
      '<div class="lw-sub">' + (first ? (done ? 'Ich finde noch heraus, wie weit du bist – gerade teste ich: <b>' + cur.name + '</b>' : 'Am Anfang finde ich heraus, wie weit du schon bist. Leg einfach los!') : 'Jetzt übst du: <b>' + cur.name + '</b>') + '</div>';
  }
  var thumbs = {};
  function thumb(id) {
    if (thumbs[id]) return thumbs[id];
    var c = document.createElement('canvas'); c.width = 480; c.height = 330; var x = c.getContext('2d');
    var noop = function () {}, g = G.get(id).make(480, 330, { answer: noop, ready: noop, popup: noop, bonus: noop, roundLen: ROUND });
    try { g.thumb(); for (var i = 0; i < 40; i++) g.update(1 / 60); g.draw(x); } catch (e) { console.warn('thumb', id, e); } thumbs[id] = c.toDataURL('image/png'); return thumbs[id];
  }
  $('btn-class').onclick = function () { Sfx.unlock(); Sfx.play('tap'); show('class'); };
  $('btn-settings').onclick = function () { Sfx.unlock(); Sfx.play('tap'); show('settings'); };

  // ---------- Klassenwahl ----------
  function renderClass() {
    var el = $('class-cards'); el.innerHTML = '';
    var ex = { 1: '3 + 4 = □', 2: '30 + 40 = □', 3: '7 · 8 = □', 4: '250.000 + □' };
    var sub = { 1: 'Zahlen bis 20', 2: 'Bis 100 & erste Malreihen', 3: 'Bis 1000 & ganzes 1·1', 4: 'Bis 1 Million' };
    ex[5] = '✨ ? ✨'; sub[5] = 'Erkennt selbst, wie weit du bist';
    [1, 2, 3, 4, 5].forEach(function (k, i) {
      var b = document.createElement('button'); b.className = 'polaroid' + (k === 5 ? ' auto' : ''); b.style.setProperty('--r', [-3, 2, 2.5, -2, 1][i] + 'deg');
      b.innerHTML = '<div class="thumb">' + ex[k] + '</div><div class="cap">' + (k === 5 ? 'Automatik' : 'Klasse ' + k) + '</div><div class="sub">' + sub[k] + '</div>';
      b.onclick = function () { Sfx.play('tap'); S.klasse = k; save(); show('home'); };
      el.appendChild(b);
    });
  }

  // ---------- Einstellungen ----------
  function seg(id, val, fn) {
    var el = $(id); Array.prototype.forEach.call(el.children, function (b) {
      b.classList.toggle('on', b.dataset.v === String(val)); b.onclick = function () { Sfx.play('tap'); fn(b.dataset.v); save(); renderSettings(); };
    });
  }
  function renderSettings() {
    var k = klasse(), el = $('set-klasse'); el.innerHTML = '';
    [1, 2, 3, 4, 5].forEach(function (n) { var b = document.createElement('button'); b.dataset.v = n; b.textContent = n === 5 ? '✨ Automatik' : 'Klasse ' + n; el.appendChild(b); });
    seg('set-klasse', k, function (v) { S.klasse = +v; });
    seg('set-input', S.input, function (v) { S.input = v; });
    seg('set-phase', S.phase || 0, function (v) { S.phase = +v; Object.keys(store.engine).forEach(function (kk) { store.engine[kk].levels = {}; store.engine[kk].hist = {}; }); });
    $('phase-auto').textContent = S.phase ? '' : '(jetzt: ' + Q.PHASES[autoPhase()] + ')';
    seg('set-sound', S.sound ? 1 : 0, function (v) { S.sound = v === '1'; Sfx.set({ sound: S.sound }); });
    seg('set-music', S.music ? 1 : 0, function (v) { S.music = v === '1'; Sfx.set({ music: S.music }); });
    $('mix-class').textContent = '(Klasse ' + k + ')';
    var on = mixIds(k), tl = $('set-topics'); tl.innerHTML = '';
    Q.topicsFor(k).forEach(function (t) {
      var b = document.createElement('button'); b.className = 'chip' + (on.indexOf(t.id) >= 0 ? ' on' : ''); b.textContent = (on.indexOf(t.id) >= 0 ? '✓ ' : '') + t.name;
      b.onclick = function () { Sfx.play('tap'); var cur = mixIds(k).slice(), i = cur.indexOf(t.id); if (i >= 0) { if (cur.length > 1) cur.splice(i, 1); } else cur.push(t.id); S.mix[k] = cur; save(); renderSettings(); };
      tl.appendChild(b);
    });
    var es = store.engine[k] || {}, nf = Object.keys(es.facts || {}).length, lv = es.levels || {};
    var lvTxt = Q.topicsFor(k).map(function (t) { return t.name + ': Stufe ' + (lv[t.id] || Math.max(1, Math.min(3, phase() - t.from + 1))); }).join(' · ');
    $('auto-view').classList.toggle('hidden', !isAuto()); $('mix-row').classList.toggle('hidden', isAuto());
    if (isAuto()) renderAutoView();
    $('stats').textContent = store.rounds + ' Runden gespielt, ' + store.solved + ' Aufgaben richtig, ' + store.total + ' Sterne. Zum Wiederholen vorgemerkt (Klasse ' + k + '): ' + nf + '. ' + lvTxt;
  }
  function renderAutoView() {
    var pr = autoEng().progress(), lab = { learn: '🟡 übt gerade', mastered: '🟢 kann es', retired: '⚪ sicher – nur noch selten', locked: '🔒 kommt noch' };
    var rows = pr.map(function (p, i) { return '<tr class="' + p.st + '"><td>' + (i + 1) + '</td><td>' + p.name + '<small> · Kl. ' + p.band + '</small></td><td>' + lab[p.st] + '</td><td>' + (p.n ? Math.round(p.acc * 100) + ' %' : '–') + '</td><td>' + p.n + '</td></tr>'; });
    $('auto-view').innerHTML = '<p class="hint">Automatik: Ein Lernweg mit ' + pr.length + ' Stufen nach Lehrplan. Zuerst eine kurze Einstufung (springt bei schnellen richtigen Antworten weiter), dann wird jede Stufe geübt, bis ca. 90 % der letzten 15 Aufgaben stimmen und meist zügig gelöst werden. Neue Stufen werden nach und nach dazugemischt, Fehler kommen wieder dran, sichere Stufen werden ausgeblendet und nur noch selten kontrolliert. Ziel: etwa 80–85 % richtig.</p>' +
      '<table class="auto-tab"><tr><th>#</th><th>Stufe</th><th>Stand</th><th>richtig (letzte 15)</th><th>Aufgaben</th></tr>' + rows.join('') + '</table>' +
      '<button class="btn-warn" id="btn-auto-reset">Automatik neu einstufen</button>';
    $('btn-auto-reset').onclick = function () { if (!confirm('Automatik-Fortschritt löschen und neu einstufen?')) return; store.auto = {}; save(); renderSettings(); };
  }
  $('btn-reset').onclick = function () {
    if (!confirm('Wirklich den ganzen Fortschritt löschen?')) return;
    var keep = store.settings; localStorage.removeItem(KEY); store = load(); store.settings = keep; S = keep; save(); renderSettings();
  };

  // ---------- Runde ----------
  var R = null, game = null, cv = $('stage'), ctx = cv.getContext('2d'), dpr = 1, last = 0;
  var pad = new Pad($('pad'), $('pad-canvas'), { onPreview: preview, onSubmit: submit, onStart: function () {} });
  var keys = new Keys($('keys'), { onPreview: preview, onSubmit: submit });
  $('btn-erase').onclick = function () { Sfx.play('erase'); pad.clear(); };

  function resize() {
    var r = cv.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    if (r.width < 10) return;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    if (game) game.resize(r.width, r.height);
    pad.resize();
  }
  window.addEventListener('resize', function () { setTimeout(resize, 60); });

  function startRound(gid) {
    var k = klasse(), sel = S.topic[k] || 'mix';
    var ids = sel === 'mix' ? mixIds(k) : [sel];
    store.engine[k] = store.engine[k] || {};
    var def = G.get(gid);
    R = { gid: gid, def: def, choice: def.input === 'choice', k: k, eng: isAuto() ? autoEng() : new Q.Engine(store.engine[k], k, ids, phase()), n: 0, results: [], score: 0, streak: 0, t0: performance.now(), q: null, busy: false, missed: [], wait: null };
    var hand = S.input !== 'keys';
    $('pad').classList.toggle('hidden', !hand); $('keys').classList.toggle('hidden', hand);
    $('input-wrap').classList.toggle('hidden', R.choice); $('scr-play').classList.toggle('choice', R.choice);
    show('play');
    var r = cv.getBoundingClientRect(), RR = R;
    var env = {
      roundLen: ROUND,
      answer: function (v, fast) { if (R === RR) submit({ choice: v, fast: !!fast }); },
      ready: function () { if (R === RR && R.wait) R.wait.ready = true; },
      popup: function (t, c) { if (R === RR) popup(t, c); },
      bonus: function (pts, t) { if (R !== RR) return; R.score += pts; popup(t, ''); updateHud(); }
    };
    game = def.make(r.width, r.height, env); resize();
    renderDots(); updateHud(); nextQuestion();
  }
  function renderDots() {
    var el = $('dots'); el.innerHTML = '';
    for (var i = 0; i < ROUND; i++) { var d = document.createElement('i'); var res = R.results[i]; if (res === true) d.className = 'ok'; else if (res === false) d.className = 'no'; else if (i === R.results.length) d.className = 'cur'; el.appendChild(d); }
  }
  function mult() { return R.streak >= 8 ? 4 : R.streak >= 5 ? 3 : R.streak >= 3 ? 2 : 1; }
  function updateHud() {
    $('score').textContent = R.score; $('mult').textContent = 'x' + mult(); $('streak').classList.toggle('hot', R.streak >= 3);
    var p = game && game.placement(); $('place').textContent = p ? p + '.' : '';
  }
  function renderEq(q, slotHtml, cls) {
    var el = $('eq'); el.innerHTML = '';
    q.parts.forEach(function (p) {
      var s = document.createElement('span');
      if (p === Q.BLANK) { s.className = 'slot' + (cls ? ' ' + cls : ''); s.innerHTML = slotHtml || '&nbsp;'; }
      else s.textContent = p;
      el.appendChild(s);
    });
    $('prompt').textContent = q.prompt || '';
  }
  function nextQuestion() {
    if (R.n >= ROUND) return endRound();
    R.q = R.eng.next(); R.qt = performance.now(); R.busy = false;
    renderEq(R.q, R.choice ? '?' : null); pad.clear(); keys.clear();
    var len = String(R.q.answer).length; pad.expectLen = len; keys.expectLen = len; pad.enabled = keys.enabled = !R.choice;
    R.choices = R.choice ? Q.choices(R.q, R.def.nChoices || 3) : null;
    game.question(R.q, R.choices); renderDots();
  }
  function preview(text) { if (!R || R.busy || !R.q) return; var s = document.querySelector('#eq .slot'); if (s) s.innerHTML = text ? text : '&nbsp;'; }
  function popup(text, cls) {
    var p = document.createElement('div'); p.className = 'pop' + (cls ? ' ' + cls : ''); p.textContent = text;
    p.style.top = (44 + Math.random() * 14) + '%'; $('popups').appendChild(p); setTimeout(function () { p.remove(); }, 1400);
  }
  function submit(res) {
    if (!R || R.busy) return;
    var q = R.q, ok;
    if (res.choice != null) { res.text = Q.fmt(res.choice); ok = res.choice === q.answer; }
    else ok = res.typed ? res.text === String(q.answer) : Recognizer.matches(res, q.answer);
    R.lastRec = res.text;
    var ms = performance.now() - R.qt; R.busy = true; pad.enabled = keys.enabled = false;
    var evs = R.eng.record(q, ok, ms) || []; R.n++; R.results.push(ok);
    evs.forEach(function (ev, i) { var t = { neu: '✨ Neu: ' + ev.skill.name, gemeistert: '🏅 Geschafft: ' + ev.skill.name, start: 'Los geht\'s: ' + ev.skill.name }[ev.type]; if (t) setTimeout(function () { popup(t, 'fire'); }, 900 + i * 500); });
    if (ok) {
      R.streak++; var m = mult(), pts = 10 * m, fast = res.choice != null ? res.fast : ms < Math.max(3500, String(q.answer).length * 1800);
      renderEq(q, Q.fmt(q.answer), 'ok'); $('eq').classList.remove('bump'); void $('eq').offsetWidth; $('eq').classList.add('bump');
      Sfx.play('correct');
      var bonus = [];
      if (fast) { pts += 5; bonus.push(['Blitzschnell! +5', '']); }
      if (R.streak === 3) { pts += 10; bonus.push(['Serie x2 +10', '']); }
      else if (R.streak === 5) { pts += 10; bonus.push(['Läuft bei dir! +10', '']); }
      else if (R.streak === 8 || (R.streak > 8 && R.streak % 4 === 0)) { pts += 15; bonus.push(['Feuer! +15', 'fire']); }
      if (bonus.length > 1 || R.streak === 3 || R.streak === 5 || R.streak >= 8) Sfx.play('streak');
      bonus.forEach(function (b, i) { setTimeout(function () { popup(b[0], b[1]); }, i * 380); });
      R.score += pts; store.solved++;
      game.correct(fast);
      waitNext(500);
    } else {
      R.streak = 0;
      var wrote = (res.text || '').replace(/^$/, '?');
      renderEq(q, '<s>' + wrote + '</s>' + Q.fmt(q.answer), 'no');
      R.missed.push(q);
      Sfx.play('wrong'); popup(['Fast! Weiter so.', 'Hoppla – das schaffst du!', 'Nicht schlimm!'][Math.floor(Math.random() * 3)], 'soft');
      game.wrong();
      waitNext(1800);
    }
    updateHud(); renderDots();
  }
  // nächste Aufgabe, sobald das Spiel bereit ist (Animation fertig) – frühestens nach minMs, spätestens nach 12 s
  function waitNext(minMs) { R.wait = { at: performance.now() + minMs, max: performance.now() + 12000, ready: false }; }
  function pollWait() {
    if (!R || !R.wait) return; var now = performance.now();
    if ((R.wait.ready && now >= R.wait.at) || now >= R.wait.max) { R.wait = null; nextQuestion(); }
  }
  function endRound() {
    R.busy = true; pad.enabled = keys.enabled = false;
    $('eq').innerHTML = '<span>Geschafft!</span>'; $('prompt').textContent = '';
    game.finish(showResults);
  }
  function showResults() {
    var correct = R.results.filter(Boolean).length, acc = correct / ROUND, stars = acc >= 0.95 ? 3 : acc >= 0.75 ? 2 : 1;
    var place = game.placement(), secs = Math.round((performance.now() - R.t0) / 1000);
    store.total += stars; store.rounds++; var bk = R.gid + ':' + R.k; store.best[bk] = Math.max(store.best[bk] || 0, stars); save();
    $('res-title').textContent = stars === 3 ? 'Wow, super gemacht!' : stars === 2 ? 'Klasse gemacht!' : 'Gut geübt!';
    $('res-stars').innerHTML = [1, 2, 3].map(function (i) { return '<svg class="' + (i <= stars ? '' : 'off') + '"><use href="#i-star"/></svg>'; }).join('');
    $('res-correct').textContent = correct + '/' + ROUND; $('res-score').textContent = R.score; $('res-time').textContent = secs + ' s';
    $('res-place-box').classList.toggle('hidden', !place); $('res-place').textContent = place + '.';
    var uniq = {}; R.missed.forEach(function (q) { uniq[q.key] = q; });
    var ms = Object.keys(uniq).map(function (k) { var q = uniq[k]; return '<li>' + q.parts.join(' ').replace(Q.BLANK, '<b>' + q.answer + '</b>') + '</li>'; });
    $('res-miss').innerHTML = ms.length ? '<div class="hand">Das üben wir bald nochmal:</div><ul>' + ms.join('') + '</ul>' : '<div class="hand">Alles richtig – toll! 🎉</div>';
    show('results'); Sfx.play('finish');
    var rc = $('res-canvas').getContext('2d'), t0 = performance.now();
    (function anim() { if (current !== 'results') return; rc.clearRect(0, 0, 220, 190); var t = (performance.now() - t0) / 1000;
      D.pencil(rc, 80, 184, 1.45, { t: t, happy: true, wave: true }); if (place === 1 || stars === 3) D.star(rc, 175, 50 + Math.sin(t * 2) * 6, 26, D.C.yellow, 4); else D.blob(rc, 170, 184, 26, D.C.green, D.C.greenD, t, { seed: 2 }); requestAnimationFrame(anim); })();
  }
  $('btn-again').onclick = function () { Sfx.play('tap'); startRound(R.gid); };
  $('btn-home').onclick = function () { Sfx.play('tap'); show('home'); };
  $('btn-back').onclick = function () { Sfx.play('tap'); R = null; game = null; show('home'); };

  // Finger/Maus im Spielfeld an das Spiel weitergeben (Lenken, Ziehen, Tippen, Reiben)
  var wrap = document.querySelector('.stage-wrap');
  function gp(type, e) {
    if (!game || !game.pointer || current !== 'play') return;
    if (type === 'down' && e.target.closest('button')) return;
    var r = cv.getBoundingClientRect(); game.pointer(type, e.clientX - r.left, e.clientY - r.top);
  }
  wrap.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; try { wrap.setPointerCapture(e.pointerId); } catch (x) {} Sfx.unlock(); gp('down', e); e.preventDefault(); });
  wrap.addEventListener('pointermove', function (e) { gp('move', e); });
  wrap.addEventListener('pointerup', function (e) { gp('up', e); });
  wrap.addEventListener('pointercancel', function (e) { gp('up', e); });

  // Tastatur (Desktop): Ziffern, Enter, Backspace
  window.addEventListener('keydown', function (e) {
    if (current !== 'play' || !R) return;
    if (/^Arrow|^ $/.test(e.key)) { if (game && game.key) game.key(e.key, true); e.preventDefault(); return; }
    if (R.choice) return;
    if (/^[0-9]$/.test(e.key)) keys.press(e.key); else if (e.key === 'Backspace') keys.press('del'); else if (e.key === 'Enter') keys.press('ok');
  });
  window.addEventListener('keyup', function (e) { if (current === 'play' && game && game.key && /^Arrow|^ $/.test(e.key)) game.key(e.key, false); });

  function loop(t) {
    var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (current === 'play' && game) {
      game.update(dt); pollWait();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); game.draw(ctx);
      if (game.placement && R) { var p = game.placement(); var el = $('place'); var txt = p ? p + '.' : ''; if (el.textContent !== txt) el.textContent = txt; }
    }
    requestAnimationFrame(loop);
  }

  // ---------- Start ----------
  fetch('model/digits.json').then(function (r) { return r.json(); }).then(function (meta) {
    return fetch('model/digits.bin').then(function (r) { return r.arrayBuffer(); }).then(function (buf) { Recognizer.loadWeights(buf, meta); });
  }).catch(function (e) { console.warn('Modell nicht geladen', e); S.input = 'keys'; });
  var go = function () { show(S.klasse ? 'home' : 'class'); requestAnimationFrame(loop); heroLoop(); };
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('600 20px Fredoka'), document.fonts.load('20px PatrickHand')]).then(go, go); else go();
  if ('serviceWorker' in navigator && location.protocol === 'https:') { var hadSW = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) { reg.update(); }); navigator.serviceWorker.addEventListener('controllerchange', function () { if (hadSW && !window.__rfReloaded) { window.__rfReloaded = true; location.reload(); } }); }
  window.RF = { get game() { return game; }, startRound: startRound, show: show, get R() { return R; }, submit: submit, phase: phase, store: function () { return store; } };
})();
