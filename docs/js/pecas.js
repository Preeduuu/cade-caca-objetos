// Listas de peças e movimentos usados por vários mapas.
export const GENTE = (p = 'iwy') => { const l = []; for (let i = 0; i < 12; i++) for (const c of p) l.push('g' + i + c); return l; };
export const VERDES = ['arvA', 'arvB', 'arvC', 'arvD', 'arvE']; export const ARBS = ['arbA', 'arbB', 'arbC']; export const FLORES = ['florV', 'florA', 'florR'];
export const TELHAS = ['#e2653b', '#d9483b', '#2f8f9d', '#e8a33a', '#7a5bb0', '#3f7fc4'];
export const nuvem = (x, y, z, s, f) => ({ nome: f % 2 ? 'nuvemG' : 'nuvemP', s, p: [x, y, z], r: f * 50, anda(m, t) { m.position.x = x + Math.sin(t * .05 + f) * 1.6; m.position.z = z - Math.sin(t * .05 + f) * 1.6; m.position.y = y + Math.sin(t * .4 + f) * .12; } });
export const balanca = (nome, x, y, z, r, s = 1, f = 0) => ({ nome, s, p: [x, y, z], r, fixo: true, anda(m, t) { m.position.y = y + Math.sin(t * 1.1 + f) * .035; m.rotation.x = Math.sin(t * .8 + f) * .03; m.rotation.z = Math.sin(t * .9 + f * 2) * .035; } });

