// O visual da água: jato, névoa, respingos, anel da mira e brilhos de "ficou limpo".
import * as THREE from 'three';

const MAX = 340, V = new THREE.Vector3(), E = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
const azar = (n) => (Math.random() - 0.5) * n;
const AGUA = [0.93, 0.98, 1], LAMA = [0.36, 0.2, 0.1], OURO = [1, 0.86, 0.4];

export class Agua {
  constructor() {
    this.grupo = new THREE.Group(); this.sobra = 0; this.vez = 0;
    this.#criarJato(); this.#criarParticulas(); this.#criarAnel();
  }

  // Um cone comprido com riscos correndo por dentro.
  #criarJato() {
    const geo = new THREE.CylinderGeometry(1, 0.16, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    this.tempo = { value: 0 };
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: this.tempo },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform float t;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
        float r(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ float a=r(vec2(u.x*22.,u.y*5.-t*16.))*.6+r(vec2(u.x*46.,u.y*11.-t*30.))*.4;
          gl_FragColor=vec4(mix(vec3(.72,.88,.95),vec3(1.),a),smoothstep(.12,.7,a)*mix(1.,.6,u.y)); }`,
    });
    this.fio = new THREE.Mesh(geo, mat); this.fio.frustumCulled = false; this.fio.visible = false; this.grupo.add(this.fio);
  }

  // tipo 0 = gota/névoa redonda, 1 = estrelinha
  #criarParticulas() {
    this.lista = Array.from({ length: MAX }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), vida: 0, total: 1, tam: 0, peso: 0, alfa: 1, cresce: 0 }));
    const g = (this.geo = new THREE.BufferGeometry()), a = (n, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(MAX * k), k).setUsage(THREE.DynamicDrawUsage));
    a('position', 3); a('cor', 4); a('extra', 2);
    this.altura = { value: 800 };
    this.pontos = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { altura: this.altura },
      vertexShader: 'attribute vec4 cor; attribute vec2 extra; varying vec4 c; varying float tipo; uniform float altura; void main(){ c=cor; tipo=extra.y; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=extra.x*altura*projectionMatrix[1][1]/max(.05,-m.z); }',
      fragmentShader: `varying vec4 c; varying float tipo; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q);
        float a=tipo<.5?smoothstep(1.,.35,d):clamp(.09/(abs(q.x*q.y)*6.+.03)-.35,0.,1.)*smoothstep(1.,.2,d);
        if(a*c.a<.01) discard; gl_FragColor=vec4(c.rgb,a*c.a); }`,
    }));
    this.pontos.frustumCulled = false; this.pontos.renderOrder = 3; this.grupo.add(this.pontos);
  }

  #criarAnel() {
    this.anel = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 40), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.8, depthTest: false, side: THREE.DoubleSide }));
    this.anel.renderOrder = 4; this.anel.visible = false; this.grupo.add(this.anel);
  }

  #soltar(p, v, dados) {
    const g = this.lista[this.vez]; this.vez = (this.vez + 1) % MAX; g.p.copy(p); g.v.copy(v);
    Object.assign(g, { peso: 0, alfa: 1, cresce: 0, tipo: 0, cor: AGUA }, dados); g.total = g.vida;
  }

  jato(de, ate, raio, s) {
    this.fio.visible = true; this.fio.position.copy(de); this.fio.lookAt(ate); this.fio.scale.set(raio * 0.5 * s, raio * 0.5 * s, de.distanceTo(ate));
  }
  mostrarAnel(p, normal, raio, s) {
    this.anel.visible = true; this.anel.position.copy(p).addScaledVector(normal, 0.015 * s); this.anel.quaternion.setFromUnitVectors(Z, normal); this.anel.scale.setScalar(raio * s);
  }
  respingo(p, normal, s, dt, sujo) {
    this.sobra += dt * 90;
    while (this.sobra > 1) {
      this.sobra--; const nevoa = Math.random() < 0.35;
      V.copy(normal).multiplyScalar((nevoa ? 0.7 : 2) * s); V.x += azar(3 * s); V.y += azar(2.4 * s) + (nevoa ? 0.1 : 0.9) * s; V.z += azar(3 * s);
      this.#soltar(p, V, nevoa ? { vida: 0.55, tam: 0.16 * s, cresce: 0.5 * s, alfa: 0.16 } : { vida: 0.5, tam: (0.018 + Math.random() * 0.03) * s, peso: 8 * s, alfa: 0.95, cor: sujo && Math.random() < 0.6 ? LAMA : AGUA });
    }
  }
  brilhar(p, s) {
    V.set(azar(0.2), 0.25, azar(0.2)).multiplyScalar(s);
    this.#soltar(p, V, { vida: 0.5 + Math.random() * 0.7, tam: (0.16 + Math.random() * 0.2) * s, tipo: 1, cor: Math.random() < 0.5 ? OURO : AGUA });
  }

  comecarQuadro() { this.fio.visible = this.anel.visible = false; }
  atualizar(dt, alturaTela) {
    this.tempo.value += dt; this.altura.value = alturaTela / 2;
    const { position: P, cor: C, extra: X } = this.geo.attributes;
    this.lista.forEach((g, i) => {
      if (g.vida <= 0) { X.setXY(i, 0, 0); C.setW(i, 0); return; }
      g.vida -= dt; g.v.y -= g.peso * dt; g.p.addScaledVector(g.v, dt); g.tam += g.cresce * dt;
      const k = Math.max(0, g.vida / g.total), pisca = g.tipo ? Math.sin(k * Math.PI) : Math.min(1, k * 2);
      P.setXYZ(i, g.p.x, g.p.y, g.p.z); C.setXYZW(i, ...g.cor, g.alfa * pisca); X.setXY(i, g.tam * (g.tipo ? pisca : 1), g.tipo);
    });
    P.needsUpdate = C.needsUpdate = X.needsUpdate = true;
  }
}
