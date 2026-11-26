// Tests the JS recognizer: (1) parity on real MNIST test images, (2) synthetic stroke digits, (3) multi-digit numbers.
const fs=require('fs'),R=require('../js/recognizer.js'),S=require('./synth.js');
R.loadWeights(fs.readFileSync('../model/digits.bin').buffer.slice(0),JSON.parse(fs.readFileSync('../model/digits.json')));
function npy(f){const b=fs.readFileSync(f);const hl=b.readUInt16LE(8);return b.subarray(10+hl);}
const X=npy('test_x.npy'),Y=npy('test_y.npy').length===2000*8?null:null;
const yb=fs.readFileSync('test_y.npy');const yh=yb.readUInt16LE(8);const Yv=new BigInt64Array(yb.buffer.slice(yb.byteOffset+10+yh,yb.byteOffset+yb.length));
const zlib=require('zlib');const TX=zlib.gunzipSync(fs.readFileSync('t10k-images-idx3-ubyte.gz')).subarray(16),TY=zlib.gunzipSync(fs.readFileSync('t10k-labels-idx1-ubyte.gz')).subarray(8);
let ok=0,N=10000;for(let i=0;i<N;i++){const img=new Float32Array(784);for(let k=0;k<784;k++)img[k]=TX[i*784+k]/255;const p=R.predict(img);if(p.indexOf(Math.max(...p))===TY[i])ok++;}
console.log('MNIST test set (10000 real handwritten digits, JS int8 inference):',(ok/N*100).toFixed(2)+'%');
let t0=Date.now();for(let i=0;i<200;i++)R.predict(new Float32Array(784));console.log('JS inference time per digit (box CPU):',((Date.now()-t0)/200).toFixed(2)+' ms');
const r=S.rng(+process.argv[2]||12345);let sOk=0,sN=0,conf=Array.from({length:10},()=>Array(10).fill(0));
for(let i=0;i<3000;i++){const d=i%10;const st=S.makeDigit(d,r,{size:60+r()*120});const res=R.recognize(st);const g=res.digits.length===1?res.digits[0].best:-1;sN++;if(g===d)sOk++;if(g>=0)conf[d][g]++;}
console.log('Synthetic single digits (3000):',(sOk/sN*100).toFixed(2)+'%');
for(let d=0;d<10;d++)console.log(' ',d,conf[d].join(' '));
let mOk=0,mSeg=0,mLen=0,M=1500,lenient=0;for(let i=0;i<M;i++){const L=1+Math.floor(r()*4);let s='';for(let k=0;k<L;k++)s+=Math.floor(r()*10);if(s.length>1&&s[0]==='0')s='1'+s.slice(1);
 const st=S.makeNumber(s,r,60+r()*80);const res=R.recognize(st);if(res.digits.length===s.length)mSeg++;if(res.text===s)mOk++;if(R.matches(res,s))lenient++;}
console.log('Synthetic 1-4 digit numbers (1500): segmentation',(mSeg/M*100).toFixed(1)+'%, exact',(mOk/M*100).toFixed(1)+'%, accepted(lenient)',(lenient/M*100).toFixed(1)+'%');

let hOk=0;for(let i=0;i<2000;i++){const d=i%10;const res=R.recognize(S.makeDigit(d,r,{size:60+r()*120,hard:true}));if(res.digits.length===1&&res.digits[0].best===d)hOk++;}
console.log('Synthetic HARD single digits (2000, 1.7x more rotation/slant/wobble than training):',(hOk/20).toFixed(2)+'%');
