# corrige poses que entravam no chão: ponta do pé da flexão, quadril do abdominal e passos agachados
import sys,os; sys.path.insert(0,'ferramentas/poses')
import numpy as np, poses, esq, json, struct
from math import pi,sin,cos
from corpo import P as Pes
esq.G='gente/'
ns=sorted(f[:-4] for f in os.listdir('gente') if f.endswith('.bin'))
def minimo(p,M):
    v1=np.c_[p.v,np.ones(len(p.v))]; o=0
    for k in range(4): o=o+p.sp[:,k,None]*np.einsum('vij,vj->vi',M[p.si[:,k]],v1)
    return (o/np.maximum(p.sp.sum(1),1e-6)[:,None])
for n in ns:
    p=Pes(n)
    if 'supino' not in p.h.get('cl',{}): continue
    a,h,o,t,q=esq.le(n); J,e=esq.juntas(q); J[0]=np.array([0,(J[14][1]+J[18][1])/2+.0125*(J[4][1]/1.52),0])
    for A,B in ((6,10),(7,11),(8,12),(9,13),(14,18),(15,19),(16,20),(17,21)):
        m=(J[A]+J[B]*np.array([-1,1,1]))/2; J[A]=m; J[B]=m*np.array([-1,1,1])
    for b in (1,2,3,4,5): J[b][0]=0
    k=J[4][1]/1.5208
    s,c=h['cl']['flexao']
    for i in range(c):
        d=poses.P['flexao'](i/c); 
        # pé na ponta: a bola do pé fica na altura de repouso e os dedos ficam deitados no chão
        fp=1.15
        for l,hh,sg in (('aL',16,1),('aR',20,-1)):
            off=poses.rx(fp)@(J[hh+1]-J[hh]); bola=np.array([sg*.09*k,J[hh+1][1],-.74*k]); d[l]=tuple((bola-off)/k)
        d['fp']=fp; M=poses.monta(J,d,k)
        for hh in (16,20):
            W=M[hh+1,:,:3]@J[hh+1]+M[hh+1,:,3]; M[hh+1,:,:3]=np.eye(3); M[hh+1,:,3]=W-J[hh+1]
        mn=minimo(p,M)[:,1].min(); M[:,1,3]-=min(0,mn+.004); q[s+i]=M
    s,c=h['cl']['abdominal']; dy=0
    for i in range(c):
        d=poses.P['abdominal'](i/c); pel=np.array(d['pelabs'],float); dd=0
        for _ in range(4):
            d['pelabs']=tuple(pel+[0,dd,0]); M=poses.monta(J,d,k); mn=minimo(p,M)[:,1].min()
            if mn>-.006: break
            dd+=(-mn-.004)/k
        q[s+i]=M
    for cl in ('agacha','agachaAnda','carinho','senta','barra'):
        s,c=h['cl'][cl]; mn=min(minimo(p,q[s+i])[:,1].min() for i in range(0,c,max(1,c//6)))
        if mn<-.006 : q[s:s+c,:,1,3]-=mn+.004
    s,c=h['cl']['corre']; l=np.array([max(0,-minimo(p,q[s+i])[:,1].min()-.005) for i in range(c)]); l=np.maximum(l,np.roll(l,1)*.5+np.roll(l,-1)*.5); q[s:s+c,:,1,3]+=l[:,None]
    # sentado no vaso: o assento fica a 40 cm, os pés param no chão
    s,c=h['cl']['vaso']; mn=min(minimo(p,q[s+i])[:,1].min() for i in range(0,c,max(1,c//6))); dy=-.398-mn
    if abs(dy)>.006:
        for i in range(c):
            M=q[s+i]; d={'pelabs':tuple((M[0,:,:3]@J[0]+M[0,:,3])/k),'jL':(.25,1,.6),'jR':(-.25,1,.6)}
            from math import atan2
            # mesma bacia, tornozelos mais altos
            N=poses.monta(J,dict(d,pr=(0,0,0),**{a:tuple((M[b,:,:3]@J[b]+M[b,:,3]+np.array([0,dy,0]))/k) for a,b in (('aL',16),('aR',20))}),k); q[s+i,14:]=N[14:]
    b=q.astype(np.float16).tobytes(); assert len(b)==t and np.isfinite(q).all(); a[o:o+t]=b; open('gente/'+n+'.bin','wb').write(a)
