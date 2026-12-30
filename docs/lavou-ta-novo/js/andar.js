// Modo andando (AR). A câmera do celular mede os passos; o cenário cobre a imagem dela.
//
// 1. "posicionar": mostra o cômodo real e a faixa da área livre no chão.
// 2. "jogar": o lava-jato cobre tudo. Saiu da área? O cômodo real volta a aparecer.
import * as THREE from 'three';
import { TAMANHOS } from './config.js';

export async function temAndar() {
  try { return !!(await navigator.xr?.isSessionSupported('immersive-ar')); } catch { return false; }
}

export class ControleAndar {
  constructor(renderer, cena, mundo, ajustarEscala) {
    Object.assign(this, { renderer, cena, mundo, ajustarEscala }); this.ligado = false; this.fase = ''; this.giro = 0; this.espiar = false;
    this.marca = new THREE.Group(); this.marca.visible = false; cena.add(this.marca);
  }

  async entrar(tamanho, telaHTML, aoSair) {
    this.tam = TAMANHOS[tamanho];
    const sessao = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['dom-overlay'], optionalFeatures: ['hit-test', 'anchors'], domOverlay: { root: telaHTML } });
    this.sessao = sessao; this.hit = null;
    sessao.addEventListener('end', () => { this.ligado = false; this.fase = ''; this.marca.visible = false; this.hit = null; aoSair(); });
    this.renderer.xr.setReferenceSpaceType('local');
    await this.renderer.xr.setSession(sessao);
    try { const visao = await sessao.requestReferenceSpace('viewer'); this.hit = await sessao.requestHitTestSource({ space: visao }); } catch { /* sem detecção de chão: usa altura estimada */ }
    this.#desenharMarca(); this.mundo.visible = false; this.achouChao = false; this.leituras = 0; this.ultimoToque = this.ancora = null; this.giro = 0; this.fase = 'posicionar'; this.ligado = true;
  }

  sair() { this.sessao?.end().catch(() => {}); }

  // retângulo da área que precisa estar livre + sombra do carro no meio
  #desenharMarca() {
    const [w, c] = this.tam.area, e = this.tam.escala, plano = (x, z, a, b, cor, op) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(a, b).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, depthTest: false })); m.position.set(x, 0, z); this.marca.add(m);
    };
    this.marca.clear();
    plano(0, 0, w, c, '#f2b134', 0.18); plano(0, 0, 1.7 * e, 3.8 * e, '#d8282f', 0.75); plano(0, 1.55 * e, 1.3 * e, 0.25 * e, '#f3ead8', 0.9);
    for (const s of [-1, 1]) { plano((s * w) / 2, 0, 0.05, c, '#f2b134', 1); plano(0, (s * c) / 2, w, 0.05, '#f2b134', 1); }
  }

  confirmar() {
    if (this.fase !== 'posicionar' || !this.marca.visible || !this.firme) return false;
    this.mundo.position.copy(this.marca.position); this.mundo.quaternion.copy(this.marca.quaternion); this.mundo.scale.setScalar(this.tam.escala);
    this.mundo.updateMatrixWorld(true); this.ajustarEscala(this.tam.escala);
    this.marca.visible = false; this.mundo.visible = true; this.fase = 'jogar'; this.entrou = false; this.#prender(); return true;
  }

  // Âncora: pede ao celular para vigiar este ponto do chão. Quando ele corrige o
  // próprio mapa da sala, o carro acompanha em vez de escorregar.
  async #prender() {
    this.ancora = null;
    try { this.ancora = await this.ultimoToque?.createAnchor?.(); this.desvio = null; } catch { /* aparelho sem âncora */ }
  }
  #seguirAncora(quadro, espaco) {
    const p = this.ancora && quadro.getPose(this.ancora.anchorSpace, espaco); if (!p) return;
    const q = QA.copy(p.transform.orientation), pos = N.copy(p.transform.position);
    if (!this.desvio) { this.desvio = { p: this.mundo.position.clone().sub(pos).applyQuaternion(GI.copy(q).invert()), q: GI.copy(q).invert().multiply(this.mundo.quaternion).clone() }; return; }
    this.mundo.position.lerp(L.copy(this.desvio.p).applyQuaternion(q).add(pos), 0.15); this.mundo.quaternion.slerp(q.multiply(this.desvio.q), 0.15);
  }

  // devolve { perdido, fora } para a tela avisar
  atualizar(quadro, camera) {
    if (!this.ligado || !quadro) return {};
    const espaco = this.renderer.xr.getReferenceSpace(), pose = espaco && quadro.getViewerPose(espaco);
    const perdido = !pose || pose.emulatedPosition;
    if (!pose) return { perdido };
    const { x, y, z } = pose.transform.position; P.set(x, y, z); Q.copy(pose.transform.orientation); F.set(0, 0, -1).applyQuaternion(Q);

    if (this.fase === 'posicionar') {
      // só vale superfície deitada: parede e lateral de móvel não servem de chão
      const achados = this.hit ? quadro.getHitTestResults(this.hit).map((h) => ({ h, pose: h.getPose(espaco) })) : [];
      const bom = achados.find(({ pose: q }) => q && 1 - 2 * (q.transform.orientation.x ** 2 + q.transform.orientation.z ** 2) > 0.94), toque = bom?.pose;
      if (bom) this.ultimoToque = bom.h;
      if (toque) {
        // suaviza a leitura do chão, que treme; se pulou muito, vai direto
        const novo = N.copy(toque.transform.position), pulo = this.marca.position.distanceTo(novo) > 0.6;
        this.marca.position.lerp(novo, pulo || !this.achouChao ? 1 : 0.18); this.leituras = pulo ? 0 : this.leituras + 1; this.achouChao = true;
      }
      // sem hit-test: supõe o chão 1,35 m abaixo do celular
      else if (!this.hit) { this.achouChao = F.y < -0.2; if (this.achouChao) this.marca.position.copy(P).addScaledVector(F, Math.min(3, 1.35 / -F.y)).setY(y - 1.35); }
      // mesa e sofá não servem: o chão fica bem abaixo da mão
      this.alto = y - this.marca.position.y < 0.75;
      this.firme = !this.hit || this.leituras > 12;      // só deixa confirmar com o chão estável
      this.marca.visible = this.achouChao && !this.alto;
      this.marca.rotation.y = Math.atan2(F.x, F.z) + Math.PI / 2 + this.giro;
      return { perdido };
    }
    this.#seguirAncora(quadro, espaco);
    // jogando: está dentro da faixa combinada?
    const l = L.copy(P).sub(this.mundo.position).applyQuaternion(GI.copy(this.mundo.quaternion).invert());
    const fora = Math.abs(l.x) > this.tam.area[0] / 2 + 0.1 || Math.abs(l.z) > this.tam.area[1] / 2 + 0.1;
    if (!fora) this.entrou = true;      // pode ter colocado o carro de longe
    this.mostrarSala = fora || perdido || this.espiar;
    return { perdido, fora, chegando: fora && !this.entrou };
  }
}
const QA = new THREE.Quaternion(), N = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), F = new THREE.Vector3(), L = new THREE.Vector3(), GI = new THREE.Quaternion();
