# Trains a small digit CNN on MNIST with child-handwriting-style augmentation
# and exports int8-quantised weights for the plain-JS recognizer (js/recognizer.js).
import gzip, numpy as np, torch, torch.nn as nn, torch.nn.functional as F, json, struct, time, os
torch.set_num_threads(os.cpu_count())
torch.manual_seed(1); np.random.seed(1)
def load(img, lab):
    with gzip.open(img) as f: X = np.frombuffer(f.read(), np.uint8, offset=16).reshape(-1,1,28,28)
    with gzip.open(lab) as f: Y = np.frombuffer(f.read(), np.uint8, offset=8)
    return torch.tensor(X, dtype=torch.float32)/255., torch.tensor(Y, dtype=torch.long)
Xtr,Ytr = load('train-images-idx3-ubyte.gz','train-labels-idx1-ubyte.gz')
Xte,Yte = load('t10k-images-idx3-ubyte.gz','t10k-labels-idx1-ubyte.gz')
if os.path.exists('syn.x'):  # synthetic German-style stroke digits rendered by the JS rasterizer
    Xs=torch.tensor(np.fromfile('syn.x',np.uint8).reshape(-1,1,28,28),dtype=torch.float32)/255.; Ys=torch.tensor(np.fromfile('syn.y',np.uint8),dtype=torch.long)
    Xtr=torch.cat([Xtr,Xs]); Ytr=torch.cat([Ytr,Ys]); print('train size',len(Ytr))
NT=len(Ytr)
class Net(nn.Module):
    def __init__(s):
        super().__init__()
        s.c1=nn.Conv2d(1,16,3,padding=1); s.c2=nn.Conv2d(16,32,3,padding=1); s.c3=nn.Conv2d(32,64,3,padding=1)
        s.f1=nn.Linear(64*3*3,128); s.f2=nn.Linear(128,10); s.d=nn.Dropout(0.3)
    def forward(s,x):
        x=F.max_pool2d(F.relu(s.c1(x)),2); x=F.max_pool2d(F.relu(s.c2(x)),2); x=F.max_pool2d(F.relu(s.c3(x)),2)
        return s.f2(s.d(F.relu(s.f1(x.flatten(1)))))
def augment(x):
    B=x.shape[0]
    ang=(torch.rand(B)*2-1)*0.30            # +-17 deg
    sc=1+(torch.rand(B)*2-1)*0.18          # scale
    shx=(torch.rand(B)*2-1)*0.25           # shear (slanted writing)
    asp=1+(torch.rand(B)*2-1)*0.15         # squash/stretch
    tx=(torch.rand(B)*2-1)*0.12; ty=(torch.rand(B)*2-1)*0.12
    c,s=torch.cos(ang),torch.sin(ang)
    A=torch.zeros(B,2,3)
    A[:,0,0]=c/sc*asp; A[:,0,1]=(-s+shx)/sc; A[:,1,0]=s/sc; A[:,1,1]=c/sc/asp; A[:,0,2]=tx; A[:,1,2]=ty
    g=F.affine_grid(A,x.shape,align_corners=False); x=F.grid_sample(x,g,align_corners=False,padding_mode='zeros')
    r=torch.rand(B)
    dil=F.max_pool2d(x,3,1,1); ero=-F.max_pool2d(-x,3,1,1)
    x=torch.where((r<0.30).view(B,1,1,1),dil,x)                 # thick marker strokes
    x=torch.where(((r>=0.30)&(r<0.40)).view(B,1,1,1),ero*1.3,x)  # thin strokes
    x=x*(0.75+0.5*torch.rand(B,1,1,1))                           # intensity
    return x.clamp(0,1)
net=Net(); opt=torch.optim.Adam(net.parameters(),1e-3)
EP=int(os.environ.get('EP','10')); sched=torch.optim.lr_scheduler.OneCycleLR(opt,3e-3,total_steps=EP*(NT//128+1))
def evaluate(X,Y):
    net.eval()
    with torch.no_grad(): return (net(X).argmax(1)==Y).float().mean().item()
for ep in range(EP):
    net.train(); perm=torch.randperm(NT); t=time.time()
    for i in range(0,NT,128):
        idx=perm[i:i+128]; xb=augment(Xtr[idx]); yb=Ytr[idx]
        loss=F.cross_entropy(net(xb),yb,label_smoothing=0.05); opt.zero_grad(); loss.backward(); opt.step(); sched.step()
    print(f'ep {ep} loss {loss.item():.3f} test {evaluate(Xte,Yte):.4f} aug-test {evaluate(augment(Xte),Yte):.4f} {time.time()-t:.0f}s',flush=True)
torch.save(net.state_dict(),'net.pt')
# export: int8 per-tensor symmetric quantisation
out=[]; meta=[]
for name,p in net.state_dict().items():
    a=p.numpy().astype(np.float32).ravel(); scale=float(np.abs(a).max()/127) or 1.0
    q=np.round(a/scale).clip(-127,127).astype(np.int8)
    meta.append({'name':name,'shape':list(p.shape),'scale':scale,'offset':sum(len(o) for o in out),'len':len(q)}); out.append(q.tobytes())
os.makedirs('../model',exist_ok=True)
open('../model/digits.bin','wb').write(b''.join(out)); json.dump(meta,open('../model/digits.json','w'))
# also dump 2000 test images for the JS parity test
np.save('test_x.npy',(Xte[:2000].numpy()*255).astype(np.uint8)); np.save('test_y.npy',Yte[:2000].numpy())
print('exported',sum(len(o) for o in out),'bytes')
