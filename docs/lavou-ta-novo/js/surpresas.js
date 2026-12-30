// O que tira a lavagem da rotina: pombo, turbo e objetos perdidos na lama.
import * as THREE from 'three';
import { TURBO, POMBO } from './config.js';

export class Turbo {
  constructor() { this.zerar(); }
  zerar() { this.carga = 0; this.resta = 0; this.usos = 0; }
  get ligado() { return this.resta > 0; }
  passar(dt, trabalho) { if (this.ligado) this.resta -= dt; else this.carga = Math.min(1, this.carga + trabalho / TURBO.paraEncher); }
  ligar() { if (this.carga < 1 || this.ligado) return false; this.carga = 0; this.resta = TURBO.dura; this.usos++; return true; }
}

// Três objetos diferentes por carro, escondidos em partes diferentes.
export const ACHADOS = ['moeda antiga', 'chave sem dono', 'brinco de argola', 'ficha de fliperama', 'dente de leite', 'botão dourado', 'anel de lata', 'figurinha da Copa', 'pilha gasta', 'concha da praia', 'dado de seis lados', 'abridor de garrafa'];
export function esconder(sujeira, semente = Math.floor(Math.random() * 1e8) + 1) {
  let s = semente % 2147483646 + 1; const azar = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const partes = [5, 2, [0, 1, 3, 4][Math.floor(azar() * 4)]], nomes = ACHADOS.map((n) => [azar(), n]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
  return partes.map((k, i) => {
    const pontos = []; for (let n = 0; n < sujeira.conta.length; n++) if (sujeira.conta[n] && sujeira.parte[n] === k) pontos.push(n);
    return { nome: nomes[i], n: pontos[Math.floor(azar() * pontos.length)], achado: false };
  });
}

export class Pombo {
  constructor() {
    const m = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide }), g = (this.grupo = new THREE.Group());
    const por = (geo, c, x, y, z, s = [1, 1, 1]) => { const o = new THREE.Mesh(geo, m(c)); o.position.set(x, y, z); o.scale.set(...s); g.add(o); return o; };
    por(new THREE.SphereGeometry(0.16, 12, 9), '#8d99a6', 0, 0, 0, [0.85, 0.8, 1.6]); por(new THREE.SphereGeometry(0.1, 12, 9), '#3f7f78', 0, 0.1, 0.22, [0.9, 1.1, 0.9]);
    por(new THREE.SphereGeometry(0.085, 12, 9), '#5d6a77', 0, 0.2, 0.29); por(new THREE.ConeGeometry(0.03, 0.09, 8).rotateX(Math.PI / 2), '#f2a23d', 0, 0.19, 0.4);
    for (const s of [-1, 1]) por(new THREE.SphereGeometry(0.02, 8, 6), '#1d1d1f', s * 0.07, 0.22, 0.33);
    por(new THREE.BoxGeometry(0.16, 0.02, 0.24), '#5d6a77', 0, 0, -0.33);
    this.asas = [-1, 1].map((s) => { const eixo = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.22), m('#b6c0c9')); a.position.x = s * 0.25; eixo.add(a); eixo.position.y = 0.05; g.add(eixo); return eixo; });
    g.visible = false; this.zerar();
  }
  zerar() { this.t = -1; this.veio = false; this.soltou = false; this.fugindo = false; this.espantado = false; this.grupo.visible = false; }
  chamar(altura) { if (this.veio) return; this.veio = true; this.t = 0; this.altura = altura; this.grupo.visible = true; }
  // o jato está passando perto dele?
  naMira(raio) { return this.grupo.visible && !this.fugindo && raio.ray.distanceToPoint(this.grupo.getWorldPosition(V)) < POMBO.alvo * this.grupo.getWorldScale(W).x; }
  espantar() { if (this.fugindo || !this.grupo.visible) return false; this.fugindo = this.espantado = true; return true; }
  // devolve 'sujou' na hora em que solta a surpresa
  atualizar(dt) {
    if (!this.grupo.visible) return null;
    this.t += dt * (this.fugindo ? 2.2 : 1); const k = this.t / POMBO.dura, g = this.grupo;
    g.position.set((k * 2 - 1) * 6.5, this.altura + Math.sin(this.t * 5) * 0.07 + Math.abs(k * 2 - 1) * 0.7 + (this.fugindo ? (this.sobe = (this.sobe ?? 0) + dt * 3) : (this.sobe = 0)), 0.15);
    g.rotation.y = Math.PI / 2; this.asas.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * Math.sin(this.t * (this.fugindo ? 34 : 17)) * 0.8; });
    if (k > 1) { g.visible = false; return null; }
    if (k >= 0.5 && !this.soltou && !this.fugindo) { this.soltou = true; return 'sujou'; }
    return null;
  }
}
const V = new THREE.Vector3(), W = new THREE.Vector3();
