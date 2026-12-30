// Dar a volta no carro andando de verdade, sem usar a câmera.
//
// A ideia: quem anda em volta de um carro olhando para ele vai girando o corpo junto.
// Deu meia volta no carro? O corpo virou 180 graus. Então basta o sensor de giro para
// saber de que lado do carro você está. E inclinar o celular para baixo sobe a câmera.
// Limite: ele não percebe se você chegou perto ou longe, só o giro.
import * as THREE from 'three';

const GIRO = new THREE.Quaternion(), EULER = new THREE.Euler(), OLHAR = new THREE.Vector3(), CIMA = new THREE.Vector3();
const TELA = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), DEITAR = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), RAD = Math.PI / 180;

export class Sensor {
  constructor() { this.ligado = false; this.vivo = false; this.ultimo = null; this.andou = 0; this.inclina = null; this.ouvir = (e) => this.#ler(e); }

  // pedir = true precisa vir de um toque na tela. Devolve true se o sensor respondeu.
  async ligar(pedir = true) {
    this.desligar();
    // dentro do Claude, a página pergunta antes; se a pessoa aceitar, a página recarrega
    if (pedir) try { await (await Promise.race([window.claude?.use?.('permissions') ?? null, new Promise((r) => setTimeout(() => r(null), 4000))]))?.request?.(['motion']); } catch { /* segue: o teste abaixo decide */ }
    // só "denied" é um não; nos outros casos quem decide é o teste de baixo, se chega leitura ou não
    if (pedir) try { if ((await window.DeviceOrientationEvent?.requestPermission?.()) === 'denied') return false; } catch { /* idem */ }
    addEventListener('deviceorientation', this.ouvir); this.ligado = true;
    for (let i = 0; i < 15 && !this.vivo; i++) await new Promise((r) => setTimeout(r, 100));
    if (!this.vivo) this.desligar();
    return this.vivo;
  }
  desligar() { removeEventListener('deviceorientation', this.ouvir); this.ligado = this.vivo = false; this.zerar(); }
  zerar() { this.ultimo = null; this.andou = 0; this.inclina = null; }

  #ler({ alpha, beta, gamma }) {
    if (alpha === null || beta === null) return;
    this.vivo = true;
    GIRO.setFromEuler(EULER.set(beta * RAD, alpha * RAD, -gamma * RAD, 'YXZ')).multiply(DEITAR).multiply(TELA.setFromAxisAngle(Z, -(screen.orientation?.angle ?? 0) * RAD));
    OLHAR.set(0, 0, -1).applyQuaternion(GIRO); CIMA.set(0, 1, 0).applyQuaternion(GIRO); this.inclina = OLHAR.y;
    // celular quase deitado: a direção do olhar some, então usa o topo do aparelho
    const d = Math.abs(OLHAR.y) > 0.85 ? CIMA.multiplyScalar(OLHAR.y > 0 ? -1 : 1) : OLHAR, rumo = Math.atan2(-d.x, -d.z);
    if (this.ultimo !== null) { const passo = rumo - this.ultimo; this.andou += Math.atan2(Math.sin(passo), Math.cos(passo)); }
    this.ultimo = rumo;
  }
  // quanto você girou desde a última pergunta (em radianos)
  volta() { const v = this.andou; this.andou = 0; return v; }
  // altura da câmera pela inclinação: olhando reto = baixa, olhando para baixo = alta
  altura() { return this.inclina === null ? null : THREE.MathUtils.mapLinear(THREE.MathUtils.clamp(-this.inclina, 0.1, 0.8), 0.1, 0.8, 0.85, 3); }
}
