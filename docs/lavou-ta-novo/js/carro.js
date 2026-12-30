// O carro: modelo do pacote + o "verniz" que desenha lama e água por cima.
import * as THREE from 'three';
import { pecas, textura, juntar } from './modelos.js';
import { pecasDeBaixo, recortarCapo, fazerMotor } from './motor.js';
import { Sujeira, LADOS, LARGURA, ALTURA, CAIXA } from './sujeira.js';

const ALTURA_RODA = 0.28;    // sobe o modelo para o pneu encostar no chão
const f = (n) => n.toFixed(3);
const amostra = (k, eixo, uv) => {
  const L = LADOS[k];
  return `if(w.${eixo}>.01) d+=w.${eixo}*ler(${uv},vec4(${f(L.x0)},${f(L.y0)},${f(L.w)},${f(L.h)}));`;
};

// Pedaço de código que roda na placa de vídeo, para cada ponto da lataria.
const LEITURA = `
uniform sampler2D mapaSujeira; varying vec3 pCarro; varying vec3 nCarro;
vec4 ler(vec2 uv, vec4 r){ vec2 t=clamp(uv*r.zw,vec2(.5),r.zw-.5)+r.xy; return texture2D(mapaSujeira,t/vec2(${f(LARGURA)},${f(ALTURA)})); }
float azar(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
float ruido(vec3 p){ vec3 i=floor(p),q=fract(p); q=q*q*(3.-2.*q);
  return mix(mix(mix(azar(i),azar(i+vec3(1,0,0)),q.x),mix(azar(i+vec3(0,1,0)),azar(i+vec3(1,1,0)),q.x),q.y),
             mix(mix(azar(i+vec3(0,0,1)),azar(i+vec3(1,0,1)),q.x),mix(azar(i+vec3(0,1,1)),azar(i+vec3(1,1,1)),q.x),q.y),q.z); }
vec4 sujeira(){
  vec3 n=normalize(nCarro), w=pow(abs(n),vec3(8.)); w/=w.x+w.y+w.z;
  vec2 lado=vec2((pCarro.z/${f(CAIXA.z)}+1.)*.5,pCarro.y/${f(CAIXA.y)});
  vec2 topo=vec2(lado.x,(pCarro.x/${f(CAIXA.x)}+1.)*.5);
  vec2 frente=vec2(topo.y,lado.y); vec4 d=vec4(0.);
  if(n.x>0.){${amostra(0, 'x', 'lado')}}else{${amostra(1, 'x', 'lado')}}
  if(n.y>0.){${amostra(2, 'y', 'topo')}}else{${amostra(5, 'y', 'topo')}}
  if(n.z>0.){${amostra(3, 'z', 'frente')}}else{${amostra(4, 'z', 'frente')}}
  return d; }
uniform float realce; float brilho, relevo, molhado;
`;

const PINTURA = `
vec4 s=sujeira(); float g=ruido(pCarro*7.)*.6+ruido(pCarro*19.)*.4, grao=ruido(pCarro*60.);
float escorrido=ruido(vec3(pCarro.x*16.,pCarro.y*1.6,pCarro.z*16.));
float fina=smoothstep(.04,.3,s.r+(g-.5)*.12), grossa=smoothstep(.40,.47,s.r+(g-.5)*.36);
vec3 poeira=mix(vec3(.33,.24,.15),vec3(.50,.39,.26),escorrido);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.35+poeira*.72,fina*(.52+.3*escorrido));
vec3 barro=mix(vec3(.115,.055,.026),vec3(.27,.145,.07),g*.75+grao*.25);
float beirada=smoothstep(.0,.5,grossa)*(1.-smoothstep(.5,1.,grossa)); barro*=1.-beirada*.35;
barro=mix(barro,mix(vec3(.62,.60,.52),vec3(.96,.95,.90),g),s.b);
diffuseColor.rgb=mix(diffuseColor.rgb,barro,grossa);
relevo=grossa*(.018+.022*g+.006*grao);
brilho=(1.-fina)*(1.-grossa); molhado=s.g*(1.-.5*grossa); diffuseColor.rgb*=1.-s.g*.2*(1.-brilho);
float vidro=step(.75,vMapUv.y)*step(vMapUv.x,.25);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.5,.52),vidro*(1.-fina));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.36,.02),realce*smoothstep(.06,.14,s.r)*.85);`;

// Faz a lama ter volume: muda para onde a superfície "olha" conforme a altura do barro.
const RELEVO = `
{ vec3 a=dFdx(-vViewPosition), b=dFdy(-vViewPosition), r1=cross(b,normal), r2=cross(normal,a);
  float det=dot(a,r1)*faceDirection; vec3 sobe=sign(det)*(dFdx(relevo)*r1+dFdy(relevo)*r2);
  normal=normalize(abs(det)*normal-sobe); }`;

function materialSujo(mapa, sujeira, realce) {
  const m = new THREE.MeshPhysicalMaterial({ map: mapa, roughness: 0.9, clearcoat: 1, clearcoatRoughness: 0.08 });
  m.onBeforeCompile = (s) => {
    s.uniforms.mapaSujeira = { value: sujeira.textura }; s.uniforms.realce = realce;
    s.vertexShader = 'varying vec3 pCarro; varying vec3 nCarro;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npCarro=position; nCarro=normal;');
    s.fragmentShader = LEITURA + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + PINTURA)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.95,.42,molhado),.34,brilho);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.9,.24,.0)*realce*smoothstep(.06,.14,s.r);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + RELEVO)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=max(brilho,molhado*.55);');
  };
  return m;
}

export class Carro {
  constructor() {
    this.grupo = new THREE.Group();
    this.sujeira = new Sujeira();
    this.realce = { value: 0 };   // 1 = sujeira acesa em laranja
    this.material = materialSujo(textura('cidade'), this.sujeira, this.realce);
    this.reflexo = new THREE.Group(); this.reflexo.scale.y = -1;   // cópia de cabeça para baixo, vista na poça
    this.alvos = [];              // o que a mira consegue acertar
  }

  trocar(modelo, semente) {
    this.grupo.clear(); this.reflexo.clear();
    const lista = pecas('cidade', modelo), corpo = lista.find((p) => !p.nome.includes('wheel'));
    corpo.geometria.translate(0, ALTURA_RODA, 0);
    const inteiro = juntar([corpo.geometria, ...pecasDeBaixo()]), [lata, tampa] = recortarCapo(inteiro);
    this.corpo = new THREE.Mesh(lata, this.material); this.corpo.userData.lataria = true;
    this.#montarCapo(tampa);
    this.rodas = lista.filter((p) => p !== corpo).map((p) => {
      const r = new THREE.Mesh(p.geometria, new THREE.MeshStandardMaterial({ map: textura('cidade'), roughness: 0.6 }));
      r.position.set(p.posicao[0], p.posicao[1] + ALTURA_RODA, p.posicao[2]);
      return r;
    });
    this.alvos = [this.corpo, this.tampa, ...this.rodas];
    for (const o of [this.corpo, ...this.rodas]) { o.castShadow = o.receiveShadow = true; this.grupo.add(o); const r = o.clone(); r.castShadow = r.receiveShadow = false; this.reflexo.add(r); }
    // o mapeamento precisa do carro solto, sem a escala nem a posição da cena
    const solto = new THREE.Mesh(inteiro); solto.updateMatrixWorld();
    this.sujeira.mapear(solto, this.rodas.map((r) => r.position));
    this.sujeira.sujar(semente);
  }

  // A tampa gira na dobradiça, mas a geometria continua nas medidas do carro,
  // para a lama do capô ir junto quando ele abre.
  #montarCapo(geo) {
    geo.setIndex([...geo.index.array]); const usados = [...new Set(geo.index.array)], p = geo.attributes.position;
    const z = Math.min(...usados.map((i) => p.getZ(i))), y = Math.max(...usados.filter((i) => p.getZ(i) < z + 0.05).map((i) => p.getY(i)));
    this.tampa = new THREE.Mesh(geo, this.material); this.tampa.userData.lataria = true; this.tampa.castShadow = true;
    const forro = geo.clone(); forro.setIndex([...geo.index.array].reverse()); forro.computeVertexNormals();
    const avesso = new THREE.Mesh(forro, new THREE.MeshStandardMaterial({ color: '#3a4042', roughness: 0.9 })); avesso.position.y = -0.012;
    this.capo = new THREE.Group(); this.capo.position.set(0, y, z);
    for (const o of [this.tampa, avesso]) { o.position.y -= y; o.position.z -= z; this.capo.add(o); }
    this.motor = fazerMotor(); this.motor.visible = false;
    this.capoReflexo = this.capo.clone(); this.grupo.add(this.capo, this.motor); this.reflexo.add(this.capoReflexo);
  }
  elevar(y) { this.grupo.position.y = y; this.reflexo.position.y = -y; }
  abrirCapo(angulo) { this.capo.rotation.x = this.capoReflexo.rotation.x = -angulo; this.motor.visible = angulo > 0; }

  // ponto do mundo -> medidas do carro, mesmo com ele no alto ou o capô aberto
  paraCarro(ponto, objeto) { return (objeto.userData.lataria ? objeto : this.grupo).worldToLocal(ponto); }

  atualizar(dt) {
    this.sujeira.atualizar(dt);
    this.rodas?.forEach((r, i) => {
      r.material.color.setRGB(1, 1, 1).lerp(COR_LAMA, Math.min(1, this.sujeira.rodas[i].lama * 1.3));
    });
  }
}
const COR_LAMA = new THREE.Color(0.9, 0.5, 0.26);
