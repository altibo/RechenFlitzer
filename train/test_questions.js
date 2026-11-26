const Q=require('../js/questions.js');let bad=0,maxLen=0,samples={};
for(const id in Q.topics){for(let L=1;L<=3;L++)for(let i=0;i<3000;i++){const q=Q.topics[id].gen(L);q.topic=id;
 const a=q.answer;if(!Number.isInteger(a)||a<0){bad++;if(bad<10)console.log('BAD',id,L,JSON.stringify(q));}
 if(q.parts.filter(p=>p.includes('□')).length!==1){bad++;if(bad<10)console.log('NOBLANK',id,JSON.stringify(q.parts));}
 // verify arithmetic where possible
 const p=q.parts.map(x=>x.replace(/\./g,''));const i=p.indexOf('□');
 if(p.length===5&&p[3]==='='&&i===4&&['+','−','·',':'].includes(p[1])){const x=+p[0],y=+p[2];const r={'+':x+y,'−':x-y,'·':x*y,':':x/y}[p[1]];if(r!==a){bad++;console.log('WRONG',id,p.join(' '),a);}}
 if(p.length===5&&p[3]==='='&&i===2&&p[1]==='+'){if(+p[0]+a!==+p[4]){bad++;console.log('WRONG',id,p.join(' '),a);}}
 if(p.length===5&&p[3]==='='&&i===0&&p[1]==='·'){if(a*+p[2]!==+p[4]){bad++;console.log('WRONG',id,p.join(' '),a);}}
 maxLen=Math.max(maxLen,String(a).length);(samples[id]=samples[id]||[]).length<4&&L===3&&samples[id].push((q.prompt?q.prompt+' ':'')+q.parts.join(' ')+' → '+a);}}
for(const k in samples)console.log(k.padEnd(20),samples[k].join(' | '));
console.log('bad',bad,'max answer digits',maxLen);
// engine smoke
const st={};const e=new Q.Engine(st,2,[]);for(let i=0;i<60;i++){const q=e.next();e.record(q,i%4!==0,3000);}console.log('levels',JSON.stringify(st.levels),'facts',Object.keys(st.facts).length);
