/* RechenFlitzer – Schreibfeld (Handschrift) und Zahlentasten. */
(function (root) {
  'use strict';
  function Pad(el, canvas, opts) {
    this.el = el; this.cv = canvas; this.ctx = canvas.getContext('2d'); this.o = opts;
    this.strokes = []; this.cur = null; this.timer = null; this.enabled = true; this.expectLen = 1;
    var self = this;
    function pos(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    canvas.addEventListener('pointerdown', function (e) {
      if (!self.enabled) return; e.preventDefault(); canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      clearTimeout(self.timer); self.cur = [pos(e)]; self.strokes.push(self.cur); self.o.onStart && self.o.onStart(); self.draw();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!self.cur) return; e.preventDefault();
      var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      evs.forEach(function (ev) { var p = pos(ev), l = self.cur[self.cur.length - 1]; if (Math.abs(p.x - l.x) + Math.abs(p.y - l.y) > 1.5) self.cur.push(p); });
      self.draw();
    });
    function up() { if (!self.cur) return; self.cur = null; self.recognize(); }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') up(); });
    this.resize();
  }
  Pad.prototype.resize = function () {
    var r = this.cv.getBoundingClientRect(), d = Math.min(2, root.devicePixelRatio || 1);
    if (!r.width) return;
    this.w = r.width; this.h = r.height; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d);
    this.ctx.setTransform(d, 0, 0, d, 0, 0); this.draw();
  };
  Pad.prototype.lines = function () { var h = this.h; return { top: h * 0.17, mid: h * 0.5, base: h * 0.83 }; };
  Pad.prototype.draw = function () {
    var c = this.ctx, w = this.w, h = this.h, L = this.lines();
    c.clearRect(0, 0, w, h);
    c.strokeStyle = '#8fb5e8'; c.lineWidth = 2;
    [L.top, L.base].forEach(function (y) { c.beginPath(); c.moveTo(10, y); c.lineTo(w - 10, y); c.stroke(); });
    c.setLineDash([10, 9]); c.strokeStyle = '#f0a0a0'; c.beginPath(); c.moveTo(10, L.mid); c.lineTo(w - 10, L.mid); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#2e2a3a'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = Math.max(5, h * 0.045);
    this.strokes.forEach(function (s) { c.beginPath(); c.moveTo(s[0].x, s[0].y); if (s.length === 1) c.lineTo(s[0].x + 0.1, s[0].y); for (var i = 1; i < s.length; i++) c.lineTo(s[i].x, s[i].y); c.stroke(); });
    document.getElementById('pad-hint').style.display = this.strokes.length ? 'none' : '';
  };
  Pad.prototype.recognize = function () {
    var self = this, res = root.Recognizer.recognize(this.strokes);
    if (!res) return;
    this.last = res; this.o.onPreview && this.o.onPreview(res.text);
    clearTimeout(this.timer);
    // Kurze Pause -> automatisch prüfen. Passt die Ziffernanzahl, geht es schneller.
    var wait = res.digits.length >= this.expectLen ? 650 : 1800;
    this.timer = setTimeout(function () { if (self.strokes.length && self.enabled) self.o.onSubmit(self.last); }, wait);
  };
  Pad.prototype.clear = function () { clearTimeout(this.timer); this.strokes = []; this.cur = null; this.last = null; this.draw(); this.o.onPreview && this.o.onPreview(''); };

  function Keys(el, opts) {
    var self = this; this.el = el; this.o = opts; this.val = ''; this.expectLen = 1; this.enabled = true;
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].forEach(function (k) {
      var b = document.createElement('button'); b.textContent = k === 'del' ? '⌫' : k === 'ok' ? '✓' : k;
      if (k === 'del') b.className = 'k-del'; if (k === 'ok') b.className = 'k-ok';
      b.setAttribute('aria-label', k === 'del' ? 'Löschen' : k === 'ok' ? 'Fertig' : k);
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); self.press(k); });
      el.appendChild(b);
    });
  }
  Keys.prototype.press = function (k) {
    if (!this.enabled) return;
    root.Sfx && root.Sfx.play('tap');
    if (k === 'del') this.val = this.val.slice(0, -1);
    else if (k === 'ok') { if (this.val) this.o.onSubmit({ text: this.val, typed: true }); return; }
    else if (this.val.length < 7) this.val += k;
    this.o.onPreview(this.val);
    if (this.val.length >= this.expectLen && k !== 'del') { var self = this, v = this.val; setTimeout(function () { if (self.val === v && self.enabled) self.o.onSubmit({ text: v, typed: true }); }, 250); }
  };
  Keys.prototype.clear = function () { this.val = ''; this.o.onPreview(''); };
  root.Pad = Pad; root.Keys = Keys;
})(this);
