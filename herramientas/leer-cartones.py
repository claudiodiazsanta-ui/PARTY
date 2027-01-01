"""Fabrica la red que lee cartones de bingo en una foto (juegos/bingo/js/leer-red.js). No hace falta para jugar.
Dibuja cartones de mentira con cientos de letras, colores, sombras y perspectivas, y aprende de ellos. No usa fotos de nadie.
Uso, desde la raíz del repositorio: python3 herramientas/leer-cartones.py [segundos]     (pip install torch opencv-python pillow numpy)"""
import random,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
S=32
def numeros(r):
    while True:
        cu=[1]*9; 
        for _ in range(6):
            c=r.choice([i for i in range(9) if cu[i]<3]); cu[c]+=1
        M=[[0]*9 for _ in range(3)]
        for c in range(9):
            b=list(range(1,10)) if c==0 else list(range(80,91)) if c==8 else list(range(c*10,c*10+10))
            for f,n in zip(sorted(r.sample(range(3),cu[c])),sorted(r.sample(b,cu[c]))): M[f][c]=n
        if all(sum(1 for x in f if x)==5 for f in M): return M
def carton(r,fuentes,suave=1.0):
    M=numeros(r); cw=r.randint(70,104); ch=r.randint(66,112); m=r.randint(14,60); W=cw*9+2*m; H=ch*3+2*m
    base=np.array([r.randint(185,255) for _ in range(3)]); 
    if r.random()<.5: base=np.array([r.randint(228,255)]*3)
    osc=tuple(r.randint(0,130) for _ in range(3)); 
    if r.random()<.3: osc=(r.randint(0,50),)*3
    if r.random()<.25: osc=(r.randint(190,235),r.randint(60,120),r.randint(90,150))
    num=osc if r.random()<.6 else tuple(r.randint(0,80) for _ in range(3))
    im=Image.new('RGB',(W,H),tuple(int(x) for x in base)); d=ImageDraw.Draw(im)
    f=None
    path=r.choice(fuentes); sz=int(ch*r.uniform(.62,1.0)); f=ImageFont.truetype(path,sz); est=r.uniform(.62,1.1)
    rell=r.choice(['liso','liso','dib','dib','nada','claro','rayas']); lin=r.choice([0,1,2,3,4]); lc=osc if r.random()<.7 else tuple(int(x*.6) for x in base)
    casilla=tuple(int(min(255,x+r.randint(0,25))) for x in base)
    sel=Image.new('L',(cw*2,ch*2),0); q=ImageDraw.Draw(sel); t=r.randint(0,4)
    if t==0: q.ellipse([cw*.3,ch*.5,cw*1.7,ch*1.5],outline=255,width=5); q.ellipse([cw*.6,ch*.7,cw*1.3,ch*1.3],outline=200,width=4)
    elif t==1: q.polygon([(cw*.3,ch*1.5),(cw,ch*.5),(cw*1.7,ch*1.5)],fill=210)
    elif t==2: 
        for _ in range(9): q.line([r.randint(0,cw*2),r.randint(0,ch*2),r.randint(0,cw*2),r.randint(0,ch*2)],fill=220,width=5)
    elif t==3: q.text((cw*.3,ch*.5),r.choice(['BINGO','★','LOTO','&','♣']),fill=230,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',int(ch*.5)))
    else: q.ellipse([cw*.5,ch*.4,cw*1.5,ch*1.6],fill=200)
    sel=sel.resize((cw,ch))
    for a in range(3):
        for c in range(9):
            x=m+c*cw; y=m+a*ch; n=M[a][c]
            if n:
                d.rectangle([x,y,x+cw,y+ch],fill=casilla); s=str(n); bb=d.textbbox((0,0),s,font=f); w=max(1,bb[2]-bb[0]); h=max(1,bb[3]-bb[1])
                g=Image.new('L',(w+4,h+4),0); ImageDraw.Draw(g).text((2-bb[0],2-bb[1]),s,fill=255,font=f); nw=int((w+4)*est); nh=h+4; k=min(1,cw*.9/nw,ch*.86/nh); g=g.resize((max(4,int(nw*k)),max(4,int(nh*k))),Image.BILINEAR)
                px=x+(cw-g.size[0])//2+int(r.gauss(0,cw*.03)); py=y+(ch-g.size[1])//2+int(r.gauss(0,ch*.04)); im.paste(Image.new('RGB',g.size,num),(px,py),g)
            elif rell!='nada':
                col=osc if rell!='claro' else tuple(int((b*2+o)/3) for b,o in zip(base,osc)); d.rectangle([x,y,x+cw,y+ch],fill=col)
                if rell=='dib' or (rell=='claro' and t<3): im.paste(Image.new('RGB',(cw,ch),tuple(int(o*.45+b*.55) for o,b in zip(osc,base))),(x,y),sel)
                if rell=='rayas':
                    for i in range(-ch,cw,9): d.line([max(x,x+i),y+max(0,-i),min(x+cw,x+i+ch),y+min(ch,cw-i)],fill=tuple(int(b) for b in base),width=3)
    if lin:
        for c in range(10): d.line([m+c*cw,m,m+c*cw,m+3*ch],fill=lc,width=lin)
        for a in range(4): d.line([m,m+a*ch,m+9*cw,m+a*ch],fill=lc,width=lin)
    if r.random()<.5: d.rectangle([m-5,m-5,m+9*cw+5,m+3*ch+5],outline=osc,width=r.randint(1,4))
    if r.random()<.25: # rotulador o fichas encima
        for _ in range(r.randint(1,3)): d.line([m+r.randint(0,9*cw),m+r.randint(0,3*ch),m+r.randint(0,9*cw),m+r.randint(0,3*ch)],fill=osc,width=1)
    A=np.asarray(im); 
    P=np.float32([[m,m],[m+9*cw,m],[m+9*cw,m+3*ch],[m,m+3*ch]]); tam=r.choice([r.randint(260,500),r.randint(450,800)]); k=tam/W
    Q=np.float32([[x*k,y*k] for x,y in [(0,0),(W,0),(W,H),(0,H)]]); j=.09*suave*tam
    Q+=np.float32([[r.uniform(-j,j),r.uniform(-j,j)*.6] for _ in range(4)]); an=r.uniform(-.45,.45)*suave; R=np.float32([[np.cos(an),-np.sin(an)],[np.sin(an),np.cos(an)]]); Q=Q@R.T; Q-=Q.min(0)-20; sh=(Q.max(0)+20).astype(int)
    T=cv2.getPerspectiveTransform(np.float32([[0,0],[W,0],[W,H],[0,H]]),Q)
    if k<.6: A=cv2.GaussianBlur(A,(0,0),.5/k*.8)
    fo=[r.randint(20,220) for _ in range(3)]; I=cv2.warpPerspective(A,T,(int(sh[0]),int(sh[1])),flags=cv2.INTER_LINEAR,borderValue=fo).astype(np.float32)
    h,w=I.shape[:2]; yy,xx=np.mgrid[0:h,0:w]; a=r.uniform(0,6.28); g=1+r.uniform(0,.45)*((xx/w-.5)*np.cos(a)+(yy/h-.5)*np.sin(a)); 
    if r.random()<.3: g=g*np.where((xx/w-.5)*np.cos(a+1)+(yy/h-.5)*np.sin(a+1)>r.uniform(-.4,.4),1,r.uniform(.55,.85))
    I=I*g[...,None]*r.uniform(.55,1.08); b=r.uniform(0,1.5)*(1 if r.random()<.7 else 1.8)*(tam/800+.35)
    if b>.3: I=cv2.GaussianBlur(I,(0,0),b)
    I+=np.random.default_rng(r.randrange(1<<30)).normal(0,r.uniform(0,9),I.shape); I=np.clip(I,0,255).astype(np.uint8)
    _,e=cv2.imencode('.jpg',I,[1,r.randint(35,95)]); I=cv2.imdecode(e,1); E=(T@np.c_[P,np.ones(4)].T).T; E=(E[:,:2]/E[:,2:]).astype(np.float32); return I,E,M
ME=.06
def casillas(I,E):
    """recorta las 27 casillas de 32×32 a partir de las cuatro esquinas; la pantalla (leer.js) hace lo mismo"""
    g=(I[...,0]*.299+I[...,1]*.587+I[...,2]*.114).astype(np.float32); W=9*S*2;H=3*S*2
    o=[]; T=cv2.getPerspectiveTransform(np.float32([[0,0],[9,0],[9,3],[0,3]]),E)
    u=(np.arange(S*2)+.5)/(S*2)*(1+2*ME)-ME; cx=(np.arange(9)[:,None]+u).ravel(); cy=(np.arange(3)[:,None]+u).ravel(); X,Y=np.meshgrid(cx,cy); w=T[2,0]*X+T[2,1]*Y+T[2,2]
    mx=((T[0,0]*X+T[0,1]*Y+T[0,2])/w).astype(np.float32); my=((T[1,0]*X+T[1,1]*Y+T[1,2])/w).astype(np.float32); q=cv2.remap(g,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); q=q.reshape(3*S,2,9*S,2).mean((1,3))
    me,sd=q.mean(),max(q.std(),8); c=q.reshape(3,S,9,S).transpose(0,2,1,3).reshape(27,S,S); m=c.mean((1,2),keepdims=True); s=np.maximum(c.std((1,2),keepdims=True),8); return np.stack([(c-m)/s,(c-me)/sd],1).astype(np.float32)
def lote(a):
    sem,n,fu=a; r=random.Random(sem); X=[];U=[]
    for _ in range(n):
        I,E,M=carton(r,fu); 
        al=np.linalg.norm(E[3]-E[0])/3; an=np.linalg.norm(E[1]-E[0])/9; E2=E+np.float32([[r.gauss(0,an*.07),r.gauss(0,al*.07)] for _ in range(4)]); X.append((casillas(I,E2)*40).clip(-127,127).astype(np.int8)); U+=[x for f in M for x in f]
    return np.concatenate(X),np.array(U,np.int16)

import subprocess,random
from PIL import ImageFont
bad=('emoji','mono','cjk','ipa','symbol','dingbat','zapf','d05','math','arabic','hebrew','thai','music','naskh','loma','z003','chancery')
L=[]
for l in subprocess.run(['fc-list',':','file','lang'],capture_output=True,text=True).stdout.splitlines():
    f=l.split(':')[0]; b=f.lower()
    if any(x in b for x in bad) or not b.endswith(('.ttf','.otf','.t1','.pfb')): continue
    if 'noto' in b and not any(x in b for x in('notosans-','notoserif-','notosansdisplay-','notoserifdisplay-')): continue
    if any(x in b for x in('thin','hairline','extralight')): continue
    try:
        g=ImageFont.truetype(f,40)
        if len({bytes(g.getmask(c)) for c in '0123456789'})<10: continue
        if g.getlength('8')<8 : continue
    except Exception: continue
    L.append(f)
L=sorted(set(L)); random.Random(3).shuffle(L); PRU=L[:len(L)//7]; ENT=L[len(L)//7:]

import numpy as np,torch,time,sys,multiprocessing as mp,torch.nn as nn,torch.nn.functional as F
class Red(nn.Module):
    def __init__(s):
        super().__init__(); s.a=nn.Conv2d(2,12,3,padding=1); s.b=nn.Conv2d(12,24,3,padding=1); s.c=nn.Conv2d(24,40,3,padding=1); s.d=nn.Linear(640,72); s.e=nn.Linear(72,21)
    def forward(s,x):
        x=F.max_pool2d(F.relu(s.a(x)),2); x=F.max_pool2d(F.relu(s.b(x)),2); x=F.max_pool2d(F.relu(s.c(x)),2); x=F.relu(s.d(F.dropout(x.flatten(1),.15,s.training))); return s.e(x)
def perd(o,u):
    h=u>0; l=F.binary_cross_entropy_with_logits(o[:,0],(~h).float()); return l+F.cross_entropy(o[h,1:11],u[h]%10)+.5*F.cross_entropy(o[h,11:21],u[h]//10)
if __name__=='__main__':
    t0=time.time(); dur=float(sys.argv[1]) if len(sys.argv)>1 else 600; torch.set_num_threads(2); cv2.setNumThreads(1)
    R=Red(); 
    if len(sys.argv)>2: R.load_state_dict(torch.load('red.pt'))
    op=torch.optim.AdamW(R.parameters(),2e-3 if len(sys.argv)<3 else 1e-3,weight_decay=1e-3); B0=op.param_groups[0]['lr']; po=mp.Pool(3); sem=int(t0)%1000000*1000
    gen=po.imap_unordered(lote,((sem+i,20,ENT) for i in range(10**6)),1); Xs=[];Us=[];it=0
    XP,UP=lote((7,150,PRU)); XP=torch.tensor(XP).float()/40; UP=torch.tensor(UP).long()
    while time.time()-t0<dur:
        for g in op.param_groups: g['lr']=B0*max(.03,1-(time.time()-t0)/dur)
        x,u=next(gen); Xs.append(x);Us.append(u); 
        if len(Xs)>500: k=random.randrange(500); Xs[k]=Xs.pop(); Us[k]=Us.pop()
        for _ in range(14):
            i=[random.randrange(len(Xs)) for _ in range(6)]; X=np.concatenate([Xs[j][::4 if 0 else 1] for j in i]); U=np.concatenate([Us[j] for j in i]); s=np.random.permutation(len(X))[:384]; X=torch.tensor(X[s]).float()/40; U=torch.tensor(U[s]).long(); l=perd(R(X),U); op.zero_grad(); l.backward(); op.step(); it+=1
        if it%700==0:
            R.eval()
            with torch.no_grad(): o=R(XP); h=UP>0; print(int(time.time()-t0),it,round(l.item(),3),'vacia',((o[:,0]<0)==h).float().mean().item(),'unid',(o[h,1:11].argmax(1)==UP[h]%10).float().mean().item(),flush=True)
            R.train(); torch.save(R.state_dict(),'red.pt')
    torch.save(R.state_dict(),'red.pt'); po.terminate()
    import base64,json
    R=Red();R.load_state_dict(torch.load('red.pt'));d=R.state_dict();B=b'';C=[]
    for k in 'abcde':
        for s,t in (('weight','k'),('bias','b')):
            w=d[k+'.'+s].numpy().ravel();e=float(np.abs(w).max()/127);B+=np.round(w/e).astype(np.int8).tobytes();C.append([k+t,len(w),float('%.6g'%e)])
    open('juegos/bingo/js/leer-red.js','w').write('/* red propia que lee las casillas; la fabrica herramientas/leer-cartones.py */\nwindow.LEER_RED='+json.dumps({'c':C,'b':base64.b64encode(B).decode()},separators=(',',':'))+';\n');print(len(B))
