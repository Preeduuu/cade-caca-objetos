// A MORTE: ela agarra pelo pescoço, ergue, estala e larga. Todo celular desenha a mesma cena, cada um do seu lado:
// a vítima vê o rosto dela, o monstro vê de fora, e quem estiver perto vê os dois. O corpo fica no chão.
import * as T from 'three';
import { alcanca } from './gente.js';
const A = new T.Vector3();
const suave = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, volta = (a) => Math.atan2(Math.sin(a), Math.cos(a)), COR = new T.Color(), R = Math.random;
export const ESTALO = 1.75, FIM = 3.5, ALTO = .36;

export class Morte {
  constructor(P, g) {
    this.P = P; this.g = g; this.t = 0; const m = this.m = P.monstro; let dx = m.x - g.x, dz = m.z - g.z, d = Math.hypot(dx, dz); if (m.fora || d < .15 || d > 3) { dx = -Math.sin(g.giro); dz = -Math.cos(g.giro); d = 1; } this.dx = dx / d; this.dz = dz / d; this.x = g.x; this.z = g.z; this.mx = g.x + this.dx * .66; this.mz = g.z + this.dz * .66;
    if (!m.fora && P.meu(m.k)) { m.x = this.mx; m.z = this.mz; m.rota = null; } this.giroV = Math.atan2(-this.dx, -this.dz); this.eu = g === P.mim; this.g0 = g.giro; this.i0 = g.incl ?? 0; this.sorte = R() < .5 ? 1 : -1; if (P.souMonstro) this.lado(); this.sons();
  }
  sons() { const { P, g } = this, s = P.som, pos = this.eu ? null : { x: this.x, z: this.z }, q = g.boneco.sexo === 'female' ? 'ela' : 'ele'; s.toca('golpe', { pos, v: .9 }); s.toca('criatura' + (1 + Math.floor(R() * 3)), { pos, v: 1, alcance: 30 }); this.grito = s.toca('grito_' + q + (1 + (g.av ?? 0) % 2), { pos, v: 1, alcance: 70, quando: .18 }); if (this.eu) { s.toca('cordas2', { v: .85 }); P.vibra([200, 60, 500, 60, 300]); } }
  lado() { // de que lado dá para ver a cena sem parede na frente
    const cx = this.cx = this.x + this.dx * .33, cz = this.cz = this.z + this.dz * .33; let b = null; for (const d of [2.1, 1.7, 1.35]) for (const a of [1.15, -1.15, 1.6, -1.6, .8, -.8, 2.1, -2.1]) { const c = Math.cos(a), s = Math.sin(a), x = cx + (-this.dx * c + this.dz * s) * d, z = cz + (-this.dz * c - this.dx * s) * d; if (!b && this.P.mapa.livre[this.P.mapa.celula(x, z)] && this.P.mapa.ve(cx, cz, x, z)) b = [x, z]; } this.cam = b ?? [cx + this.dz * 1.3, cz - this.dx * 1.3];
  }
  get acabou() { return this.t > FIM; }
  passo(dt) { // os dois corpos
    const { P, g, m } = this, t = this.t += dt, b = g.boneco, e = m.boneco, s = P.som, pos = this.eu ? null : { x: this.x, z: this.z }; P.mapa.ambiente(this.x, this.z, COR); COR.r += .03; COR.g += .035; COR.b += .045; b.luz.value.copy(COR); if (e) e.luz.value.copy(COR);
    if (!this.largou && t > ESTALO) { this.largou = true; this.grito?.pare(.03); s.toca('osso', { pos, v: 1, tom: .8 }); s.toca('impacto1', { pos, v: .9 }); setTimeout(() => { if (!P.acabou) { s.toca('cai_madeira', { pos, v: .9 }); s.toca('pano', { pos, v: .8 }); } }, 430); if (this.eu || P.souMonstro) { P.vibra(260); P.motor.tremor = 1.4; } } if (!this.luta && t > .7) { this.luta = true; s.toca('respira', { pos, v: .8, tom: 1.25 }); }
    const ergue = suave(.12, .55, t) * (1 - suave(ESTALO, ESTALO + .38, t)), vivo = t < ESTALO ? suave(.2, .5, t) : Math.max(0, 1 - (t - ESTALO) * 5), cai = suave(ESTALO + .12, ESTALO + .72, t);
    if (!this.eu) { b.raiz.visible = true; b.cel.visible = t < .5; b.facho.visible = false; b.halo.material.opacity = 0; b.vel = 0; b.passo(dt, {}); this.debate(b, t, vivo, cai); deita(b, this.x - this.dx * .25 * cai, this.z - this.dz * .25 * cai, Math.atan2(this.dx, this.dz), cai, ergue * ALTO, this.sorte); if (cai >= 1 && !g.corpo_) g.corpo_ = { x: this.x - this.dx * .25, z: this.z - this.dz * .25, giro: Math.atan2(this.dx, this.dz), lado: this.sorte }; }
    if (e) { const some = m.fora && t > FIM - .3; e.raiz.visible = !some; e.raiz.position.set(this.mx, 0, this.mz); e.raiz.rotation.set(0, Math.atan2(-this.dx, -this.dz), 0); e.ant.set(this.mx, 0, this.mz); e.vel = 0; e.passo(dt, { caca: true }); const k = suave(0, .3, t) * (1 - suave(ESTALO + .1, ESTALO + .7, t)); if (k > .01) { if (this.eu) A.set(this.x, 1.58 + ALTO * ergue - .24, this.z); else { const n = b.b('Neck'); n.updateWorldMatrix(true, false); A.setFromMatrixPosition(n.matrixWorld); A.y += .03; } for (const [l, q] of [['L', 1], ['R', -1]]) alcanca(e, l, A, this.dz * q * .055, -this.dx * q * .055, k); } if (t < ESTALO) e.boca(.9); e.b('Head')?.rotateZ(t > ESTALO + .5 ? .5 * suave(ESTALO + .5, ESTALO + 1.1, t) : 0); }
  }
  debate(b, t, k, cai) { const f = Math.sin(t * 17) * k, h = Math.sin(t * 13 + 1) * k; b.b('L Thigh')?.rotateZ(.35 * k + f * .4); b.b('R Thigh')?.rotateZ(.3 * k - f * .4); b.b('L Calf')?.rotateZ(-.7 * k + h * .4); b.b('R Calf')?.rotateZ(-.6 * k - h * .4); b.b('L UpperArm')?.rotateZ(-1.1 * k + h * .15); b.b('L Forearm')?.rotateZ(-.9 * k); b.b('R UpperArm')?.rotateZ(-.5 * k + f * .15); b.b('Head')?.rotateZ(-.55 * k); b.b('Neck')?.rotateZ(-.25 * k); if (t > ESTALO) mole(b, 1); }
  olho(c, u) { // a câmera
    const { P } = this, t = this.t;
    if (this.eu) {
      const k = suave(0, .22, t), alto = 1.58 + ALTO * suave(.12, .55, t), perto = .30 * suave(.9, ESTALO, t), tr = (t < ESTALO ? .012 + .03 * t : .01); if (t < ESTALO) { c.position.set(this.x + this.dx * perto + (R() - .5) * tr, alto + (R() - .5) * tr, this.z + this.dz * perto + (R() - .5) * tr); c.rotation.set(this.i0 * (1 - k) + (-.13 + Math.sin(t * 9) * .03) * k, this.g0 + volta(this.giroV - this.g0) * k, Math.sin(t * 7) * .06 * k, 'YXZ'); u.dor.value = suave(.4, ESTALO, t) * .95; u.falha.value = Math.max(u.falha.value, t < .3 ? 1 : .25); }
      else { const q = suave(0, .42, t - ESTALO), y = 1.94 + (.14 - 1.94) * q * q; c.position.set(this.x - this.dx * .55 * q, y, this.z - this.dz * .55 * q); c.rotation.set(-.13 + .62 * q, this.giroV + .12 * this.sorte * q, 1.05 * this.sorte * q, 'YXZ'); u.dor.value = .95 - .45 * suave(ESTALO, FIM, t); u.falha.value = Math.max(u.falha.value, t - ESTALO < .16 ? 2 : 0); u.preto.value = t - ESTALO < .09 ? 1 : suave(FIM - .45, FIM - .05, t); } P.motor.luz.intensity = 3.4; return true;
    }
    if (P.souMonstro) { const a = suave(0, FIM, t) * .35, [x, z] = this.cam, q = t > ESTALO ? suave(ESTALO, ESTALO + .7, t) : 0; c.position.set(x + (this.cx - x) * (.06 + a * .5), 1.42 - .35 * q, z + (this.cz - z) * (.06 + a * .5)); c.lookAt(this.cx - this.dx * .75 * q, 1.45 - .8 * q, this.cz - this.dz * .75 * q); c.rotation.z += .05 * this.sorte; if (t < ESTALO) { c.position.x += (R() - .5) * .015; c.position.y += (R() - .5) * .015; } P.motor.luz.intensity = 9; P.motor.luz.color.set(0xffe6da); u.dor.value = 0; u.expo.value = 2; return true; }
    return false;
  }
  fim() { if (this.eu) { this.P.motor.u.preto.value = 0; this.P.motor.u.dor.value = 0; } if (this.m.fora && this.m.boneco) this.m.boneco.raiz.visible = false; }
}
function mole(b, k) { b.b('Head')?.rotateX(.5 * k); b.b('L UpperArm')?.rotateY(.5 * k); b.b('R UpperArm')?.rotateY(-.4 * k); b.b('L Thigh')?.rotateY(.18 * k); b.b('R Calf')?.rotateZ(-.45 * k); }
function deita(b, x, z, giro, cai, y, lado) { b.raiz.position.set(x, y + .13 * cai, z); b.raiz.rotation.order = 'YXZ'; b.raiz.rotation.set(-Math.PI / 2 * cai, giro, .12 * lado * cai); }
export function corpo(P, g, dt) { // depois da cena, o corpo continua lá
  const b = g.boneco, c = g.corpo_; b.raiz.visible = true; if (c.pronto) return; c.pronto = true; b.vel = 0; b.passo(.001, {}); mole(b, 1); b.cel.visible = false; deita(b, c.x, c.z, c.giro, 1, 0, c.lado);
}
export function levanta(g) { const b = g.boneco; g.corpo_ = null; b.raiz.rotation.set(0, 0, 0); b.raiz.position.y = 0; b.cel.visible = true; }
