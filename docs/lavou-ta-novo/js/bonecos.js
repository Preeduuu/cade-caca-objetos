// A gente do lava-jato. Cabeça, esqueleto e movimentos são da KayKit; corpo e roupa vêm de roupas.js.
import * as THREE from 'three';
import { vestir, GUARDA_ROUPA } from './roupas.js';

const QUEM = { raimundo: 'Barbarian', lourdes: 'Rogue', zeca: 'Knight', iara: 'Mage', neto: 'Knight', ajudante: 'Mage' };
const LUGAR = { cliente: [-5.5, -2.9, 1.05], ajudante: [5.7, -3.5, -0.95] };     // x, z, giro

// Monta um boneco a partir do .json: ossos, malha da cabeça presa a eles e animações.
async function abrir(arquivo) {
  const d = await (await fetch(`arte/bonecos/${arquivo}.json`)).json(), m = d.malha, g = new THREE.BufferGeometry(), cena = new THREE.Group();
  g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m.normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(m.uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(m.ossos, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(m.pesos, 4)); g.setIndex(m.indice);
  const nos = d.nos.map((n, i) => { const o = i === m.no ? new THREE.SkinnedMesh(g) : new THREE.Bone(); o.name = n.nome; o.position.fromArray(n.pos); o.quaternion.fromArray(n.giro); o.scale.fromArray(n.escala); return o; });
  d.nos.forEach((n, i) => (n.pai < 0 ? cena : nos[n.pai]).add(nos[i]));
  nos[m.no].normalizeSkinWeights(); nos[m.no].bind(new THREE.Skeleton(d.esqueleto.map((i) => nos[i]), d.esqueleto.map((_, i) => new THREE.Matrix4().fromArray(d.repouso, i * 16))), new THREE.Matrix4());
  const animacoes = d.animacoes.map((a) => new THREE.AnimationClip(a.nome, -1, a.faixas.map(([no, oque, tempos, valores]) => new (oque === 'quaternion' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack)(`${d.nos[no].nome}.${oque}`, tempos, valores))));
  return { cena, animacoes };
}

class Boneco {
  constructor(modelo, textura, roupa) {
    this.grupo = modelo.cena;
    this.grupo.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshStandardMaterial({ map: textura, roughness: 0.85 }); o.castShadow = true; o.frustumCulled = false; } });
    vestir(this.grupo, roupa);
    this.grupo.scale.setScalar(0.74);
    this.mixer = new THREE.AnimationMixer(this.grupo);
    this.acoes = Object.fromEntries(modelo.animacoes.map((a) => [a.name, this.mixer.clipAction(a)])); this.agora = null; this.volta = 0; this.fazer('Idle');
  }
  // faz uma animação; com "segundos", depois volta a esperar
  fazer(nome, segundos = 0) { this.volta = segundos; if (this.agora === nome) return; this.acoes[this.agora]?.fadeOut(0.25); this.acoes[nome].reset().fadeIn(this.agora ? 0.25 : 0).play(); this.agora = nome; }
  atualizar(dt) { if (this.volta > 0 && (this.volta -= dt) <= 0) this.fazer('Idle'); this.mixer.update(dt); }
}

export class Turma {
  constructor() { this.grupo = new THREE.Group(); this.gente = {}; this.cliente = null; }
  async carregar() {
    const tex = new THREE.TextureLoader();
    await Promise.all(Object.entries(QUEM).map(async ([nome, arquivo]) => {
      const [g, t] = await Promise.all([abrir(arquivo), tex.loadAsync(`arte/bonecos/${nome}.png`)]);
      t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; const b = (this.gente[nome] = new Boneco(g, t, GUARDA_ROUPA[nome])), [x, z, giro] = LUGAR[nome === 'ajudante' ? 'ajudante' : 'cliente'];
      b.grupo.position.set(x, 0, z); b.grupo.rotation.y = giro; b.grupo.visible = nome === 'ajudante'; this.grupo.add(b.grupo);
    }));
  }
  chamar(nome) { if (this.cliente) this.cliente.grupo.visible = false; this.cliente = this.gente[nome]; this.cliente.grupo.visible = true; this.cliente.fazer('Interact', 1.6); }
  comemorar(segundos = 1.8) { this.cliente.fazer('Cheer', segundos); this.gente.ajudante.fazer('Cheer', segundos); }
  reclamar() { this.cliente.fazer('Interact', 1.6); }
  atualizar(dt) { for (const b of Object.values(this.gente)) if (b.grupo.visible) b.atualizar(dt); }
}
