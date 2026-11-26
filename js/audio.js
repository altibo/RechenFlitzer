/* RechenFlitzer – Klänge & leichte Musik, komplett mit Web Audio erzeugt (keine Dateien). */
(function (root) {
  'use strict';
  var ac = null, master = null, sfxBus = null, musBus = null, opts = { sound: true, music: true }, musicOn = false, timer = null, nextT = 0, step = 0;
  function ctx() {
    if (!ac) {
      var A = root.AudioContext || root.webkitAudioContext; if (!A) return null;
      ac = new A(); master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
      musBus = ac.createGain(); musBus.gain.value = 0.13; musBus.connect(master);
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
  function play(name) { if (!opts.sound) return; var c = ctx(); if (!c || !S[name]) return; try { S[name](c.currentTime + 0.01); } catch (e) {} }
  // --- Musik: fröhliche Pentatonik-Schleife (C-Dur), 104 BPM ---
  var chords = [[48, 55, 64], [43, 50, 59], [45, 52, 60], [41, 48, 57]];
  var mel = [72, 74, 76, 79, 76, 74, 72, -1, 74, 76, 79, 81, 79, 76, 74, -1, 76, 79, 81, 84, 81, 79, 76, 74, 72, 74, 76, 74, 72, -1, 69, -1];
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function sched() {
    var spb = 60 / 104 / 2;
    while (nextT < ac.currentTime + 0.25) {
      var bar = Math.floor(step / 8) % 4, c = chords[bar];
      if (step % 8 === 0) tone(mtof(c[0] - 12), nextT, spb * 7, 'triangle', 0.35, musBus);
      if (step % 2 === 0) tone(mtof(c[(step / 2) % 3] ), nextT, spb * 1.6, 'sine', 0.12, musBus);
      var n = mel[step % mel.length]; if (n > 0 && Math.floor(step / 32) % 2 === 0) tone(mtof(n), nextT, spb * 1.4, 'triangle', 0.18, musBus);
      if (step % 4 === 2) { var s = ac.createBufferSource(); }
      nextT += spb; step++;
    }
  }
  function music(on) {
    musicOn = on && opts.music;
    var c = ctx(); if (!c) return;
    if (musicOn && !timer) { nextT = c.currentTime + 0.1; timer = setInterval(sched, 90); }
    if (!musicOn && timer) { clearInterval(timer); timer = null; }
  }
  root.Sfx = { play: play, music: music, unlock: ctx, set: function (o) { for (var k in o) opts[k] = o[k]; if (!opts.music) music(false); } };
})(this);
