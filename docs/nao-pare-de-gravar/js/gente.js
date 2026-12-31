// As pessoas e os monstros: modelos, animação, pose de quem está filmando e luz do lugar no corpo.
import * as T from 'three';
import * as SK from '../libs/addons/SkeletonUtils.js';
import { glb } from './mapa.js';
import { PESSOAS, MONSTROS } from './config.js';

const modelos = {}; let clipes = null;
const osso = (n) => T.PropertyBinding.sanitizeNodeName(n);
async function pegaClipes() {
  return clipes ??= Promise.all(['female', 'male'].map((s) => glb(`gente/rocketbox-anims-${s}.glb`))).then(([f, m]) => {
    const t = {}; for (const [s, g] of [['female', f], ['male', m]]) { t[s] = {}; for (const c of g.animations) { const n = c.name.replace(/^.*\|/, ''); t[s][n] = limpa(c); } } return t;
  });
}
const BRACO = /(Clavicle|UpperArm|Forearm|Hand|Finger|Neck|Head)/;
function limpa(c) { c = c.clone(); c.tracks = c.tracks.filter((k) => !/morphTargetInfluences|\.scale$/.test(k.name)); for (const k of c.tracks) if (k.name.endsWith('.position')) { for (let i = 0; i < k.values.length; i += 3) { k.values[i] = 0; k.values[i + 2] = 0; } } return c; } // sem deslocar: quem anda é o jogo
const parte = (c, re, fica) => { const q = c.clone(); q.tracks = q.tracks.filter((k) => re.test(k.name) === fica); q.uuid = T.MathUtils.generateUUID(); return q; };

const LUZ = `
#if defined( RE_IndirectDiffuse )
  irradiance += luzLugar * PI * ( .62 + .38 * inverseTransformDirection( geometryNormal, viewMatrix ).y );
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * clamp( dot( luzLugar, vec3(1.) ), 0., 1. ) * .5;
#endif`;
export function luzDoLugar(raiz) { // todo objeto que se mexe recebe a cor do ponto onde está
  const u = { value: new T.Color(.05, .06, .08) }; const novos = new Map();
  raiz.traverse((o) => { if (!o.isMesh) return; const f = (m) => { if (novos.has(m)) return novos.get(m); const q = m.clone(); q.onBeforeCompile = (s) => { s.uniforms.luzLugar = u; s.fragmentShader = 'uniform vec3 luzLugar;\n' + s.fragmentShader.replace('#include <lights_fragment_maps>', LUZ); }; q.customProgramCacheKey = () => 'lugar'; novos.set(m, q); return q; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); });
  u.mats = [...novos.values()]; return u;
}

export async function preparaPessoa(i) { const p = PESSOAS[i % PESSOAS.length]; return modelos[p.arq] ??= Promise.all([glb(`gente/${p.arq}.mid.glb`), pegaClipes()]).then(([g]) => arruma(g.scene, p.semFios)); }
export async function preparaMonstro(k) { return modelos[k] ??= Promise.all([glb(`gente/${MONSTROS[k].arquivo}.glb`), pegaClipes()]).then(([g]) => arruma(g.scene)); }
function arruma(c, semFios) { c.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; const m = o.material; if (semFios && /opacity/.test(m.name)) { o.visible = false; return; } if (m.transparent) { m.transparent = false; m.alphaTest = .62; m.side = T.DoubleSide; } m.envMapIntensity = .6; } }); return c; }

class Boneco {
  constructor(modelo, sexo) {
    this.raiz = new T.Group(); this.corpo = SK.clone(modelo); this.raiz.add(this.corpo); this.luz = luzDoLugar(this.corpo); this.mix = new T.AnimationMixer(this.corpo); this.a = {}; this.o = {}; this.corpo.traverse((o) => { if (o.isBone) this.o[o.name] = o; if (o.morphTargetDictionary) (this.rostos ??= []).push(o); }); this.sexo = sexo; this.vel = 0; this.ant = new T.Vector3();
  }
  b(n) { return this.o[osso('Bip01 ' + n)]; }
  acao(nome, clip) { const a = this.a[nome] = this.mix.clipAction(clip); a.play(); a.setEffectiveWeight(0); return a; }
  boca(v) { for (const o of this.rostos ?? []) for (const k in o.morphTargetDictionary) if (k.includes('JawOpen')) o.morphTargetInfluences[o.morphTargetDictionary[k]] = v; }
  move(dt, x, z, giro) { // descobre a velocidade pelo deslocamento e mistura parado/andando
    const d = Math.hypot(x - this.ant.x, z - this.ant.z) / Math.max(dt, .001); this.ant.set(x, 0, z); this.vel += (Math.min(d, 6) - this.vel) * Math.min(1, dt * 8); this.raiz.position.x = x; this.raiz.position.z = z; this.raiz.rotation.y = giro + Math.PI;
  }
  solta() { this.raiz.removeFromParent(); this.mix.stopAllAction(); for (const m of this.luz.mats) m.dispose(); }
}

export class Pessoa extends Boneco {
  static async cria(i) { const m = await preparaPessoa(i), c = await clipes, s = PESSOAS[i % PESSOAS.length].sexo; return new Pessoa(m, s, c[s]); }
  constructor(m, s, c) {
    super(m, s); this.acao('parado', parte(c.idle_breathe, BRACO, false)); this.acao('anda', parte(c.walk, BRACO, false)); this.acao('segura', parte(c.phone_text, BRACO, true)).setEffectiveWeight(1); this.a.segura.time = 6; this.a.segura.timeScale = .5;
    // o celular na mão, com a tela acesa
    const cel = this.cel = celular(); const t = new T.Mesh(new T.PlaneGeometry(.068, .144), new T.MeshBasicMaterial({ color: 0x5f7f8c })); t.position.z = .0052; const led = new T.Mesh(new T.CircleGeometry(.006, 10), new T.MeshBasicMaterial({ color: 0xffffff })); led.position.set(.022, .060, -.0078); led.rotation.y = Math.PI; cel.add(t, led); this.led = led;
    this.facho = new T.SpotLight(0xfff4e0, 0, 11, .5, .6, 1.4); this.raiz.add(cel, this.facho, this.facho.target); this.facho.target.position.set(0, 1.1, 5); this.facho.visible = false; this.halo = new T.Sprite(new T.SpriteMaterial({ color: 0xfff1d8, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); this.raiz.add(this.halo);
  }
  passo(dt, e) {
    const w = Math.min(1, this.vel / .9); this.a.anda.setEffectiveWeight(w); this.a.parado.setEffectiveWeight(1 - w); this.a.anda.timeScale = Math.max(.6, this.vel / (this.sexo === 'female' ? 1.3 : 1.15)); this.mix.update(dt);
    // sobe os braços para a altura de quem filma
    this.b('R UpperArm')?.rotateZ(-.42); this.b('L UpperArm')?.rotateZ(-.30); const h = this.b('Head'); if (h) h.rotateZ(.32); if (e?.correndo) this.b('Spine')?.rotateZ(-.16);
    { const c = this.b('Head'), m = this.b('R Hand'); if (c && m) { c.updateWorldMatrix(true, false); PO.setFromMatrixPosition(c.matrixWorld); this.raiz.worldToLocal(PO); m.updateWorldMatrix(true, false); DE.setFromMatrixPosition(m.matrixWorld); this.raiz.worldToLocal(DE); const z = PO.z + .29; if (DE.z < z) { DE.z = z; DE.x = Math.min(DE.x, PO.x - .10); DE.y = Math.min(DE.y, PO.y - .19); m.getWorldQuaternion(PUNHO); alcanca(this, 'R', this.raiz.localToWorld(DE), 0, 0, 1, ' Hand'); m.parent.getWorldQuaternion(Q3).invert(); m.quaternion.copy(Q3.multiply(PUNHO)); } } } // nunca encosta o celular no rosto
    const m = this.b('R Hand'); if (m) { // o celular fica entre o polegar e os dedos, acompanhando a mão
      const pt = (n, v) => { const o = this.b(n); o.updateWorldMatrix(true, false); return this.raiz.worldToLocal(v.setFromMatrixPosition(o.matrixWorld)); }; pt('R Finger02', PO); pt('R Finger12', DE).add(pt('R Finger22', V)).multiplyScalar(.5); const n = NO.subVectors(DE, PO); n.x *= .5; n.y *= .4; n.z = Math.max(.03, n.z); n.normalize(); pt('R Hand', V); this.cel.position.set((PO.x + DE.x) / 2 * .6 + V.x * .4 + .035, (PO.y + DE.y) / 2 + .012, PO.z * .42 + DE.z * .58 - .004); this.cel.lookAt === undefined; M4.lookAt(ZERO, n, CIMA); this.cel.quaternion.setFromRotationMatrix(M4); this.halo.position.copy(this.cel.position).z += .05; this.facho.position.copy(this.cel.position); }
  }
}
const PUNHO = new T.Quaternion(), V = new T.Vector3(), PO = new T.Vector3(), DE = new T.Vector3(), NO = new T.Vector3(), ZERO = new T.Vector3(), CIMA = new T.Vector3(.10, 1, -.18).normalize(), M4 = new T.Matrix4();
let formaC; function celular() { // cantos redondos, capa preta e as lentes atrás
  if (!formaC) { const w = .036, h = .075, r = .010, s = new T.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); const capa = new T.MeshStandardMaterial({ color: 0x141518, roughness: .55 }), vidro = new T.MeshStandardMaterial({ color: 0x050507, roughness: .6, envMapIntensity: .3 }), g = new T.Group(), c = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .007, bevelEnabled: true, bevelSize: .001, bevelThickness: .001, bevelSegments: 2 }), capa); c.position.z = -.0035; g.add(c); const ilha = new T.Mesh(new T.BoxGeometry(.030, .032, .003), new T.MeshStandardMaterial({ color: 0x1d1f23, roughness: .35 })); ilha.position.set(.015, .053, -.0055); g.add(ilha); for (const [x, y] of [[.008, .060], [.008, .046], [.022, .046]]) { const l = new T.Mesh(new T.CylinderGeometry(.0055, .0055, .003, 14), vidro); l.rotation.x = Math.PI / 2; l.position.set(x, y, -.0075); g.add(l); } formaC = g; } return formaC.clone(); }

export class Monstro extends Boneco {
  static async cria(k, cor) { const m = await preparaMonstro(k), c = await clipes; return new Monstro(m, c.female, k, cor); }
  constructor(m, c, k, cor) {
    super(m, 'female'); this.k = k; this.acao('parado', c.idle_breathe); this.acao('anda', c.stroll); this.acao('corre', c.walk); this.furia = 0; this.ataque = 0; this.t = Math.random() * 9;
    this.corpo.scale.setScalar(k === 'manguda' ? 1.14 : 1.05); // mais alta que gente
    if (cor) this.pinta(cor);
  }
  pinta(cor) { for (const m of this.luz.mats) if (/vestido/.test(m.name)) m.color.set(cor); }
  sumida(v) { for (const m of this.luz.mats) { m.transparent = v > 0; m.opacity = 1 - v * .93; m.depthWrite = v < .5; } }
  passo(dt, e = {}) {
    this.t += dt; const w = Math.min(1, this.vel / .7), r = Math.min(1, Math.max(0, (this.vel - 1.6) / 1.2)); this.a.parado.setEffectiveWeight(1 - w); this.a.anda.setEffectiveWeight(w * (1 - r)); this.a.corre.setEffectiveWeight(w * r); this.a.anda.timeScale = Math.max(.5, this.vel / 1.1); this.a.corre.timeScale = Math.max(.7, this.vel / 1.6); this.mix.update(dt);
    this.furia += ((e.caca ? 1 : 0) - this.furia) * Math.min(1, dt * 3); this.ataque = Math.max(0, this.ataque - dt); const f = this.furia, a = Math.min(1, this.ataque * 2.4), t = this.t;
    // corpo quebrado: cabeça torta com espasmos, braços se abrindo quando ela persegue
    const tique = Math.sin(t * 1.3) > .94 ? Math.sin(t * 47) * .35 : 0; const h = this.b('Head'), n = this.b('Neck'); if (h) { h.rotateX(.30 * Math.sin(t * .37) + tique); h.rotateZ(-.12 - .2 * f); } if (n) n.rotateX(.22 + tique * .5);
    this.b('Spine1')?.rotateZ(-.16 - .22 * f); for (const [l, s] of [['L', 1], ['R', -1]]) { const b = this.b(l + ' UpperArm'), q = this.b(l + ' Forearm'); if (b) { b.rotateY(s * (.18 + .42 * f)); b.rotateZ(-(.75 * f + .55 * a) + .06 * Math.sin(t * 2 + s)); } if (q) q.rotateZ(-.35 * f - .25 * a + .05 * Math.sin(t * 3.1)); }
    this.boca(Math.max(.08 + .06 * Math.sin(t * 2), f * .55, a));
  }
}
// leva a mão até um ponto: gira antebraço e braço aos poucos até ela chegar lá
const B = new T.Vector3(), H = new T.Vector3(), U = new T.Vector3(), W = new T.Vector3(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), Q3 = new T.Quaternion();
export function alcanca(e, l, alvo, dx, dz, k, ponta = ' Finger1') {
  const mao = e.b(l + ponta) ?? e.b(l + ' Hand'); if (!mao) return; mao.updateWorldMatrix(true, false); H.setFromMatrixPosition(mao.matrixWorld); B.copy(alvo); B.x += dx; B.z += dz; B.lerpVectors(H, B, k);
  for (let i = 0; i < 7; i++) for (const n of [' Forearm', ' UpperArm']) { const o = e.b(l + n); mao.updateWorldMatrix(true, false); H.setFromMatrixPosition(mao.matrixWorld); U.setFromMatrixPosition(o.matrixWorld); W.copy(B).sub(U).normalize(); H.sub(U).normalize(); Q1.setFromUnitVectors(H, W); o.getWorldQuaternion(Q2); Q1.multiply(Q2); o.parent.getWorldQuaternion(Q3).invert(); o.quaternion.copy(Q3.multiply(Q1)); }
}
