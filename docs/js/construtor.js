// Junta centenas de modelos em poucos blocos de geometria: o mapa inteiro sai em ~25 desenhos por quadro.
import * as T from './three.module.min.js';
import { modelo, linear } from './modelos.js';
import { sorteador } from './util.js';

const hex = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const paraHsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; let h = 0; if (d) { h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };

export class Construtor {
  constructor(semente, tamBloco = 7.5) { this.r = sorteador(semente); this.tam = tamBloco; this.blocos = new Map(); this.ocup = []; this.seres = []; this.y = 0; this.tris = 0; }
  bloco(x, z) { const k = Math.floor(x / this.tam) + ',' + Math.floor(z / this.tam); let b = this.blocos.get(k); if (!b) this.blocos.set(k, b = { p: [], n: [], c: [], i: [] }); return b; }

  // Coloca um modelo. o = { r: graus, s: escala, y: altura, cor: troca a cor do telhado/pano, sol: não ocupa lugar }
  m(nome, x, z, o = {}) {
    const g = modelo(nome), s = o.s || 1, y = o.y ?? this.y;
    // Gente e bicho não entram no cenário parado: vão para a lista de quem tem vida (vida.js).
    if (/^((g\d+|et\d|zu\d|ca\d)[iwsy]|cao\d|cav\d|cervo|alce|lobo)$/.test(nome)) { this.seres.push({ nome, x, z, y, d: (o.r || 0) * Math.PI / 180, e: s, preso: !!o.sol }); if (!o.sol) this.reserva(x, z, .12 * s); return y + g.max[1] * s; }
    const a = (o.r || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), b = this.bloco(x, z), base = b.p.length / 3;
    let tr = null; if (o.cor) { const h = {}; new T.Color(o.cor).getHSL(h, T.SRGBColorSpace); tr = h; }
    const C = new T.Color();
    for (let i = 0; i < g.pos.length; i += 3) {
      const px = g.pos[i] * s, py = g.pos[i + 1] * s, pz = g.pos[i + 2] * s, nx = g.nor[i], nz = g.nor[i + 2];
      b.p.push(x + px * ca + pz * sa, y + py, z - px * sa + pz * ca);
      b.n.push(nx * ca + nz * sa, g.nor[i + 1], -nx * sa + nz * ca);
      let r = g.cor[i], gg = g.cor[i + 1], bb = g.cor[i + 2];
      if (tr) { const [h, st, l] = paraHsl(g.rgb[i], g.rgb[i + 1], g.rgb[i + 2]); if (h > (o.de?.[0] ?? .36) && h < (o.de?.[1] ?? .64) && st > .32) { C.setHSL(tr.h, tr.s, Math.min(.92, Math.max(.08, l * tr.l / .42)), T.SRGBColorSpace); r = C.r; gg = C.g; bb = C.b; } }
      const ao = .74 + .26 * Math.min(1, py / .22); // escurece de leve a base: assenta o objeto no chão
      b.c.push(r * ao, gg * ao, bb * ao);
    }
    for (const q of g.idx) b.i.push(q + base);
    this.tris += g.idx.length / 3;
    if (!o.sol) this.ocup.push([x + ((g.min[0] + g.max[0]) / 2 * ca + (g.min[2] + g.max[2]) / 2 * sa) * s, z + (-(g.min[0] + g.max[0]) / 2 * sa + (g.min[2] + g.max[2]) / 2 * ca) * s, (g.max[0] - g.min[0]) / 2 * s, (g.max[2] - g.min[2]) / 2 * s, ca, sa]);
    return y + g.max[1] * s;
  }
  alt(nome, s = 1) { return modelo(nome).max[1] * s; }

  // Formas simples: caixa, cilindro e chapa com contorno livre.
  geo(g, cor, x, z) {
    const b = this.bloco(x, z), base = b.p.length / 3, [r, gg, bb] = Array.isArray(cor) ? cor : hex(cor), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { b.p.push(p.getX(i), p.getY(i), p.getZ(i)); b.n.push(n.getX(i), n.getY(i), n.getZ(i)); b.c.push(r, gg, bb); }
    if (g.index) for (const q of g.index.array) b.i.push(q + base); else for (let i = 0; i < p.count; i++) b.i.push(base + i);
    this.tris += (g.index ? g.index.count : p.count) / 3; g.dispose();
  }
  caixa(x, y, z, w, h, d, cor, ocupa) { this.geo(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), cor, x, z); if (ocupa) this.ocup.push([x, z, w / 2, d / 2, 1, 0]); }
  caixaR(x, y, z, w, h, d, cor, ang) { this.geo(new T.BoxGeometry(w, h, d).rotateY(ang).translate(x, y + h / 2, z), cor, x, z); }
  cilindro(x, y, z, r, h, cor, lados = 20, r2 = r) { this.geo(new T.CylinderGeometry(r2, r, h, lados).translate(x, y + h / 2, z), cor, x, z); }
  chapa(pts, y, h, cor) { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], -p[1]))); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2).translate(0, y, 0); this.geo(g, cor, pts[0][0], pts[0][1]); }
  mancha(x, z, r, y, h, cor, dobra = .18) { const f = this.r() * 9, pts = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, q = r * (1 + dobra * Math.sin(a * 3 + f) + dobra * .5 * Math.sin(a * 5 + f * 2)); const l = (this.borda || 99) - .02, c = v => Math.max(-l, Math.min(l, v)); pts.push([c(x + Math.cos(a) * q), c(z + Math.sin(a) * q)]); } this.chapa(pts, y, h, cor); }
  piso(x0, z0, x1, z1, y, h, passo, c1, c2) { const nx = Math.round((x1 - x0) / passo), nz = Math.round((z1 - z0) / passo), w = (x1 - x0) / nx, d = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) this.caixa(x0 + (i + .5) * w, y, z0 + (j + .5) * d, w, h, d, (i + j) % 2 ? c1 : c2); }

  livre(x, z, hw, hd = hw, folga = .03) { // existe algo nesse retângulo?
    for (const [ox, oz, w, d, ca, sa] of this.ocup) { const dx = x - ox, dz = z - oz, lx = Math.abs(dx * ca - dz * sa), lz = Math.abs(dx * sa + dz * ca), e = Math.max(hw, hd); if (lx < w + e + folga && lz < d + e + folga) return false; }
    return true;
  }
  // Espalha n modelos numa área sem encavalar.
  espalha(nomes, n, x0, z0, x1, z1, o = {}) {
    nomes = [nomes].flat();
    for (let k = 0; k < n; k++) for (let t = 0; t < 14; t++) {
      const nome = this.r.um(nomes), g = modelo(nome), s = (o.s || 1) * this.r.entre(1 - (o.var ?? .12), 1 + (o.var ?? .12)), x = this.r.entre(x0, x1), z = this.r.entre(z0, z1);
      const R = Math.max(g.max[0] - g.min[0], g.max[2] - g.min[2]) / 2 * s * (o.aperta || .9);
      if (!this.livre(x, z, R) || (o.se && !o.se(x, z))) continue;
      this.m(nome, x, z, { r: o.r ?? this.r() * 360, s, y: typeof o.y === 'function' ? o.y(x, z) : o.y, cor: o.cor && this.r.um([o.cor].flat()) }); break;
    }
  }
  reserva(x, z, hw, hd = hw) { this.ocup.push([x, z, hw, hd, 1, 0]); }

  finaliza(material) {
    const grupo = new T.Group(), partes = [];
    for (const b of this.blocos.values()) {
      const g = new T.BufferGeometry(), p = new Float32Array(b.p), idx = new Uint32Array(b.i);
      g.setAttribute('position', new T.BufferAttribute(p, 3));
      g.setAttribute('normal', new T.BufferAttribute(new Int8Array(b.n.map(v => Math.round(v * 127))), 3, true));
      g.setAttribute('color', new T.BufferAttribute(new Uint16Array(b.c.map(v => Math.min(65535, Math.round(v * 65535)))), 3, true));
      g.setIndex(new T.BufferAttribute(idx, 1)); g.computeBoundingSphere();
      const m = new T.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; grupo.add(m); partes.push([p, idx]);
    }
    this.blocos.clear();
    return { grupo, partes };
  }
}
export { hex, linear };
