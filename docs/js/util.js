// Ferramentas pequenas usadas por todo o jogo.
export function sorteador(semente) { // gera sempre a mesma sequência para a mesma semente
  let a = semente >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.entre = (x, y) => x + r() * (y - x);
  r.um = l => l[Math.floor(r() * l.length)];
  r.mistura = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  return r;
}
export const limita = (v, a, b) => Math.max(a, Math.min(b, v));
export const tempo = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const suave = (a, b, x) => { x = limita((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const guarda = { // lembra preferências e recordes neste aparelho
  le(k, padrao) { try { const v = localStorage.getItem('cade.' + k); return v === null ? padrao : JSON.parse(v); } catch { return padrao; } },
  grava(k, v) { try { localStorage.setItem('cade.' + k, JSON.stringify(v)); } catch {} },
};
