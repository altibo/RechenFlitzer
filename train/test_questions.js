// Automatische Prüfung aller Aufgaben-Generatoren (Klasse 1–4, Stufe 1–3) + Antwortauswahl
const Q=require('../js/questions.js');let bad=0,report={};
function val(p){return +p.replace(/\./g,'');}
for(const id in Q.topics){const t=Q.topics[id];for(let L=1;L<=3;L++){let maxA=0,maxOp=0,samples=[];
 for(let i=0;i<4000;i++){const q=t.gen(L);q.topic=id;const a=q.answer;
  const err=m=>{bad++;if(bad<25)console.log('FEHLER',id,'L'+L,m,(q.prompt||'')+' '+q.parts.join(' '),'→',a);};
  if(!Number.isInteger(a)||a<0)err('Antwort');
  if(q.parts.filter(p=>p.includes('□')).length!==1)err('Lücke');
  const p=q.parts,i0=p.indexOf('□'),ops={'+':(x,y)=>x+y,'−':(x,y)=>x-y,'·':(x,y)=>x*y,':':(x,y)=>x/y};
  if(p.length===5&&p[3]==='='&&ops[p[1]]){const x=val(p[0]),y=val(p[2]),z=val(p[4]);
   if(i0===4&&ops[p[1]](x,y)!==a)err('Rechnung'); if(i0===2&&ops[p[1]](x,a)!==z)err('Rechnung'); if(i0===0&&ops[p[1]](a,y)!==z)err('Rechnung');
   if(p[1]==='−'&&x<y)err('negativ'); maxOp=Math.max(maxOp,x,y,i0===4?0:z);}
  // Klassen-Grenzen (Zahlenraum)
  const lim={1:20,2:100,3:1000,4:1000000}[t.klasse];if(a>lim)err('Zahlenraum '+lim);
  // Klasse 2 Stufe 1: kein Zehnerübergang bei Plus/Minus bis 100
  if(t.klasse===2&&L===1&&['k2_plus100','k2_minus100'].includes(id)){const x=val(p[0]),y=val(p[2]);if(p[1]==='+'&&(x%10)+(y%10)>=10)err('Übergang in L1');if(p[1]==='−'&&(x%10)<(y%10))err('Übergang in L1');}
  if(t.klasse===2&&L<3&&id==='k2_mal'){const x=val(p[0]),y=val(p[2]);if(![2,5,10].includes(x)&&![2,5,10].includes(y))err('Reihe');}
  const ch=Q.choices(q,4);if(ch.length!==4||ch.indexOf(a)<0||new Set(ch).size!==4||ch.some(c=>c<0))err('Auswahl '+ch);
  maxA=Math.max(maxA,a);if(samples.length<3)samples.push((q.prompt?q.prompt+': ':'')+q.parts.join(' ')+' → '+a);}
 (report[t.klasse]=report[t.klasse]||[]).push(`  ${t.name.padEnd(34)} Stufe ${L}: max Ergebnis ${String(maxA).padStart(7)} | ${samples.join(' | ')}`);}}
for(const k in report){console.log('Klasse '+k);console.log(report[k].join('\n'));}
console.log('Fehler:',bad);
const st={};const e=new Q.Engine(st,2,[],1);for(let i=0;i<60;i++){const q=e.next();e.record(q,i%4!==0,3000);}console.log('Engine ok, Stufen',JSON.stringify(st.levels));
// Schuljahres-Phase: Startstufen
{ const ids2a = Q.topicsFor(2).filter(t => t.from <= 1).map(t => t.id);
  const e1 = new Q.Engine({}, 2, ids2a, 1), e3 = new Q.Engine({}, 2, [], 3);
  const ok = e1.level('k2_plus100') === 1 && e3.level('k2_plus100') === 3 && e3.level('k2_mal') === 2 && e3.level('k2_kern') === 1 && ids2a.indexOf('k2_mal') < 0;
  console.log('Phasen ok:', ok, 'Kl.2 Anfang:', ids2a.join(', ')); if (!ok) process.exit(1); }
process.exit(bad?1:0);
