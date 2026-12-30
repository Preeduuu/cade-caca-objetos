// O acabamento de ilustração: desenha o contorno a tinta, acerta as cores e pinta o que existe em volta do mapa.
// Primeiro a cena 3D vai para uma imagem escondida; depois este arquivo passa por cada ponto dela, como quem finaliza um desenho.
import * as T from './three.module.min.js';

const VERT = 'varying vec2 q; void main(){ q=uv; gl_Position=vec4(position.xy,0.,1.); }';
const FRAG = `
precision highp float; varying vec2 q; uniform sampler2D cor, prof; uniform vec2 px, meio, tam; uniform float zoom, t, traco, forca, borda, espessura; uniform int tipo; uniform vec3 a, b, c, tinta, sombraCor; uniform vec2 luz; uniform vec4 grade;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ru(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
float z(vec2 p){ return texture2D(prof,p).r*215.; }
// pincelada curta em arco: x de -1 a 1, y para cima
float arco(vec2 p,float cur,float g){ float y=p.y-cur*(1.-p.x*p.x); return smoothstep(g,g*.45,abs(y)/max(.15,1.-p.x*p.x*.8))*step(abs(p.x),1.); }
vec3 emVolta(vec2 w,vec2 g){ // w = posição na tela em unidades do mapa; g = posição no chão, vista de cima
  float n=ru(w*.16+3.); vec3 k=mix(a,b,smoothstep(.35,.75,n)); float d=max(abs(g.x),abs(g.y))-borda;
  if(tipo==0){ // mar pintado
    vec2 e=w*vec2(.42,.95)+vec2(sin(t*.35+w.y*.6)*.12,0.); float l=floor(e.y); e.x+=mod(l,2.)*.5+h(vec2(l,3.))*.4; vec2 i=vec2(floor(e.x),l),f=fract(e)-.5; float s=h(i+7.); 
    k=mix(k,c,arco(vec2(f.x*2.3+(s-.5)*.5,f.y*2.+.3),.34+.1*sin(t*.8+s*20.),.13)*step(.52,s)*.8);
    float o=ru(g*1.7+t*.12)*.5; k=mix(k,c,(smoothstep(.16,.09,abs(d-.45-o-.12*sin(t*.8)))*.95+smoothstep(.09,.04,abs(d-1.35-o*1.3-.18*sin(t*.6+1.)))*.55)*step(.18,ru(g*2.3)));
  } else if(tipo==1){ // roça: canteiros com fileiras
    vec2 e=g/7.5,i=floor(e),f=fract(e); float s=h(i+1.); k=s<.34?a:s<.68?b:mix(a,c,.55); float r=(s>.5?g.x:g.y)*1.55+ru(g*1.1)*.35; k*=1.-.16*smoothstep(.28,.42,abs(fract(r)-.5)); float m=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); k=mix(c,k,smoothstep(.02,.035,m+ru(g*3.)*.012-.006));
  } else if(tipo==2){ // ladrilho hidráulico
    vec2 f=fract(g/2.6)-.5; vec2 i=floor(g/2.6); float r=length(f),x=abs(f.x)+abs(f.y); k=mod(i.x+i.y,2.)<.5?a:b; float p=smoothstep(.012,0.,abs(x-.46))+smoothstep(.012,0.,abs(r-.2)); vec2 u=abs(f)-.5; float r2=length(u); k=mix(k,c,clamp(step(r2,.17)*.85+step(x,.17)*.75+p,0.,.9)); k*=1.-.22*smoothstep(.485,.497,max(abs(f.x),abs(f.y)));
  } else if(tipo==3){ // campo com tufos de capim
    vec2 e=w*vec2(.8,1.25); float l=floor(e.y); e.x+=mod(l,2.)*.5; vec2 i=vec2(floor(e.x),l),f=fract(e)-.5; float s=h(i+5.); vec2 p=f*3.+vec2((s-.5)*1.4,.2); float cap=0.; for(int j=-1;j<2;j++){ float fj=float(j); cap=max(cap,smoothstep(.1,.04,abs(p.x-fj*.2-fj*p.y*.55))*step(0.,p.y)*step(p.y,.62-abs(fj)*.2)); } k=mix(k,c,cap*step(.6,s)*.8);
    k=mix(k,c,smoothstep(.3,.2,abs(d-.5-ru(g*1.4)*.5))*.5);
  } else { // noite: riscos de nuvem
    vec2 e=w*vec2(.17,.62)+vec2(t*.012,0.); float l=floor(e.y); e.x+=h(vec2(l,9.))*3.; vec2 i=vec2(floor(e.x),l),f=fract(e)-.5; float s=h(i+2.); k=mix(k,c,smoothstep(.2,.06,abs(f.y+(s-.5)*.5)/(.25+.75*(1.-4.*f.x*f.x)))*step(abs(f.x),.5)*step(.6,s)*.55);
  }
  vec2 g2=g-luz; float ds=max(abs(g2.x),abs(g2.y))-borda+.35; return mix(k,k*sombraCor,smoothstep(.12,-.05,ds)*.75);
}
void main(){
  vec4 co=texture2D(cor,q); float d=texture2D(prof,q).r; vec3 k=co.rgb;
  if(d>.99999){ vec2 w=meio+(q-.5)*tam; float v=w.y+.9*${Math.cos(Math.PI / 6).toFixed(6)}; float A=-v*1.41421356/.5,B=w.x*1.41421356; k=emVolta(w,vec2((A+B)*.5,(A-B)*.5))+k; }
  gl_FragColor=vec4(k,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  k=gl_FragColor.rgb;
  // cor de tinta de verdade: o verde deixa de ser neon e tudo puxa para a mesma família
  float vd=max(0.,k.g-max(k.r,k.b)); k.r+=vd*grade.x; k.g-=vd*grade.y; float az=max(0.,k.b-max(k.r,k.g)); k.g+=az*.12; float lu=dot(k,vec3(.3,.58,.12)); k=mix(vec3(lu),k,grade.z); k=mix(k,k*mix(sombraCor,vec3(1.),smoothstep(0.,.55,lu)),grade.w);
  // traço: onde a profundidade dá um salto há beira de alguma coisa
  if(traco>0.){ vec2 e=px*espessura; float m=z(q),x=z(q-vec2(e.x,0.))+z(q+vec2(e.x,0.))-2.*m,y=z(q-vec2(0.,e.y))+z(q+vec2(0.,e.y))-2.*m, x2=z(q-e)+z(q+e)-2.*m, y2=z(q+vec2(e.x,-e.y))+z(q+vec2(-e.x,e.y))-2.*m; float s=max(max(abs(x),abs(y)),.75*max(abs(x2),abs(y2))), fino=5.2/zoom;
    float l=smoothstep(.07+fino,.2+fino*2.2,s); l*=.82+.18*ru(q/px*.09); k=mix(k,mix(k*k*.35,tinta,.72),l*traco); }
  k*=1.-.035*(ru(q/px*.55)-.5)-.022*(h(floor(q/px))-.5); // grão do papel
  gl_FragColor=vec4(k,1.);
}`;

// O que existe em volta de cada mapa: tipo, duas cores de fundo e a cor do desenho.
const VOLTA = {
  vila: [0, '#2fb3b3', '#1f9dab', '#eafbe9'], praia: [0, '#2a9cc4', '#1c86b4', '#eafbf0'], fazenda: [1, '#b9c25c', '#d3b45a', '#ead79a'], casarao: [2, '#cdbd97', '#c6b68e', '#b39d76'],
  castelo: [3, '#bcc268', '#a9b45c', '#5f7432'], assombrado: [4, '#3a4580', '#464f8c', '#6a78b8'], marte: [4, '#352a62', '#40306e', '#6f58a0'],
};

export class Tinta {
  constructor(R) {
    this.R = R; const g = R.getContext(), meia = g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'); this.meia = !!meia; this.traco = 1;
    this.u = { cor: { value: null }, prof: { value: null }, px: { value: new T.Vector2() }, meio: { value: new T.Vector2() }, tam: { value: new T.Vector2() }, zoom: { value: 30 }, t: { value: 0 }, traco: { value: 1 }, forca: { value: 1 }, borda: { value: 15 }, espessura: { value: 1 }, tipo: { value: 0 }, a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() }, tinta: { value: new T.Color() }, sombraCor: { value: new T.Vector3(.62, .66, .86) }, luz: { value: new T.Vector2() }, grade: { value: new T.Vector4(.42, .1, .93, .55) } };
    const m = new T.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.cena = new T.Scene(); const q = new T.Mesh(geo, m); q.frustumCulled = false; this.cena.add(q); this.cam = new T.Camera();
  }
  mapa(id, def) {
    const [tp, a, b, c] = VOLTA[id] || VOLTA.vila, u = this.u, noite = tp === 4; u.tipo.value = tp; u.a.value.set(a); u.b.value.set(b); u.c.value.set(c); u.borda.value = def.lado / 2; u.tinta.value.set(noite ? '#0a0c1e' : '#1a1c34').convertLinearToSRGB();
    const [x, y, z] = def.luz.de; u.luz.value.set(-x / y * .9, -z / y * .9); u.grade.value.set(...(noite ? [.2, .04, .98, .15] : [.42, .1, .93, .55]));
  }
  desenha(cena, v, W, H, dpr, t) {
    const R = this.R, w = Math.max(2, Math.round(v.w * dpr)), h = Math.max(2, Math.round(v.h * dpr));
    if (!this.rt || this.rt.width !== w || this.rt.height !== h) { this.rt?.depthTexture.dispose(); this.rt?.dispose(); const p = new T.DepthTexture(w, h, T.UnsignedIntType); p.minFilter = p.magFilter = T.NearestFilter; this.rt = new T.WebGLRenderTarget(w, h, { samples: this.leve ? 0 : 4, type: this.meia ? T.HalfFloatType : T.UnsignedByteType, depthTexture: p }); if (!this.meia) this.rt.texture.colorSpace = T.SRGBColorSpace; this.u.cor.value = this.rt.texture; this.u.prof.value = p; }
    const u = this.u; u.px.value.set(1 / w, 1 / h); u.meio.value.set(v.cu, v.cv); u.tam.value.set(v.w / v.zoom, v.h / v.zoom); u.zoom.value = v.zoom; u.t.value = t; u.espessura.value = Math.max(1, dpr * Math.min(1.05, .55 + v.zoom / 130)); u.traco.value = this.traco * Math.min(.9, .38 + v.zoom / 95);
    R.setScissorTest(false); R.setRenderTarget(this.rt); R.setClearColor(0, 1); R.clear(); R.render(cena, v.camera()); R.setRenderTarget(null);
    R.setViewport(v.x, H - v.y - v.h, v.w, v.h); R.setScissor(v.x, H - v.y - v.h, v.w, v.h); R.setScissorTest(true); R.render(this.cena, this.cam); R.setScissorTest(false);
  }
}
