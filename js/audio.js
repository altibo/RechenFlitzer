/* RechenFlitzer – Klangeffekte (Web Audio) und Hintergrund-Lieder (music/*.m4a) mit Ducking. */
(function (root) {
  'use strict';
  var ac = null, master = null, sfxBus = null, musBus = null, opts = { sound: true, music: true }, musicOn = false, timer = null, nextT = 0, step = 0;
  function ctx() {
    if (!ac) {
      var A = root.AudioContext || root.webkitAudioContext; if (!A) return null;
      ac = new A(); master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
      musBus = ac.createGain(); musBus.gain.value = 0.32; musBus.connect(master);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, t, d, type, vol, bus, f2) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + d + 0.05);
  }
  var noiseBuf = null;
  function noise(t, d, vol, f0, f1) {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var a = noiseBuf.getChannelData(0); for (var i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + d + 0.05);
  }
  var S = {
    tap: function (t) { tone(660, t, 0.06, 'triangle', 0.2); },
    correct: function (t) { tone(784, t, 0.12, 'triangle', 0.32); tone(1175, t + 0.08, 0.22, 'triangle', 0.3); },
    wrong: function (t) { tone(330, t, 0.18, 'sine', 0.22); tone(262, t + 0.14, 0.26, 'sine', 0.2); },
    jump: function (t) { tone(300, t, 0.25, 'square', 0.08, null, 820); },
    land: function (t) { noise(t, 0.12, 0.25, 600, 200); },
    star: function (t) { [1319, 1568, 2093].forEach(function (f, i) { tone(f, t + i * 0.06, 0.18, 'sine', 0.15); }); },
    boost: function (t) { noise(t, 0.7, 0.35, 400, 3000); tone(180, t, 0.6, 'sawtooth', 0.07, null, 520); },
    skid: function (t) { noise(t, 0.4, 0.18, 2500, 1200); },
    flick: function (t) { tone(500, t, 0.09, 'square', 0.07, null, 1400); noise(t, 0.08, 0.2, 3000); },
    pop: function (t) { tone(240, t, 0.15, 'sine', 0.4, null, 900); [1047, 1319, 1568].forEach(function (f, i) { tone(f, t + 0.05 + i * 0.05, 0.15, 'triangle', 0.12); }); },
    plop: function (t) { tone(420, t, 0.18, 'sine', 0.25, null, 160); },
    streak: function (t) { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, t + i * 0.07, 0.16, 'triangle', 0.16); }); },
    finish: function (t) { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, t + i * 0.11, 0.25, 'triangle', 0.2); }); },
    erase: function (t) { noise(t, 0.18, 0.15, 1800, 900); }
  };
  function play(name) { if (!opts.sound) return; var c = ctx(); if (!c || !S[name]) return; duck(); try { S[name](c.currentTime + 0.01); } catch (e) {} }
  // --- Musik: echte Lieder (music/*.m4a, komponiert & gerendert mit tools/music/compose.py), nahtlos geloopt ---
  var bufs = {}, loading = {}, cur = null, curId = null, want = null, duckT = 0, MUSVOL = 0.32;
  function load(id) {
    if (bufs[id] || loading[id]) return loading[id] || Promise.resolve(bufs[id]);
    loading[id] = fetch('music/' + id + '.m4a').then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (ab) { return new Promise(function (res, rej) { ac.decodeAudioData(ab, res, rej); }); })
      .then(function (b) { bufs[id] = b; delete loading[id]; return b; })
      .catch(function (e) { delete loading[id]; console.warn('Musik', id, e); return null; });
    return loading[id];
  }
  function stopCur() { if (cur) { var c = cur; try { c.g.gain.setTargetAtTime(0, ac.currentTime, 0.25); c.s.stop(ac.currentTime + 1.2); } catch (e) {} cur = null; curId = null; } }
  function startSong(id) {
    load(id).then(function (b) {
      if (!b || want !== id || !musicOn || curId === id) return;
      stopCur(); var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true;
      g.gain.value = 0; g.gain.setTargetAtTime(1, ac.currentTime, 0.4); s.connect(g); g.connect(musBus); s.start();
      cur = { s: s, g: g }; curId = id;
    });
  }
  function duck() { if (!musBus || !curId) return; var t = ac.currentTime; musBus.gain.cancelScheduledValues(t); musBus.gain.setTargetAtTime(MUSVOL * 0.45, t, 0.03); musBus.gain.setTargetAtTime(MUSVOL, t + 0.35, 0.25); }
  function music(on, id) {
    musicOn = on && opts.music; var c = ctx(); if (!c) return;
    musBus.gain.value = MUSVOL;
    if (musicOn) { want = id || want || 'sonnenschein'; if (curId !== want) startSong(want); }
    else { want = null; stopCur(); }
  }
  function preload(id) { if (ctx()) load(id); }
  root.Sfx = { play: play, music: music, preload: preload, current: function () { return curId; }, unlock: ctx, set: function (o) { for (var k in o) opts[k] = o[k]; if (!opts.music) music(false); } };
})(this);
