"""Refaz as poses montadas dos personagens: pé no chão, mão no lugar, cotovelo e joelho dobrando para o lado certo.
Cada arquivo gente/*.bin guarda 634 quadros de 22 ossos. Aqui cada gesto é descrito por alvos (bacia, coluna, mãos, pés)
e os braços e pernas são resolvidos por cinemática inversa no esqueleto daquela pessoa."""
import sys
from esq import *
from math import sin,cos,pi
v=lambda *a:np.array(a,float)
def un(a): n=np.linalg.norm(a); return a/n if n>1e-9 else a
def rx(a): c,s=cos(a),sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a): c,s=cos(a),sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a): c,s=cos(a),sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
eu=lambda e: ry(e[1])@rx(e[0])@rz(e[2])
def base(d,p): x=un(d); y=p-x*(p@x); y=un(y); return np.stack([x,y,np.cross(x,y)],1)
suave=lambda x:(lambda k:k*k*(3-2*k))(min(1,max(0,x)))
def volta(u,a,b,c,d): return suave((u-a)/(b-a)) if u<b else 1. if u<c else 1-suave((u-c)/(d-c))
def ik(o,alvo,la,lb,polo):
    d=alvo-o; D=np.linalg.norm(d); D2=min(max(D,abs(la-lb)+.01),(la+lb)*.995); x=un(d); p=polo-x*(polo@x); p=un(p) if np.linalg.norm(p)>1e-6 else v(0,0,1)
    c=(la*la+D2*D2-lb*lb)/(2*la*D2); s=max(0,1-c*c)**.5; m=o+x*la*c+p*la*s; return m,o+x*D2
S_=lambda u,k=1:sin(2*pi*k*u); C_=lambda u,k=1:cos(2*pi*k*u)
# mão: (quadro, x,y,z) com quadro w=mundo, c=peito (origem no pescoço), h=cabeça. medidas do corpo de referência (1,70 m)
def parado(u): return dict(pel=(0,-.012,0),L=('w',.27,.88,.03),R=('w',-.27,.88,.03))
P={}
def p(n):
    def f(g): P[n]=g; return g
    return f
@p('soco')
def _(u):
    a=volta(u,.0,.13,.17,.34); b=volta(u,.45,.6,.64,.84); q=.02*S_(u,2); g=lambda e,g0,g1:tuple(g0[i]+(g1[i]-g0[i])*e for i in range(3))
    return dict(pel=(0,-.07+q,.02*(a+b)),pr=(0,-.35+.1*a+.55*b,0),sp=(.1,.0+.15*a+.35*b,0),cab=(.05,.25-.1*a-.6*b,0),L=('w',*g(a,(.13,1.36,.33),(.03,1.45,.68))),R=('w',*g(b,(-.13,1.38,.24),(-.02,1.44,.66))),eL=(.5,-1,-.2),eR=(-.5,-1,-.2),pL=(.11,0,.2),pR=(-.15,0,-.2),yR=-.6,yL=-.1)
@p('halter')
def _(u):
    a=volta(u,0,.2,.25,.48); b=volta(u,.5,.7,.75,.98); g=lambda e,s:('w',s*(.27-.03*e),.9+.44*sin(e*pi/2)*1,.06+.25*sin(e*pi)*.75+.13*e)
    return dict(punho=.6,pel=(0,-.025,0),sp=(-.03,0,.03*(a-b)),L=g(a,1),R=g(b,-1),eL=(.15,-.5,-1),eR=(-.15,-.5,-1),mL=((0,-1+2*a,.6+.01),(0,.2,1)),mR=((0,-1+2*b,.6+.01),(0,.2,1)),pL=(.14,0,0),pR=(-.14,0,0))
@p('supino')
def _(u):
    e=(1-C_(u))/2
    return dict(punho=.6,pel=(0,-.24,0),pr=(-pi/2,0,0),sp=(0,0,0),L=('w',.33,.88+.33*e,-.44-.05*e),R=('w',-.33,.88+.33*e,-.44-.05*e),eL=(.8,-1,.25),eR=(-.8,-1,.25),mL=((0,.6,-.8),(0,.8,.6)),mR=((0,.6,-.8),(0,.8,.6)),aL=(.27,.10,.36),aR=(-.27,.10,.36),jL=(.35,1,.5),jR=(-.35,1,.5),yL=.25,yR=-.25)
@p('flexao')
def _(u):
    e=(1+C_(u))/2; sh=.21+.32*e; an=(0,.13,-.83); t=np.arcsin((sh-.13)/1.33); c,s=cos(t),sin(t)
    return dict(pelabs=(0,.13+.795*s,-.83+.795*c),pr=(pi/2-t,0,0),cab=(-.45,0,0),L=('w',.30,.055,-.83+1.33*c+.03),R=('w',-.30,.055,-.83+1.33*c+.03),eL=(.9,.5,-1),eR=(-.9,.5,-1),mL=((-.1,-.05,1),(0,-1,0)),mR=((.1,-.05,1),(0,-1,0)),aL=(.09,.13,-.83),aR=(-.09,.13,-.83),jL=(0,-1,.2),jR=(0,-1,.2),fp=1.15)
@p('abdominal')
def _(u):
    e=(1-C_(u))/2; e=e*e*(3-2*e)
    return dict(pelabs=(0,.125,0),pr=(-pi/2+.45*e,0,0),sp=(.15+.85*e,0,0),cab=(.25+.1*e,0,0),L=('h',.13,.03,-.09),R=('h',-.13,.03,-.09),eL=(1,.25,.25),eR=(-1,.25,.25),aL=(.13,.10,.47),aR=(-.13,.10,.47),jL=(.05,1,.1),jR=(-.05,1,.1))
@p('yoga')
def _(u):
    q=.012*S_(u); return dict(pel=(-.06,-.012,0),pr=(0,0,.02),sp=(0,0,-.03+q),L=('w',.035+q,1.97,.03),R=('w',-.035+q,1.97,.03),eL=(1,0,.1),eR=(-1,0,.1),mL=((0,1,0),(-1,0,0)),mR=((0,1,0),(1,0,0)),aR=(-.07,.10,-.01),aL=(.03,.52,.04),jL=(1,-.1,.35),fpL=.9)
@p('banho')
def _(u):
    a=volta(u,0,.12,.45,.55); r=lambda f:(.035*S_(u,4)+0*f)
    return dict(pel=(.01*S_(u),-.02,0),sp=(.04,.05*S_(u),0),cab=(-.12+.1*a,.08*S_(u),0),L=('h',.09+r(0),.13+.02*C_(u,4),.02) if 1 else None,R=('c',-.05+.22*a+0*u+.05*S_(u,3),-.2+.05*C_(u,3),.17) if u>.5 else ('h',-.09+r(0),.13-.02*C_(u,4),.02),eL=(1,.2,.3),eR=(-1,-.4,.3))
@p('danca')
def _(u):
    s=S_(u); b=C_(u,2); k=.5
    return dict(pel=(.075*s,-.065-.025*b,0),pr=(0,.10*s,-.09*s),sp=(.05,-.28*s,.16*s),cab=(.02,.14*s,-.06*s),L=('w',.33+.05*s,1.13+.16*s,.25),R=('w',-.33+.05*s,1.13-.16*s,.25),eL=(.7,-1,-.5),eR=(-.7,-1,-.5),pL=(.15,.055*max(0,-s)**2,.03*max(0,-s)),pR=(-.15,.055*max(0,s)**2,.03*max(0,s)),fpL=.35*max(0,-s)**2,fpR=.35*max(0,s)**2)
@p('danca2')
def _(u):
    s=S_(u); b=C_(u,2)
    return dict(pel=(.05*s,-.085-.03*b,0),pr=(0,.16*s,-.06*s),sp=(.02,.12*s,.10*s),cab=(-.05,-.05*s,.05*s),L=('w',.34+.03*s,1.50+.22*s,.16),R=('w',-.34+.03*s,1.50-.22*s,.16),eL=(1,-.6,-.1),eR=(-1,-.6,-.1),pL=(.19,0,.02),pR=(-.19,0,.02),yL=.25,yR=-.25,fpL=.28*max(0,-s),fpR=.28*max(0,s),hlL=1,hlR=1)
@p('tchau')
def _(u): return dict(pel=(-.01,-.012,0),sp=(0,0,.03),cab=(0,-.05,-.05),L=('w',.27,.88,.03),R=('w',-.40-.09*S_(u),1.70-.02*C_(u,2),.12),eR=(-1,-1,-.2),mR=((-.25*S_(u),1,.05),(0,0,1)))
@p('palmas')
def _(u):
    a=.5-.5*C_(u); return dict(pel=(0,-.012,0),sp=(.03,0,0),L=('w',.03+.11*a,1.25,.34),R=('w',-.03-.11*a,1.25,.34),eL=(1,-1,-.2),eR=(-1,-1,-.2),mL=((-.25,.45,1),(-1,0,0)),mR=((.25,.45,1),(1,0,0)))
@p('comemora')
def _(u):
    b=C_(u); return dict(pel=(0,-.07-.05*b,0),sp=(-.08,0,0),cab=(-.18,0,0),L=('w',.36,1.76-.08*b,.08),R=('w',-.36,1.76-.08*b,.08),eL=(1,-.5,.1),eR=(-1,-.5,.1),mL=((.1,1,.1),(0,0,1)),mR=((-.1,1,.1),(0,0,1)),pL=(.15,0,0),pR=(-.15,0,0))
@p('risada')
def _(u):
    b=S_(u,2); return dict(pel=(0,-.045,-.05),pr=(.12,0,0),sp=(.24+.05*b,0,0),cab=(-.28+.08*b,0,0),L=('c',.05,-.36,.16),R=('c',-.05,-.33,.17),eL=(1,-.3,-.1),eR=(-1,-.3,-.1),pL=(.14,0,0),pR=(-.14,0,0))
@p('choro')
def _(u):
    b=.02*S_(u,2); return dict(pel=(0,-.025,-.02),sp=(.2+b,0,0),cab=(.42+b,0,0),L=('h',.055,.045,.13),R=('h',-.055,.045,.13),eL=(.6,-1,.1),eR=(-.6,-1,.1),mL=((-.2,1,0),(0,0,-1)),mR=((.2,1,0),(0,0,-1)))
@p('reverencia')
def _(u):
    e=volta(u,.05,.42,.58,.95); return dict(pel=(0,-.015-.03*e,-.12*e),pr=(.45*e,0,0),sp=(.45*e,0,0),cab=(.15*e,0,0),R=('c',.27*0-.24*(1-e)+.06*e,-.62*(1-e)-.34*e,.05+.13*e),L=('w',.27+.25*e,.88+.12*e,.03-.28*e),eR=(-1,-.5,-.1),eL=(.3,0,-1),pR=(-.11,0,.0),pL=(.11,0,-.0))
@p('dab')
def _(u):
    e=volta(u,.05,.28,.72,.96); f=1-e; return dict(pel=(-.04*e,-.012-.06*e,0),pr=(0,0,.05*e),sp=(.18*e,-.25*e,-.12*e),cab=(.45*e,-.35*e,-.1*e),L=('w',.27*f+.70*e,.88*f+1.66*e,.03+.12*e),R=('w',-.27*f+.10*e,.88*f+1.52*e,.03+.29*e),eL=(.2,-1,-.6),eR=(-1,.2*e-.2,.3),pL=(.11+.05*e,0,0),pR=(-.11-.05*e,0,0))
@p('coracao')
def _(u):
    b=.03*S_(u); return dict(pel=(0,-.012,0),cab=(.02,.05*S_(u),0),L=('w',.055,1.37,.34+b),R=('w',-.055,1.37,.34+b),eL=(1,-.45,0),eR=(-1,-.45,0),mL=((-.8,.55,.1),(0,-.3,-1)),mR=((.8,.55,.1),(0,-.3,-1)))
@p('cruza')
def _(u):
    b=.008*S_(u); return dict(pel=(-.02,-.012,0),pr=(0,0,.02),sp=(-.03,0,-.02),L=('c',-.15,-.27+b,.19),R=('c',.15,-.22+b,.235),eL=(1,-1,.25),eR=(-1,-1,.25),mL=((-1,.1,0),(0,0,-1)),mR=((1,.15,0),(0,0,-1)),pL=(.14,0,.03))
@p('facepalm')
def _(u):
    b=.1*S_(u,2); return dict(pel=(0,-.012,0),sp=(.07,0,0),cab=(.3,b,0),R=('h',-.02,.06,.13),L=('c',-.10,-.30,.19),eR=(-.5,-1,.35),eL=(1,-1,.2),mR=((.25,1,.1),(0,0,-1)),mL=((-1,.1,0),(0,0,-1)))
@p('varre')
def _(u):
    s=S_(u); return dict(pel=(.03*s,-.05,.02),pr=(0,.10*s,0),sp=(.20,.16*s,0),cab=(.18,-.1*s,0),L=('w',.10+.13*s,.98,.40),R=('w',-.10+.04*s,1.24,.30),eL=(1,-.9,-.3),eR=(-1,-.7,-.3),pL=(.14,0,.15),pR=(-.14,0,-.10),yR=-.35,fp=0)
@p('xixi')
def _(u): return dict(pel=(0,-.012,.02),sp=(-.03+.01*S_(u),0,0),cab=(.22,0,0),L=('w',.045,.90,.17),R=('w',-.045,.90,.17),eL=(1,0,-.5),eR=(-1,0,-.5),pL=(.15,0,0),pR=(-.15,0,0))
@p('abraca')
def _(u):
    e=volta(u,0,.2,.8,1.); b=.03*S_(u,2); return dict(pel=(0,-.02,.02*e),sp=(.10*e,.04*S_(u),0),cab=(.08*e,.2*e,0),L=('w',.27-.17*e,.9+.40*e,.05+.41*e),R=('w',-.27+.13*e,.9+.28*e+b,.05+.41*e),eL=(1,-.25,.1),eR=(-1,-.4,.1),mL=((-.8,0,.5),(0,0,-1)),mR=((.8,0,.5),(0,0,-1)))
@p('martela')
def _(u):
    e=volta(u,0,.5,.58,.74); g=lambda a,b:a+(b-a)*e; return dict(pel=(0,-.05,0),pr=(.05,0,0),sp=(.16-.10*e,-.12*e,0),cab=(.18,0,0),R=('w',g(-.10,-.27),g(1.02,1.50),g(.43,.12)),L=('w',.11,1.00,.40),eR=(-1,-.4,-.4),eL=(1,-1,-.2),pL=(.14,0,.12),pR=(-.14,0,-.08),yR=-.3)
@p('rega')
def _(u): return dict(pel=(0,-.03,0),sp=(.13,.05*S_(u),0),cab=(.2,0,0),R=('w',-.16+.07*S_(u),1.02+.01*C_(u,2),.40),L=('w',.27,.89,.06),eR=(-.8,-1,-.4),pR=(-.12,0,.08),pL=(.12,0,-.06))
@p('barra')
def _(u):
    e=(1-C_(u))/2; e=suave(e); y=-.012+.44*e; return dict(punho=.6,pel=(0,y,.02+.03*e),pr=(-.05*e,0,0),sp=(-.10*e,0,0),cab=(-.15*e,0,0),L=('w',.29,1.95,-.02),R=('w',-.29,1.95,-.02),eL=(.8,-1,-.3),eR=(-.8,-1,-.3),mL=((0,1,.15),(0,0,1)),mR=((0,1,.15),(0,0,1)),aL=(.10,.16+y*.97,-.10-.06*e),aR=(-.10,.16+y*.97,-.13-.06*e),fp=.5)
@p('pinta')
def _(u):
    return dict(pel=(0,-.02,0),sp=(.03,.08*S_(u),0),R=('w',-.10+.16*S_(u),1.36+.13*S_(u,2),.50),L=('w',.20,1.08,.28),eR=(-1,-1,-.2),eL=(1,-1,-.3),mL=((-.2,0,1),(0,1,0)),pL=(.13,0,.08),pR=(-.13,0,-.03))
@p('carinho')
def _(u): return dict(pel=(0,-.47,-.12),pr=(.25,0,0),sp=(.30,.05*S_(u),0),cab=(-.15,0,0),R=('w',-.08+.03*S_(u),.50+.03*C_(u),.46+.07*S_(u)),L=('w',.20,.58,.24),eR=(-1,-.3,-.3),eL=(1,0,-.3),mR=((0,-.25,1),(0,-1,0)),aL=(.14,.10,.10),aR=(-.13,.17,-.17),jL=(.3,.2,1),jR=(-.3,.1,1),fpR=.75)
@p('reza')
def _(u):
    b=.01*S_(u); return dict(pel=(0,-.012,0),sp=(.06+b,0,0),cab=(.32,0,0),L=('w',.03,1.26,.25),R=('w',-.03,1.26,.25),eL=(1,-.8,0),eR=(-1,-.8,0),mL=((-.1,1,.25),(-1,0,0)),mR=((.1,1,.25),(1,0,0)))
@p('pia')
def _(u):
    e=volta(u,.3,.5,.7,.95); r=.02*S_(u,3)*(1-e); f=1-e; return dict(pel=(0,-.035,-.08),pr=(.18,0,0),sp=(.25+.12*e,0,0),cab=(.18+.12*e,0,0),L=('w',.05+r,1.02*f+1.40*e,.44*f+.40*e),R=('w',-.05+r,1.02*f+1.40*e,.44*f+.40*e),eL=(1,-.7,-.1),eR=(-1,-.7,-.1),pL=(.13,0,-.02),pR=(-.13,0,-.02),mL=((-.3,.2+.8*e,1-e+.05),(0,.5*f,-e+.05)),mR=((.3,.2+.8*e,1-e+.05),(0,.5*f,-e+.05)))
@p('cata')
def _(u):
    e=volta(u,.05,.38,.5,.9); f=1-e; return dict(pel=(0,-.012-.36*e,-.16*e),pr=(.35*e,0,0),sp=(.42*e,0,0),cab=(-.1*e+.1,0,0),R=('w',-.24*f-.12*e,.92*f+.24*e,.06*f+.38*e),L=('w',.27*f+.20*e,.88*f+.55*e,.03*f+.26*e),eR=(-1,-.2,-.5),eL=(1,0,-.6),mR=((0,-1,.5),(0,0,-1)),pL=(.14,0,.08),pR=(-.14,0,-.04),yL=.15,yR=-.15)
SO_PERNA=['toca','pesca']

def monta(J,d,k):
    """devolve 22 matrizes 3x4 de pele para a pose d; k = escala do corpo"""
    R=[np.eye(3)]*22; W=J.copy(); V=lambda a:v(*a)*k
    pel=V(d['pelabs']) if 'pelabs' in d else J[0]+V(d.get('pel',(0,0,0))); W[0]=pel; R[0]=eu(d.get('pr',(0,0,0)))
    sp=np.array(d.get('sp',(0,0,0)),float)
    for b in (1,2,3): W[b]=W[b-1]+R[b-1]@(J[b]-J[b-1]); R[b]=R[b-1]@eu(sp/3)
    W[4]=W[3]+R[3]@(J[4]-J[3]); hd=np.array(d.get('cab',(0,0,0)),float); R[4]=R[3]@eu(hd*.4); W[5]=W[4]+R[4]@(J[5]-J[4]); R[5]=R[4]@eu(hd*.6)
    for l,(cl,s,lad) in {'L':(6,1,'L'),'R':(10,-1,'R')}.items():
        q,*a=d.get(l,('w',s*.27,.88,.03)); al=V(a); al=al if q=='w' else W[4]+R[3]@al if q=='c' else W[5]+R[5]@al
        W[cl]=W[3]+R[3]@(J[cl]-J[3]); W[cl+1]=W[cl]+R[3]@(J[cl+1]-J[cl]); u0=un(J[cl+1]-J[cl]); vu=al-W[cl+1]
        # a clavícula sobe um pouco quando a mão passa do ombro
        sobe=max(0,min(.45,(vu[1]/k-.05)*.8)); Rc=rz(s*sobe) if abs(R[0][1,1])>.5 else np.eye(3); R[cl]=Rc@R[3]; W[cl+1]=W[cl]+R[cl]@(J[cl+1]-J[cl])
        la=np.linalg.norm(J[cl+2]-J[cl+1]); lb=np.linalg.norm(J[cl+3]-J[cl+2]); polo=v(*d.get('e'+l,(s*.25,-.1,-1))); m,f=ik(W[cl+1],al,la,lb,polo); W[cl+2]=m; W[cl+3]=f
        r1=un(J[cl+2]-J[cl+1]); r2=un(J[cl+3]-J[cl+2]); n0=un(np.cross(r1,v(0,0,-1))); # dobradiça no repouso: cotovelo aponta para trás
        du=un(m-W[cl+1]); df=un(f-m); pp=m-(W[cl+1]+(f-W[cl+1])*((m-W[cl+1])@(f-W[cl+1]))/max(1e-9,(f-W[cl+1])@(f-W[cl+1]))); pp=un(pp) if np.linalg.norm(pp)>.004 else un(polo-du*(polo@du))
        R[cl+1]=base(du,pp)@base(r1,v(0,0,-1)).T; R[cl+2]=base(df,pp)@base(r2,v(0,0,-1)).T; R[cl+3]=R[cl+2]
        if 'm'+l in d:
            dr,pa=d['m'+l]; dr=un(v(*dr)); pa=v(*pa); r=un(J[cl+3]-J[cl+2]); palma=un(v(-s*.73,-.66,-.15)); alvoR=base(dr,pa)@base(r,palma).T
            # limita a torção do pulso a 75 graus em relação ao antebraço, e reparte um pouco com ele
            D=alvoR@R[cl+2].T; an=np.arccos(max(-1,min(1,(np.trace(D)-1)/2)))
            if an>1e-4:
                ax=un(v(D[2,1]-D[1,2],D[0,2]-D[2,0],D[1,0]-D[0,1])); tw=ax@df*an # torção ao longo do antebraço
                K=lambda a,x:np.eye(3)+sin(a)*(X:=np.array([[0,-x[2],x[1]],[x[2],0,-x[0]],[-x[1],x[0],0]]))+(1-cos(a))*X@X
                R[cl+2]=K(tw*.5,df)@R[cl+2]; D=alvoR@R[cl+2].T; an=np.arccos(max(-1,min(1,(np.trace(D)-1)/2))); ax=un(v(D[2,1]-D[1,2],D[0,2]-D[2,0],D[1,0]-D[0,1])); R[cl+3]=K(min(an,1.25),ax)@R[cl+2]
    for l,(h,s) in {'L':(14,1),'R':(18,-1)}.items():
        ca=d.get('a'+l); off=d.get('p'+l,(s*J[h+2][0]*s/k,0,0)); fp=d.get('fp'+l,d.get('fp',0)); y=d.get('y'+l,s*0.)
        al=V(ca) if ca else v(off[0]*k,J[h+2][1]+off[1]*k,J[h+2][2]+off[2]*k)
        if not ca and fp: al=al+v(0,.13*k*sin(fp),.13*k*(1-cos(fp))) # calcanhar sobe, ponta fica
        if 'pelabs' in d and l in 'LR' and ca: pass
        W[h]=W[0]+R[0]@(J[h]-J[0]); la=np.linalg.norm(J[h+1]-J[h]); lb=np.linalg.norm(J[h+2]-J[h+1]); polo=v(*d.get('j'+l,(s*.12+sin(y)*.5,0,1))); m,f=ik(W[h],al,la,lb,polo); W[h+1]=m; W[h+2]=f
        r1=un(J[h+1]-J[h]); r2=un(J[h+2]-J[h+1]); du=un(m-W[h]); df=un(f-m); w=f-W[h]; pp=m-(W[h]+w*((m-W[h])@w)/max(1e-9,w@w)); pp=un(pp) if np.linalg.norm(pp)>.004 else un(polo-du*(polo@du))
        R[h]=base(du,pp)@base(r1,v(0,0,1)).T; R[h+1]=base(df,pp)@base(r2,v(0,0,1)).T; R[h+2]=ry(y)@rx(fp); W[h+3]=W[h+2]+R[h+2]@(J[h+3]-J[h+2]); R[h+3]=ry(y)@rx(min(0,-fp*.0)) if not ca else R[h+2]
    M=np.zeros((22,3,4))
    for b in range(22): M[b,:,:3]=R[b]; M[b,:,3]=W[b]-R[b]@J[b]
    if d.get('punho'): # mão fechada: encurta os dedos e engrossa a palma (o corpo não tem osso de dedo)
        for b,s in ((9,1),(13,-1)):
            r=un(J[b]-J[b-1]); pa=v(-s*.73,-.66,-.15); pa=un(pa-r*(pa@r)); E=np.eye(3)-(1-d['punho'])*np.outer(r,r)+.35*np.outer(pa,pa); M[b,:,:3]=R[b]@E; M[b,:,3]=W[b]-M[b,:,:3]@J[b]
    return M

def refaz(f):
    a,h,o,t,q=le(f); J,e=juntas(q); J[0]=v(0,(J[14][1]+J[18][1])/2+.0125*(J[4][1]/1.52),0)
    for A,B in ((6,10),(7,11),(8,12),(9,13),(14,18),(15,19),(16,20),(17,21)): # esqueleto simétrico
        m=(J[A]*v(1,1,1)+J[B]*v(-1,1,1))/2; J[A]=m; J[B]=m*v(-1,1,1)
    for b in (1,2,3,4,5): J[b][0]=0
    k=J[4][1]/1.5208
    for n,g in P.items():
        s,c=h['cl'][n]
        for i in range(c): q[s+i]=monta(J,g(i/c),k)
    for n in SO_PERNA:
        s,c=h['cl'][n]
        for i in range(c):
            M=q[s+i].copy(); B=monta(J,dict(pel=(0,0,0)),k)
            # mantém o tronco e replanta os pés
            pel=M[0,:,:3]@J[0]+M[0,:,3]; d=dict(pelabs=tuple(pel/k)); N=monta(J,d,k); q[s+i,14:]=N[14:]
    b=q.astype(np.float16).tobytes(); assert len(b)==t and np.isfinite(q).all(); a[o:o+t]=b; return a,e
if __name__=='__main__':
    dest=sys.argv[1]; 
    for f in sorted(os.listdir(ORIG:=sys.argv[2])):
        if f.endswith('.bin'):
            import esq; esq.G=ORIG+'/'; r,e=refaz(f[:-4]); open(dest+'/'+f,'wb').write(r)
    print('ok')
