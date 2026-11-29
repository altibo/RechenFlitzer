// Simuliert virtuelle Kinder im Automatik-Modus: node train/sim_auto.js
const A = require('../js/auto.js'), P = A.PATH;
const minus = s => /minus|geteilt|rest/.test(s.id), plus = s => /plus|zahlen|zehner|ergaenzen|doppelt|zerlegen|freunde/.test(s.id);
const KIDS = {
  'Starkes Kind (Ende Kl. 2)': { init: s => s.idx < 20 ? 0.97 : s.idx < 25 ? 0.55 : 0.2, lr: 0.12, speed: 0.9 },
  'Schwächeres Kind (Anfang Kl. 1)': { init: s => s.idx < 2 ? 0.75 : s.idx < 6 ? 0.35 : 0.05, lr: 0.035, speed: 0.45 },
  'Ungleich: Plus top, Minus schwach': { init: s => s.idx < 20 ? (minus(s) ? 0.45 : 0.96) : 0.1, lr: s => minus(s) ? 0.04 : 0.1, speed: 0.75 },
  'Erstklässler normal': { init: s => s.idx < 2 ? 0.85 : s.idx < 5 ? 0.5 : 0.05, lr: 0.08, speed: 0.6 },
  'Viertklässler': { init: s => s.idx < 31 ? 0.97 : 0.65, lr: 0.12, speed: 0.95 },
};
function sim(name, kid, N) {
  const st = {}, e = new A.Engine(st), k = {}; P.forEach(s => k[s.id] = kid.init(s));
  let ok = 0, okW = [], easy = 0, streak = 0, maxStreak = 0, why = {}, log = [], placeEnd = null, events = [];
  for (let i = 1; i <= N; i++) {
    const q = e.next(), s = q.skill, kn = k[s], p = 0.04 + 0.93 * kn;
    const c = Math.random() < p, fast = c && Math.random() < Math.pow(kn, 2) * kid.speed + 0.05;
    const ms = fast ? 2500 : 7000;
    const ev = e.record(q, c, ms); ev.forEach(x => events.push(i + ':' + x.type + ':' + x.skill.id));
    const sp = P.find(x => x.id === s); const lr = typeof kid.lr === 'function' ? kid.lr(sp) : kid.lr;
    k[s] = Math.min(0.995, kn + lr * (1 - kn) * (c ? 1 : 0.6));
    why[q.why] = (why[q.why] || 0) + 1; if (kn > 0.97 && q.why !== 'place') easy++;
    okW.push(c); if (c) ok++; streak = c ? 0 : streak + 1; maxStreak = Math.max(maxStreak, streak);
    if (placeEnd == null && !st.place.on) placeEnd = { q: i, start: e.current().name };
    if ([60, 150, 300, 600, 1200].includes(i)) {
      const pr = e.progress(), last = okW.slice(-60);
      log.push(`  nach ${String(i).padStart(4)} Aufgaben: aktuelle Stufe ${e.current().idx + 1}/${P.length} „${e.current().name}“ · gemeistert ${pr.filter(x => x.st === 'mastered').length} · ausgeblendet ${pr.filter(x => x.st === 'retired').length} · lernt ${pr.filter(x => x.st === 'learn').map(x => x.name).join(' + ')} · Quote letzte 60: ${Math.round(100 * last.filter(Boolean).length / last.length)} %`);
    }
  }
  const tot = Object.values(why).reduce((a, b) => a + b, 0);
  console.log(`\n${name}`);
  console.log(`  Einstufung fertig nach ${placeEnd ? placeEnd.q : '-'} Aufgaben, Start bei „${placeEnd ? placeEnd.start : '-'}“`);
  log.forEach(l => console.log(l));
  console.log(`  Gesamtquote ${Math.round(100 * ok / N)} % · längste Fehlerserie ${maxStreak} · „zu leichte“ Aufgaben (Kind kann sie zu >97 %): ${Math.round(100 * easy / N)} %`);
  console.log(`  Mischung: ` + Object.entries(why).map(([a, b]) => `${a} ${Math.round(100 * b / tot)} %`).join(', '));
  return { ok: ok / N, maxStreak };
}
const N = +(process.argv[2] || 600); let bad = 0;
for (const [n, kd] of Object.entries(KIDS)) { const r = sim(n, kd, N); if (r.ok < 0.65 || r.ok > 0.95) bad++; }
console.log('\nAuffällig (Quote außerhalb 65–95 %):', bad); process.exit(0);
