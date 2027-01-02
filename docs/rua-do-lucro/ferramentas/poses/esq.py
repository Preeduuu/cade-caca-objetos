import struct,json,numpy as np,os
import sys; G=sys.argv[1].rstrip('/')+'/' if len(sys.argv)>1 else 'gente/'
PAI=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20]
def le(f):
    a=bytearray(open(G+f+'.bin','rb').read()); n,b0=struct.unpack('<II',a[:8]); h=json.loads(a[8:8+n]); o,t=h['dir'][6]
    q=np.frombuffer(bytes(a[b0+o:b0+o+t]),np.float16).astype(float).reshape(h['nf'],h['nb'],3,4); return a,h,b0+o,t,q
def juntas(q):
    J=np.zeros((22,3)); R=q[...,:3]; t=q[...,3]; c=[]
    for b in range(1,22):
        p=PAI[b]; A=(R[:,p]-R[:,b]).reshape(-1,3); y=(t[:,b]-t[:,p]).reshape(-1); s=np.linalg.lstsq(A,y,rcond=None); J[b]=s[0]; c.append(np.abs(A@s[0]-y).max())
    return J,max(c)
def mundo(q,J): return np.einsum('fbij,bj->fbi',q[...,:3],J)+q[...,3]
