// node gen_synth.js seed count out.bin  -> uint8 images (784 each) + labels via JS rasterizer
const fs=require('fs'),R=require('../js/recognizer.js'),S=require('./synth.js');
const [seed,count,out]=[+process.argv[2],+process.argv[3],process.argv[4]];const r=S.rng(seed);
const X=Buffer.alloc(count*784),Y=Buffer.alloc(count);
for(let i=0;i<count;i++){const d=i%10;const st=S.makeDigit(d,r,{size:60+r()*120});const img=R.rasterize(st,{radius:0.9+r()*0.7});for(let k=0;k<784;k++)X[i*784+k]=Math.round(img[k]*255);Y[i]=d;}
fs.writeFileSync(out+'.x',X);fs.writeFileSync(out+'.y',Y);
