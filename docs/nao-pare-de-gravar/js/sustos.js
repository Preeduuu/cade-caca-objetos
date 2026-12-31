// SUSTOS SORTEADOS do modo história. Ninguém sabe quando vem nem qual vem: nem quem já jogou.
// Cada celular sorteia os seus. Na história em grupo, um pode ver uma coisa que os outros não viram.
import * as T from 'three';
import { Monstro, Pessoa } from './gente.js';
const R = Math.random, um = (l) => l[Math.floor(R() * l.length)], entre = (a, b) => a + R() * (b - a), giroAte = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const volta = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Sustos {
  constructor(P) { this.P = P; this.falta = entre(16, 34); this.saco = []; this.ativo = null; this.caras = 0; this.escuro = 1; }
  async monta(amigos = []) { const P = this.P; this.ela = await Monstro.cria(P.cfg.monstro); this.ela.raiz.visible = false; P.mapa.grupo.add(this.ela.raiz); if (amigos.length) { this.sosia = await Pessoa.cria(um(amigos)); this.sosia.raiz.visible = false; P.mapa.grupo.add(this.sosia.raiz); } }
  solta() { this.ela?.solta(); this.sosia?.solta(); }
  // procura um lugar livre, sem parede no meio, no ângulo pedido (0 = bem na frente, 3.14 = atrás)
  lugar(d0, d1, a0, a1) { const P = this.P, e = P.mim; for (let k = 0; k < 70; k++) { const d = entre(d0, d1), a = e.giro + entre(a0, a1) * (R() < .5 ? -1 : 1), x = e.x - Math.sin(a) * d, z = e.z - Math.cos(a) * d; if (x < .4 || z < .4 || x > P.mapa.d.larg - .4 || z > P.mapa.d.fundo - .4) continue; const c = P.mapa.livre[P.mapa.celula(x, z)]; if (c && P.mapa.ve(e.x, e.z, x, z)) return { x, z }; } return null; }
  noOlho(p, folga = .5) { const e = this.P.mim; return Math.abs(volta(Math.atan2(-(p.x - e.x), -(p.z - e.z)) - e.giro)) < folga && this.P.mapa.ve(e.x, e.z, p.x, p.z); }
  poe(b, p, costas) { const c = new T.Color(); this.P.mapa.ambiente(p.x, p.z, c); c.r += .02; c.g += .026; c.b += .036; b.luz.value.copy(c); b.raiz.position.set(p.x, 0, p.z); b.raiz.rotation.y = giroAte(p, this.P.mim) + (costas ? Math.PI : 0); b.vel = 0; b.ant.set(p.x, 0, p.z); b.raiz.visible = true; b.passo(.016, {}); }
  // o próximo susto demora sempre um tempo diferente; às vezes vêm dois colados, às vezes some por um minuto
  proximo() { const r = R(), k = this.P.duro ? .75 : 1; this.falta = (r < .15 ? entre(4, 8) : r < .75 ? entre(18, 38) : entre(45, 75)) * k; }
  tira() { if (!this.saco.length) { this.saco = ['fundo', 'fundo', 'atras', 'passos', 'apagao', 'porta', 'sussurro', 'recado', 'nada', ...(this.sosia ? ['sosia', 'sosia'] : []), ...(this.caras < 1 && R() < .55 ? ['cara'] : [])]; for (let i = this.saco.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [this.saco[i], this.saco[j]] = [this.saco[j], this.saco[i]]; } } return this.saco.pop(); }
  pode() { const P = this.P, e = P.mim, m = P.monstro; return e.est < 2 && e.esc < 0 && !P.caida && P.modoM !== 'galope' && !P.carroFica && !P.voltando && !P.preso && !(P.cara > 0) && !P.fim && (m.fora || Math.hypot(m.x - e.x, m.z - e.z) > 12); }

  passo(dt) {
    const P = this.P, u = P.motor.u; this.escuro += ((this.apaga ?? 1) - this.escuro) * Math.min(1, dt * 14); if (this.escuro < .995) u.expo.value *= this.escuro;
    if (this.ativo) { const a = this.ativo; a.t += dt; if (!this.pode() || a.passo(a, dt) === false) this.acaba(); return; }
    if (!this.pode()) return; this.falta -= dt; if (this.falta < 0) { this.proximo(); this.faz(this.tira()); }
  }
  acaba() { this.ativo = null; this.apaga = 1; if (this.ela) this.ela.raiz.visible = false; if (this.sosia) this.sosia.raiz.visible = false; }
  some(v = .45) { this.P.motor.u.falha.value = 1.3; this.P.som.toca('falha', { v }); return false; }

  faz(nome) {
    const P = this.P, s = P.som, e = P.mim, ela = this.ela; this.ultimo = nome; let p; const liga = (passo, d = {}) => { this.ativo = { t: 0, passo, ...d }; };
    switch (nome) {
      case 'fundo': { // parada longe, na borda da imagem. Olhou de verdade, sumiu
        if (!(p = this.lugar(5.5, 12, .3, .65) ?? this.lugar(5, 13, 0, .7))) return this.faz('porta'); this.poe(ela, p); const quer = entre(.15, .8); liga((a, dt) => { ela.passo(dt, {}); ela.raiz.rotation.y = giroAte(p, e); if (this.noOlho(p, .3)) a.v = (a.v ?? 0) + dt; if (a.v > .1 && !a.s) { a.s = 1; s.toca(um(['cordas1', 'impacto2', 'impacto3']), { v: .55 }); } return a.v > quer || a.t > 14 || Math.hypot(p.x - e.x, p.z - e.z) < 2.5 ? this.some() : true; }); break; }
      case 'atras': { // vem para trás de você em silêncio e espera
        if (!(p = this.lugar(1.5, 2.3, 2.6, 3.14))) return this.faz('sussurro'); this.poe(ela, p); s.toca('pano', { pos: p, v: .35 }); const ate = entre(4, 8); liga((a, dt) => { ela.passo(dt, { caca: true }); ela.raiz.rotation.y = giroAte(p, e); if (this.noOlho(p, .55)) { if (!a.s) { a.s = a.t; s.toca('impacto1', { v: .95 }); s.toca('criatura2', { v: .7 }); P.vibra(180); P.motor.tremor = 1.1; } } if (a.s && a.t - a.s > .38) return this.some(.8); if (a.t > ate && !a.s) { s.toca('respira', { pos: p, v: 1, tom: .7 }); return this.some(.1); } return Math.hypot(p.x - e.x, p.z - e.z) < 5; }); break; }
      case 'passos': { // alguém anda atrás de você e para quando você para
        let n = 3 + Math.floor(R() * 4), q = .2; liga((a, dt) => { q -= dt; if (e.mexe && q < 0) { q = .52; n--; const x = e.x + Math.sin(e.giro) * 2.6, z = e.z + Math.cos(e.giro) * 2.6; s.passo(P.mapa.sala(e.x, e.z)?.piso, { x, z }, true); } if (n <= 0) { s.toca('pano', { pos: { x: e.x + Math.sin(e.giro), z: e.z + Math.cos(e.giro) }, v: .7 }); return false; } return a.t < 16; }); break; }
      case 'apagao': { // a luz cai. Quando volta, ela está ali
        this.apaga = .03; s.toca('desliga', { v: .8 }); s.toca('grave', { v: .5 }); const dura = entre(1.4, 3), vem = R() < .6; liga((a, dt) => { if (a.t < dura) { if (!a.c && a.t > dura * .5) { a.c = 1; s.toca('coracao', { v: .9, eco: 0 }); } return true; } if (!a.v) { a.v = 1; this.apaga = 1; s.toca('liga', { v: .6 }); if (!vem || !(p = this.lugar(2.1, 3.6, 0, .25))) return false; this.poe(ela, p); s.toca(um(['impacto1', 'criatura1', 'cordas2']), { v: .9 }); P.vibra(140); P.motor.tremor = .9; } ela.passo(dt, { caca: true }); return a.t > dura + .42 ? this.some(.6) : true; }); break; }
      case 'porta': { const a = R() * 6.28, d = entre(3, 7); s.toca(um(['porta_fecha', 'cai_metal', 'vaso', 'cai_madeira', 'batida']), { pos: { x: e.x + Math.cos(a) * d, z: e.z + Math.sin(a) * d }, v: 1, alcance: 22 }); P.motor.tremor = .35; P.vibra(40); break; }
      case 'sussurro': { const l = R() < .5 ? 1 : -1, x = e.x + Math.cos(e.giro) * l * .7, z = e.z - Math.sin(e.giro) * l * .7; s.toca(um(['sussurro', 'riso', 'gemido']), { pos: { x, z }, v: .95, tom: entre(.8, 1.05) }); break; }
      case 'recado': { P.recadoSolto?.(); break; }
      case 'nada': { // o pior: a música sobe, e não acontece nada
        s.toca('cordas1', { v: .7 }); s.toca('grave', { v: .5 }); this.falta = entre(3, 22); break; }
      case 'cara': { this.caras++; P.cara = .3; s.toca('criatura3', { v: .9 }); s.toca('falha', { v: .6 }); P.vibra(120); break; }
      case 'sosia': { // um amigo seu, de costas, onde ele não está
        if (!(p = this.lugar(4.5, 10, .1, .6) ?? this.lugar(4, 11, 0, .8))) return this.faz('passos'); const b = this.sosia; this.poe(b, p, true); b.halo.material.opacity = 0; b.cel.visible = false; const fica = entre(1.2, 2.6); liga((a, dt) => { b.passo(dt, {}); if (this.noOlho(p, .35)) a.v = (a.v ?? 0) + dt; if (a.v > fica * .6) { b.raiz.rotation.y += dt * 5; if (!a.s) { a.s = 1; s.toca('osso', { pos: p, v: 1 }); } } if (a.v > fica) { s.toca('impacto3', { v: .6 }); return this.some(); } return a.t < 18 && Math.hypot(p.x - e.x, p.z - e.z) > 2.2 ? true : this.some(); }); break; }
    }
  }
}
export { um, entre };
