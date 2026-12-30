// Modo no toque: dedo no carro joga água, dedo fora do carro ou setas dá a volta.
//
// Dois cuidados para o toque "pegar" sempre:
//   - a mira fica um pouco acima do dedo, para o dedo não tapar o que você lava;
//   - ímã: errou o carro por pouco? A mira pula para o ponto mais próximo da lataria.
import * as THREE from 'three';
import { DEDO } from './config.js';

const V = new THREE.Vector3(), OLHA = new THREE.Vector3();
const VOLTAS = [0, 0.35, 0.7, 1], DIRECOES = 10;

export class ControleToque {
  constructor(area, camera, acertaCarro) {
    Object.assign(this, { area, camera, acertaCarro });
    this.mira = new THREE.Vector2(); this.apertando = false; this.ligado = false; this.andar = 0;
    this.angulo = 0.75; this.altura = 1.7; this.anguloVisto = 0.75; this.alturaVista = 1.7;
    this.dedo = null; this.girando = null; this.sensor = null;     // Sensor ligado = anda com o corpo
    area.addEventListener('pointerdown', (e) => this.#descer(e));
    area.addEventListener('pointermove', (e) => this.#mover(e));
    for (const t of ['pointerup', 'pointercancel']) area.addEventListener(t, (e) => this.#soltar(e));
  }

  #paraTela(x, y) { const r = this.area.getBoundingClientRect(); return new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2); }

  // procura o carro em volta do dedo, do mais perto para o mais longe
  #procurar(e) {
    const sobe = e.pointerType === 'mouse' ? 0 : DEDO.acima, x = e.clientX, y = e.clientY - sobe;
    for (const v of VOLTAS) for (let d = 0; d < (v ? DIRECOES : 1); d++) {
      const a = (d / DIRECOES) * Math.PI * 2, m = this.#paraTela(x + Math.cos(a) * DEDO.ima * v, y + Math.sin(a) * DEDO.ima * v);
      if (this.acertaCarro(m)) return m;
    }
    return null;
  }

  #descer(e) {
    if (!this.ligado) return;
    this.area.setPointerCapture(e.pointerId);
    const m = this.dedo === null && this.#procurar(e);
    if (m) { this.mira.copy(m); this.apertando = true; this.dedo = e.pointerId; }
    else if (!this.girando) this.girando = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }
  #mover(e) {
    if (e.pointerId === this.dedo) { this.ultimo = e; const m = this.#procurar(e); if (m) this.mira.copy(m); }
    const g = this.girando;
    if (g?.id === e.pointerId) { this.angulo -= (e.clientX - g.x) * 0.008; this.altura += (e.clientY - g.y) * 0.008; g.x = e.clientX; g.y = e.clientY; }
  }
  #soltar(e) {
    if (e.pointerId === this.dedo) { this.apertando = false; this.dedo = null; }
    if (this.girando?.id === e.pointerId) this.girando = null;
  }
  verCapo() { this.angulo = Math.round(this.angulo / (2 * Math.PI)) * 2 * Math.PI + 0.3; this.altura = 1.7; }
  parar() { this.apertando = false; this.dedo = this.girando = null; this.andar = 0; }

  // anda numa elipse em volta do carro, com um leve atraso para a câmera não dar tranco
  // elev = Elevador: com o carro no alto a câmera entra embaixo e olha para cima; com o capô aberto, vai para a frente
  atualizar(dt, elev) {
    this.angulo += this.andar * dt * 1.5;
    if (this.sensor?.vivo && this.ligado) { this.angulo += this.sensor.volta(); this.altura = this.sensor.altura() ?? this.altura; }
    this.altura = Math.min(3, Math.max(0.7, this.altura));
    const suave = dt ? 1 - Math.exp(-dt * 11) : 1;
    this.anguloVisto += (this.angulo - this.anguloVisto) * suave; this.alturaVista += (this.altura - this.alturaVista) * suave;
    const retrato = this.camera.aspect < 0.8, longe = (retrato ? 1.3 : 1) * (this.ligado ? 1 : 1.45);
    this.camera.position.set(Math.sin(this.anguloVisto) * 3.5 * longe, this.alturaVista * (this.ligado ? 1 : 1.15), Math.cos(this.anguloVisto) * 4.4 * longe);
    const s = Math.sin(this.anguloVisto), c = Math.cos(this.anguloVisto), olha = OLHA.set(0, this.ligado ? 0.62 : retrato ? -0.1 : 0.7, 0);
    if (elev?.capo) { this.camera.position.lerp(V.set(s * 1.9, this.alturaVista + 0.75, 1 + c * 2.3), elev.capo); olha.lerp(V.set(0, 0.62, 1), elev.capo); }
    if (elev?.sobe) { const k = Math.max(0, elev.sobe * 1.4 - 0.4); this.camera.position.lerp(V.set(s * 0.75, 0.42, c * 1.8), k); olha.lerp(V.set(s * 0.2, elev.altura + 0.2, c * 0.6), k); }
    this.camera.lookAt(olha);
  }
}
