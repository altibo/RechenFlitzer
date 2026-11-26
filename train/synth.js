// Synthetic handwriting-stroke generator (German school-style digit variants) for testing/training.
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
function arc(cx,cy,rx,ry,a0,a1,n=18){const p=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push([cx+rx*Math.cos(a),cy+ry*Math.sin(a)]);}return p;}
const PI=Math.PI;
// each template: array of strokes, coords x 0..~0.8, y 0..1 (down)
const T={
0:[[arc(0.4,0.5,0.36,0.5,-PI/2,1.5*PI+0.2,28)],[arc(0.4,0.5,0.3,0.5,-PI/2-0.3,-2.5*PI,28)]],
1:[[[[0.45,0],[0.45,1]]],[[[0.15,0.3],[0.5,0],[0.5,1]]],[[[0.25,0.25],[0.5,0],[0.48,1]]]],
2:[[arc(0.4,0.28,0.32,0.28,PI*1.05,PI*2.15,14).concat([[0.05,1],[0.8,1]])],[arc(0.4,0.3,0.33,0.3,PI,PI*2.25,14).concat([[0.08,0.95],[0.2,1],[0.85,1]])]],
3:[[arc(0.38,0.25,0.3,0.25,-PI*0.95,PI*0.5,14).concat(arc(0.38,0.74,0.33,0.26,-PI*0.5,PI*0.92,14))],[[[0.1,0],[0.7,0],[0.35,0.42]].concat(arc(0.38,0.7,0.33,0.3,-PI*0.55,PI*0.9,14))]],
4:[[[[0.55,0],[0.05,0.65],[0.85,0.65]],[[0.62,0.3],[0.62,1]]],[[[0.12,0],[0.08,0.6],[0.85,0.6]],[[0.65,0.05],[0.65,1]]],[[[0.12,0],[0.08,0.6],[0.65,0.6]],[[0.65,0.0],[0.65,1]]]],
5:[[[[0.2,0],[0.15,0.45]].concat(arc(0.38,0.68,0.34,0.32,-PI*0.75,PI*0.85,16)),[[0.2,0],[0.8,0]]],[[[0.75,0],[0.2,0],[0.15,0.45]].concat(arc(0.38,0.68,0.34,0.32,-PI*0.75,PI*0.85,16))]],
6:[[[[0.65,0]].concat(arc(0.4,0.68,0.32,0.32,PI*0.9,PI*2.95,22))],[arc(0.65,0.6,0.55,0.6,-PI*0.6,-PI,8).concat(arc(0.4,0.7,0.3,0.3,PI,PI*3,20))]],
7:[[[[0.05,0],[0.8,0],[0.3,1]]],[[[0.05,0],[0.8,0],[0.3,1]],[[0.22,0.5],[0.72,0.5]]],[[[0.05,0.1],[0.1,0],[0.8,0],[0.35,1]],[[0.25,0.52],[0.7,0.48]]]],
8:[[arc(0.4,0.25,0.25,0.25,PI*0.25,-PI*1.25,16).concat(arc(0.4,0.73,0.3,0.27,-PI*0.5,PI*1.5,20)).concat([[0.58,0.4]])],[arc(0.4,0.27,0.27,0.27,0,PI*2,20),arc(0.4,0.74,0.32,0.26,-PI/2,PI*1.5,20)]],
9:[[arc(0.4,0.28,0.3,0.28,PI*0.1,PI*2.1,20).concat([[0.7,0.35],[0.65,1]])],[arc(0.4,0.28,0.3,0.28,PI*0.05,PI*2.05,20).concat([[0.7,0.3],[0.7,0.7]]).concat(arc(0.45,0.75,0.25,0.25,0,PI*0.9,8))]],
};
function makeDigit(d,r,{x=0,y=0,size=100,hard=false}={}){const K=hard?1.7:1;
  const vars=T[d],v=vars[Math.floor(r()*vars.length)];
  const rot=(r()*2-1)*0.2*K,sh=(r()*2-1)*0.25*K,sx=size*(0.85+r()*0.35),sy=size*(0.9+r()*0.2);
  const c=Math.cos(rot),s=Math.sin(rot);const ph=r()*10,amp=(0.015+r()*0.025)*K;
  return v.map(st=>{ // densify + wobble
    const pts=[];for(let i=1;i<st.length;i++){const[a,b]=[st[i-1],st[i]];const n=Math.max(2,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*30));for(let k=(i===1?0:1);k<=n;k++){pts.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}}
    return pts.map(([px,py],i)=>{px+=amp*Math.sin(ph+i*0.37)+(r()-0.5)*0.01;py+=amp*Math.cos(ph*1.3+i*0.29)+(r()-0.5)*0.01;px+=sh*(py-0.5);
      const X=px*sx,Y=py*sy;return{x:x+X*c-Y*s,y:y+X*s+Y*c};});
  });
}
function makeNumber(str,r,size=100){
  let x=10,strokes=[];for(const ch of str){const sz=size*(0.9+r()*0.2);const ds=makeDigit(+ch,r,{x,y:10+(r()-0.5)*size*0.15,size:sz});
    let mx=-1e9,mn=1e9;ds.forEach(s=>s.forEach(p=>{mx=Math.max(mx,p.x);mn=Math.min(mn,p.x);}));strokes.push(...ds);x=mx+size*(0.08+r()*0.35)-(mn-x)*0;}
  return strokes;
}
module.exports={rng,makeDigit,makeNumber,T};
