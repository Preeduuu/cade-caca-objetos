// Carrega o pacote de modelos 3D (pasta dados) e entrega cada um pronto para usar.
import { gunzipSync, strFromU8 } from './fflate.js';
const M = {}, cache = {};
const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const LIN = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });

// Os modelos vêm em pacotes: "base" serve os mapas comuns e cada mapa especial tem o seu.
const PACOTES = {}, TAM = {"base": 4304070, "castelo": 953694, "assombrado": 808242, "marte": 899750};
export function carregaPacote(nome, aoAndar = () => {}) { return PACOTES[nome] ||= baixa(nome, aoAndar).catch(e => { delete PACOTES[nome]; throw e; }); }
async function baixa(nome, aoAndar) {
  const r = await fetch('dados/' + nome + '.json'); if (!r.ok) throw new Error('Não consegui baixar os modelos (' + r.status + ')'); let texto = '';
  if (r.body && r.body.getReader) { const lei = r.body.getReader(), dec = new TextDecoder(); let n = 0; for (;;) { const { done, value } = await lei.read(); if (done) break; n += value.length; texto += dec.decode(value, { stream: true }); aoAndar(Math.min(1, n / TAM[nome])); } texto += dec.decode(); } else texto = await r.text();
  Object.assign(M, JSON.parse(strFromU8(gunzipSync(bytes(JSON.parse(texto).gz)))));
}

// Devolve { pos, nor, cor (linear), hsl, idx, min, max } na escala do jogo.
export function modelo(nome) {
  if (cache[nome]) return cache[nome];
  const m = M[nome]; if (!m) throw new Error('Modelo desconhecido: ' + nome);
  const p = new Uint16Array(bytes(m.p).buffer), n = new Int8Array(bytes(m.n).buffer), c = bytes(m.c), idx = new Uint16Array(bytes(m.i).buffer);
  const pos = new Float32Array(p.length), nor = new Float32Array(p.length), cor = new Float32Array(p.length);
  for (let i = 0; i < p.length; i++) { pos[i] = m.a[i % 3] + p[i] / 4095 * m.e[i % 3]; nor[i] = n[i] / 127; cor[i] = LIN[c[i]]; }
  return cache[nome] = { pos, nor, cor, rgb: c, idx, min: m.a, max: m.a.map((v, i) => v + m.e[i]) };
}
export const linear = LIN;
