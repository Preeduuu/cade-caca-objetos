// O motor de imagem: desenha a cena numa tela escondida e passa por um filtro de câmera (grão, falha, visão noturna).
import * as T from 'three';

const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FRAG = `
varying vec2 u; uniform sampler2D cena; uniform vec2 tam; uniform float t,expo,grao,vinheta,falha,noite,dor,fita,preto,sat; uniform vec3 tinta;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 p=u,c=u-.5; float q=floor(t*24.);
  p=.5+c*(1.-.045*dot(c,c)*4.*(.4+fita));
  float faixa=step(.986-falha*.22,h(vec2(floor(p.y*38.),q)))*falha; p.x+=faixa*(h(vec2(q,floor(p.y*38.)))-.5)*.22;
  if(fita>.0){ p.x+=(h(vec2(floor(p.y*tam.y*.5),q))-.5)*.0035*fita; float b=fract(t*.13); p.x+=smoothstep(.03,.0,abs(p.y-b))*.02*fita; }
  float ab=(.0012+.006*falha+.004*dor+.0016*fita)*(1.+dot(c,c)*3.);
  vec3 k=vec3(texture2D(cena,p+c*ab*2.).r,texture2D(cena,p).g,texture2D(cena,p-c*ab*2.).b);
  // brilho macio em volta das luzes: poucas amostras, barato no celular
  vec3 b=vec3(0.); vec2 e=vec2(6.)/tam; b+=texture2D(cena,p+e).rgb+texture2D(cena,p-e).rgb+texture2D(cena,p+e*vec2(1.,-1.)).rgb+texture2D(cena,p+e*vec2(-1.,1.)).rgb; e*=2.6; b+=texture2D(cena,p+e.xy*vec2(1.,0.)).rgb+texture2D(cena,p-e.xy*vec2(1.,0.)).rgb+texture2D(cena,p+e*vec2(0.,1.)).rgb+texture2D(cena,p-e*vec2(0.,1.)).rgb;
  k+=max(b/8.-.35,0.)*.55;
  k=clamp(k*expo,0.,24.); float l=dot(k,vec3(.3,.59,.11));
  k=mix(k,vec3(l)*vec3(.72,1.06,.92)*1.12,noite); k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,sat);
  k=aces(k)*tinta; k=pow(k,vec3(1./2.2));
  float g=h(u*tam*.5+q*7.13)-.5; k+=g*grao*(1.15-l*.6);
  k*=1.-vinheta*smoothstep(.12,.62,dot(c,c)*1.35);
  k=mix(k,vec3(k.r*.9+.05,k.g*.25,k.b*.25),dor*smoothstep(.05,.42,dot(c,c)));
  k+=faixa*.12; if(fita>0.) k*=1.-.07*fita*sin(u.y*tam.y*1.4);
  if(p.x<0.||p.x>1.) k*=0.;
  gl_FragColor=vec4(k*(1.-preto),1.);
}`;

export class Motor {
  constructor(tela) {
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.r.toneMapping = T.NoToneMapping; this.r.outputColorSpace = T.LinearSRGBColorSpace; this.r.info.autoReset = true;
    this.cena = new T.Scene(); this.cam = new T.PerspectiveCamera(70, 1, 0.05, 130);
    this.alvo = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 0 });
    this.u = { cena: { value: this.alvo.texture }, tam: { value: new T.Vector2() }, t: { value: 0 }, expo: { value: 1 }, grao: { value: .1 }, vinheta: { value: .8 }, falha: { value: 0 }, noite: { value: 0 }, dor: { value: 0 }, fita: { value: 0 }, preto: { value: 0 }, sat: { value: 1 }, tinta: { value: new T.Vector3(1, 1, 1) } };
    this.pos = new T.Scene(); this.camPos = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.pos.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false })));
    this.escala = 1; this.media = 16; this.quadros = 0; this.max = Math.min(devicePixelRatio || 1, 1.5);
    this.tremor = 0;
    // luz do celular: fraca o tempo todo, forte quando a lanterna acende
    this.luz = new T.SpotLight(0xffffff, 0, 18, .62, .65, 1.5); this.luz.position.set(.06, .1, 1.1); this.cam.add(this.luz, this.luz.target); this.luz.target.position.set(0, 0, -4); this.cena.add(this.cam);
  }
  tamanho(w, h) { this.w = w; this.h = h; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.r.setPixelRatio(1); this.aplica(); }
  aplica() {
    const k = this.max * this.escala, a = Math.max(2, Math.round(this.w * k)), b = Math.max(2, Math.round(this.h * k));
    this.r.setSize(a, b, false); this.alvo.setSize(a, b); this.u.tam.value.set(a, b);
  }
  // Mede o tempo dos quadros e baixa a definição se o celular não acompanhar.
  mede(ms) {
    this.media += (Math.min(ms, 80) - this.media) * .05; if (++this.quadros < 90) return; this.quadros = 0;
    const antes = this.escala; if (this.media > 26) this.escala = Math.max(.5, this.escala * .86); else if (this.media < 17.5 && this.escala < 1) this.escala = Math.min(1, this.escala * 1.08);
    if (Math.abs(antes - this.escala) > .01) this.aplica();
  }
  desenha(dt) {
    this.u.t.value = (this.u.t.value + dt) % 1000;
    if (this.tremor > 0) { const a = this.tremor * .05; this.cam.rotation.z += (Math.random() - .5) * a; this.cam.rotation.x += (Math.random() - .5) * a; this.tremor = Math.max(0, this.tremor - dt * 1.6); }
    const e = this.u.expo.value; this.u.expo.value = e * (this.brilho ?? 1);
    this.r.setRenderTarget(this.alvo); this.r.render(this.cena, this.cam); this.r.setRenderTarget(null); this.r.render(this.pos, this.camPos); this.u.expo.value = e;
  }
}
