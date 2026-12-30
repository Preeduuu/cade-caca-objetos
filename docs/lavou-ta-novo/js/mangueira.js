// A lavadora de pressão: mira, joga água e tira a lama do ponto acertado.
import * as THREE from 'three';
import { JATO_TOQUE, JATO_PERTO, JATO_LONGE, DISTANCIA, TURBO } from './config.js';
import { Agua } from './agua.js';

const { clamp, lerp } = THREE.MathUtils;

export class Mangueira {
  constructor(cena, carro, som) {
    this.carro = carro; this.som = som; this.raio = new THREE.Raycaster();
    this.agua = new Agua(); this.mao = new THREE.Group(); this.lanca = fazerLanca();
    this.mao.add(this.lanca); cena.add(this.agua.grupo, this.mao);
    this.longe = false; this.noMotor = false; this.melhora = { raio: 1, forca: 1, encardido: 1 }; this.anterior = null;   // anterior = último ponto molhado, no carro
  }

  // Troca a cor da lança e guarda o efeito do que foi comprado na loja.
  equipar(e) { this.melhora = e; this.mao.remove(this.lanca); this.lanca = fazerLanca(e.corLavadora, e.corBico); this.mao.add(this.lanca); }

  // O ponto da tela está em cima do carro?
  acerta(mira, camera) {
    this.raio.setFromCamera(mira, camera);
    return this.raio.intersectObjects(this.carro.alvos, false)[0] ?? null;
  }

  // No modo andando a distância muda o jato: perto = fino e forte, longe = largo e fraco.
  #jato(andando, distancia, turbo) {
    const base = this.#jatoBase(andando, distancia), m = this.melhora;
    return Object.fromEntries(Object.keys(base).map((k) => [k, base[k] * m[k] * (turbo ? TURBO[k] : 1)]));
  }
  #jatoBase(andando, distancia) {
    if (!andando) return JATO_TOQUE;
    const t = clamp((distancia - DISTANCIA.perto) / (DISTANCIA.longe - DISTANCIA.perto), 0, 1);
    return Object.fromEntries(Object.keys(JATO_PERTO).map((k) => [k, lerp(JATO_PERTO[k], JATO_LONGE[k], t)]));
  }

  // Dedo rápido pula de um ponto para outro: molha também o caminho entre eles.
  #molharCaminho(aqui, jato, dt) {
    const de = this.anterior ?? aqui, passos = Math.min(8, 1 + Math.floor(de.distanceTo(aqui) / (jato.raio * 0.5)));
    let saiu = 0;
    for (let i = 1; i <= passos; i++) saiu += this.carro.sujeira.molhar(M.lerpVectors(de, aqui, i / passos), jato, dt * (passos > 1 ? 1.6 / passos : 1));
    this.anterior = aqui.clone();
    return saiu;
  }

  // Roda a cada quadro. Devolve quanta sujeira saiu.
  usar({ camera, mira, apertando, andando, escala, dt, ativo, alturaTela, turbo, pombo }) {
    const origem = camera.getWorldPosition(P), jogando = ativo && apertando; let trabalho = 0;
    this.agua.comecarQuadro(); this.longe = this.noMotor = this.pegouPombo = false;
    this.mao.visible = ativo; this.mao.position.copy(origem); camera.getWorldQuaternion(this.mao.quaternion);
    if (ativo) {
      let toque = this.acerta(andando ? CENTRO : mira, camera);
      this.pegouPombo = jogando && pombo.naMira(this.raio); if (this.pegouPombo) toque = null;
      const alvo = this.pegouPombo ? A.copy(pombo.grupo.position).applyMatrix4(pombo.grupo.parent.matrixWorld) : toque ? A.copy(toque.point) : A.copy(this.raio.ray.direction).multiplyScalar(4 * escala).add(origem);
      const jato = this.#jato(andando, toque?.distance ?? 1, turbo);
      if (toque) N.copy(toque.face.normal).transformDirection(toque.object.matrixWorld);
      // coice: a lança treme um pouco com a água saindo
      this.lanca.position.set(LUGAR.x + (jogando ? Math.sin(performance.now() * 0.09) * 0.0012 : 0), LUGAR.y, LUGAR.z + (jogando ? 0.012 : 0));
      this.mao.updateMatrixWorld(); if (jogando || andando) this.lanca.lookAt(alvo); else this.lanca.rotation.set(0.15, Math.PI + 0.12, 0);
      if (toque && (jogando || andando)) this.agua.mostrarAnel(alvo, N, jato.raio, escala);
      if (jogando) {
        this.agua.jato(this.lanca.userData.ponta.getWorldPosition(S), alvo, jato.raio, escala);
        this.longe = !!toque && andando && toque.distance > DISTANCIA.alcance;
        const cofre = toque && this.carro.motor.visible && C.copy(alvo).applyMatrix4(M4.copy(this.carro.grupo.matrixWorld).invert()) && Math.abs(C.x) < 0.62 && C.z > 0.72 && C.z < 1.34 && C.y < 0.72 && C.y > 0.3 && N.y > -0.5;
        this.noMotor = !!cofre;
        if (toque && !this.longe) {
          trabalho = this.#molharCaminho(this.carro.paraCarro(L.copy(alvo), toque.object), jato, dt);
          this.agua.respingo(alvo, N, escala, dt, trabalho > 0.25);
        }
      }
    }
    if (!jogando) this.anterior = null;
    this.som.agua(jogando); this.agua.atualizar(dt, alturaTela);
    return trabalho;
  }

  // Estrelinhas na parte que acabou de ficar limpa.
  festejar(parte, escala) {
    const { pos, conta, parte: dono } = this.carro.sujeira, pontos = [];
    for (let n = 0; n < conta.length; n++) if (conta[n] && (parte === null || dono[n] === parte)) pontos.push(n);
    for (let i = 0; i < (parte === null ? 70 : 24); i++) {
      const n = pontos[Math.floor(Math.random() * pontos.length)] * 3;
      this.agua.brilhar(this.carro.grupo.localToWorld(L.set(pos[n] * 1.04, pos[n + 1] + 0.03, pos[n + 2] * 1.03)), escala);
    }
  }
}
const P = new THREE.Vector3(), A = new THREE.Vector3(), S = new THREE.Vector3(), L = new THREE.Vector3(), M = new THREE.Vector3(), N = new THREE.Vector3();
const C = new THREE.Vector3(), M4 = new THREE.Matrix4();
const CENTRO = new THREE.Vector2(), LUGAR = new THREE.Vector3(0.085, -0.15, -0.34);

export function fazerLanca(cor = '#e03a2f', corBico = '#ffc23d') {
  const g = new THREE.Group(), deitado = Math.PI / 2;
  const peca = (geo, tinta, x, y, z, rx = 0, brilho = 0.5) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: tinta, roughness: brilho })); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); };
  // eixo +z = para onde a água sai
  peca(new THREE.CylinderGeometry(0.0055, 0.0065, 0.2, 14), '#c9d2d4', 0, 0, 0.12, deitado, 0.2);
  peca(new THREE.CylinderGeometry(0.0095, 0.0075, 0.03, 14), corBico, 0, 0, 0.225, deitado);
  peca(new THREE.CapsuleGeometry(0.0125, 0.075, 6, 14), '#23302f', 0, 0, 0.055, deitado);
  peca(new THREE.CapsuleGeometry(0.018, 0.055, 6, 14), cor, 0, 0, -0.02, deitado);
  peca(new THREE.CapsuleGeometry(0.0135, 0.07, 6, 14), cor, 0, -0.05, -0.045, 0.35);
  peca(new THREE.CapsuleGeometry(0.0145, 0.03, 6, 14), '#23302f', 0, -0.058, -0.048, 0.35);
  peca(new THREE.TorusGeometry(0.017, 0.0035, 8, 18), '#23302f', 0, -0.032, -0.008);
  const curva = new THREE.CatmullRomCurve3([[0, -0.09, -0.06], [0.01, -0.15, -0.05], [0.05, -0.24, 0], [0.09, -0.4, 0.02]].map((p) => new THREE.Vector3(...p)));
  peca(new THREE.TubeGeometry(curva, 20, 0.0075, 10), '#ffc23d', 0, 0, 0);
  const ponta = new THREE.Object3D(); ponta.position.z = 0.242; g.add(ponta); g.userData.ponta = ponta; g.position.copy(LUGAR);
  return g;
}
