// Elevador de oficina e capô: só movimento. t vai de 0 (fechado/no chão) a 1.
import * as THREE from 'three';

const suave = (t) => t * t * (3 - 2 * t);
export class Elevador {
  constructor(carro) {
    this.carro = carro; this.altura = 2.15; this.zerar(); this.grupo = new THREE.Group(); this.grupo.visible = false;
    const cor = (c, r = 0.5) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    const caixa = (w, h, d, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.castShadow = o.receiveShadow = true; return o; };
    this.postes = []; this.bracos = new THREE.Group();
    for (const s of [-1, 1]) {
      const poste = new THREE.Group(), coluna = caixa(0.24, 1, 0.34, cor('#ffc23d')), trilho = caixa(0.05, 1, 0.14, cor('#23302f'));
      coluna.position.y = trilho.position.y = 0.5; trilho.position.x = -s * 0.11; poste.position.x = s * 1.36; poste.add(coluna, trilho); this.postes.push(poste); this.grupo.add(poste);
      const carrinho = caixa(0.32, 0.34, 0.42, cor('#e03a2f')); carrinho.position.set(s * 1.32, 0.06, 0); this.bracos.add(carrinho);
      for (const z of [-0.75, 0.75]) { const b = caixa(0.74, 0.08, 0.12, cor('#e03a2f')); b.position.set(s * 1.0, 0.03, z * 0.55); b.rotation.y = s * z * 1.15; const pe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 14), cor('#23302f')); pe.position.set(s * 0.7, 0.1, z); this.bracos.add(b, pe); }
    }
    // lâmpada de oficina: ilumina o fundo do carro só quando ele está no alto
    this.luz = new THREE.DirectionalLight('#fff0cf', 0); this.luz.position.set(0.4, 0, 0.6); this.luz.target.position.set(0, 4, 0);
    this.grupo.add(this.bracos); this.fixo = new THREE.Group(); this.fixo.add(this.grupo, this.luz, this.luz.target);
  }
  zerar() { this.tSobe = this.tCapo = 0; this.querSobe = this.querCapo = false; }
  levantar() { this.querSobe = !this.querSobe; if (this.querSobe) this.querCapo = false; }
  abrirCapo() { if (this.querSobe) return; this.querCapo = !this.querCapo; }
  get sobe() { return suave(this.tSobe); }
  get capo() { return suave(this.tCapo); }

  // devolve true enquanto algo se mexe (a sombra precisa ser refeita)
  atualizar(dt) {
    const anda = (t, quer, vel) => Math.max(0, Math.min(1, t + (quer ? 1 : -1) * dt * vel));
    const a = this.tSobe, b = this.tCapo;
    this.tSobe = this.tCapo > 0 && this.querSobe ? a : anda(a, this.querSobe, 0.75); this.tCapo = anda(b, this.querCapo, 2);
    const y = this.sobe * this.altura; this.carro.elevar(y); this.carro.abrirCapo(this.capo * 1.15);
    this.grupo.visible = this.tSobe > 0; this.bracos.position.y = y;
    for (const p of this.postes) p.scale.y = Math.max(0.01, Math.min(1, this.tSobe * 2.5)) * (this.altura + 0.6);
    this.luz.intensity = this.sobe * 2.2;
    return a !== this.tSobe || b !== this.tCapo;
  }
}
