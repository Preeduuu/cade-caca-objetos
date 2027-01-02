# corpo inteiro na pose, para medir se algum ponto fica abaixo do chão
import numpy as np, json, struct, sys
G='gente/'
class P:
    def __init__(s,n):
        a=open(G+n+'.bin','rb').read(); l,b0=struct.unpack('<II',a[:8]); s.h=h=json.loads(a[8:8+l]); g=lambda i,t:np.frombuffer(a[b0+h['dir'][i][0]:b0+h['dir'][i][0]+h['dir'][i][1]],t)
        s.v=g(0,'<i2').reshape(-1,3)/12000.; s.si=g(3,'u1').reshape(-1,4); s.sp=g(4,'u1').reshape(-1,4)/255.; s.q=g(6,'<f2').astype(float).reshape(h['nf'],h['nb'],3,4)
    def pose(s,k,j,n=8):
        c=s.h['cl'][k]; f=c[0]+int(j/n*c[1])%c[1]; M=s.q[f]; v1=np.c_[s.v,np.ones(len(s.v))]; o=0
        for k in range(4): o=o+s.sp[:,k,None]*np.einsum('vij,vj->vi',M[s.si[:,k]],v1)
        return o/np.maximum(s.sp.sum(1),1e-6)[:,None]
