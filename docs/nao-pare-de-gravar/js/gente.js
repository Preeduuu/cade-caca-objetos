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
    const cel = this.cel = new T.Group(); cel.add(new T.Mesh(new T.BoxGeometry(.074, .152, .009), new T.MeshStandardMaterial({ color: 0x0b0b0d, roughness: .3 }))); const t = new T.Mesh(new T.PlaneGeometry(.068, .144), new T.MeshBasicMaterial({ color: 0x5f7f8c })); t.position.z = .0052; const led = new T.Mesh(new T.CircleGeometry(.006, 10), new T.MeshBasicMaterial({ color: 0xffffff })); led.position.set(.02, .055, -.0052); led.rotation.y = Math.PI; cel.add(t, led); this.led = led;
    this.facho = new T.SpotLight(0xfff4e0, 0, 11, .5, .6, 1.4); this.raiz.add(cel, this.facho, this.facho.target); this.facho.target.position.set(0, 1.1, 5); this.facho.visible = false; this.halo = new T.Sprite(new T.SpriteMaterial({ color: 0xfff1d8, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); this.raiz.add(this.halo);
  }
  passo(dt, e) {
    const w = Math.min(1, this.vel / .9); this.a.anda.setEffectiveWeight(w); this.a.parado.setEffectiveWeight(1 - w); this.a.anda.timeScale = Math.max(.6, this.vel / (this.sexo === 'female' ? 1.3 : 1.15)); this.mix.update(dt);
    // sobe os braços para a altura de quem filma
    this.b('R UpperArm')?.rotateZ(-.42); this.b('L UpperArm')?.rotateZ(-.30); const h = this.b('Head'); if (h) h.rotateZ(.32); if (e?.correndo) this.b('Spine')?.rotateZ(-.16);
    const m = this.b('R Hand'); if (m) { m.updateWorldMatrix(true, false); V.setFromMatrixPosition(m.matrixWorld); this.raiz.worldToLocal(V); this.cel.position.set(V.x * .55, V.y + .07, V.z + .05); this.cel.rotation.set(-.12, Math.PI, 0); this.halo.position.copy(this.cel.position).z += .05; this.facho.position.copy(this.cel.position); }
  }
}
const V = new T.Vector3();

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
