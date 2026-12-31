// O que fica guardado no celular da pessoa: nome, inscritos, missões do dia, filtros e roupas.
const CHAVE = 'nptg-perfil';
export const FILTROS = [
  { id: 'normal', css: 'none', nome: 'Câmera', nivel: 1, tinta: [1, 1, 1], sat: 1 },
  { id: 'noturna', css: 'grayscale(1) sepia(1) hue-rotate(65deg) saturate(2.2)', nome: 'Visão noturna', nivel: 2, tinta: [.72, 1.18, .78], sat: .1 },
  { id: 'fita', css: 'sepia(.5) contrast(.9)', nome: 'Fita de 94', nivel: 4, tinta: [1.1, 1, .9], sat: .8, fita: .55 },
  { id: 'preto', css: 'grayscale(1) contrast(1.2)', nome: 'Filme mudo', nivel: 6, tinta: [1.06, 1.04, .98], sat: 0 },
  { id: 'sangue', css: 'grayscale(1) sepia(1) hue-rotate(-40deg) saturate(5) brightness(.75)', nome: 'Quarto escuro', nivel: 9, tinta: [1.5, .5, .42], sat: .3 },
];
export const VESTIDOS = [
  { id: 'sujo', nome: 'Pano encardido', nivel: 1, cor: null },
  { id: 'luto', nome: 'Luto', nivel: 3, cor: 0x2a2628 },
  { id: 'vinho', nome: 'Vinho seco', nivel: 5, cor: 0x7a2020 },
  { id: 'mar', nome: 'Afogada', nivel: 8, cor: 0x55787a },
];
const MISSOES = [
  { id: 'provas', txt: 'Filme 6 provas', alvo: 6 }, { id: 'monstro', txt: 'Filme o monstro 2 vezes', alvo: 2 }, { id: 'fuga', txt: 'Escape com vida', alvo: 1 }, { id: 'pegou', txt: 'Pegue 3 pessoas como monstro', alvo: 3 },
  { id: 'sustos', txt: 'Assombre o monstro 3 vezes', alvo: 3 }, { id: 'noites', txt: 'Jogue 3 noites', alvo: 3 }, { id: 'amigos', txt: 'Jogue uma noite com amigos', alvo: 1 },
];
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const TITULOS = ['Curioso', 'Cinegrafista', 'Caça-lendas', 'Sem juízo', 'Dono da madrugada', 'Lenda viva'];
export class Perfil {
  constructor() { let g = {}; try { g = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { /* sem memória */ } this.d = { nome: '', av: Math.floor(Math.random() * 5), xp: 0, filtro: 'normal', vestido: 'sujo', hist: {}, sens: 1, brilho: 1, volume: 1, sensor: true, noites: 0, fugas: 0, recado: null, viu: {}, ...g }; this.missoes(); }
  salva() { try { localStorage.setItem(CHAVE, JSON.stringify(this.d)); } catch { /* sem memória */ } }
  static custo(n) { return 90 * (n - 1) + 35 * (n - 1) * (n - 2); }   // inscritos para chegar ao nível n
  get nivel() { let n = 1; while (Perfil.custo(n + 1) <= this.d.xp) n++; return n; }
  get titulo() { return TITULOS[Math.min(TITULOS.length - 1, Math.floor((this.nivel - 1) / 3))]; }
  progresso() { const n = this.nivel, a = Perfil.custo(n), b = Perfil.custo(n + 1); return { n, falta: b - this.d.xp, k: (this.d.xp - a) / (b - a) }; }
  missoes() { const h = hoje(); if (this.d.dia !== h) { const d = new Date(), s = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate(); const l = [...MISSOES], r = []; let x = s; while (r.length < 3) { x = (x * 16807 + 11) % 2147483647; r.push(l.splice(x % l.length, 1)[0].id); } const ontem = new Date(Date.now() - 864e5), o = `${ontem.getFullYear()}-${ontem.getMonth() + 1}-${ontem.getDate()}`; this.d.seguidas = this.d.jogou === o ? this.d.seguidas ?? 0 : this.d.jogou === h ? this.d.seguidas : 0; this.d.dia = h; this.d.mis = r.map((id) => ({ id, q: 0, ok: false })); this.salva(); } return this.d.mis.map((m) => ({ ...MISSOES.find((k) => k.id === m.id), ...m })); }
  // Soma o que a noite rendeu e devolve a conta para a tela final.
  noite(p) {
    const nv = this.nivel, l = []; const soma = (t, v) => { if (v > 0) l.push([t, Math.round(v)]); }; soma('provas', p.provas * 18); soma('filmou ela', p.monstro * 40); soma('escapou', p.fuga * 60); soma('pegou gente', p.pegou * 35 + p.golpes * 12); soma('assombrou', p.sustos * 12); soma('a noite', 15 + Math.min(30, p.tempo / 12));
    const h = hoje(); if (this.d.jogou !== h) { this.d.seguidas = (this.d.seguidas ?? 0) + 1; this.d.jogou = h; soma(`${this.d.seguidas}º dia seguido`, Math.min(80, 15 * this.d.seguidas)); } this.missoes(); for (const m of this.d.mis) { const k = MISSOES.find((q) => q.id === m.id), v = m.id === 'noites' ? 1 : m.id === 'amigos' ? (p.amigos ? 1 : 0) : p[m.id] ?? 0; m.q = Math.min(k.alvo, m.q + v); if (!m.ok && m.q >= k.alvo) { m.ok = true; soma('missão', 50); } }
    const t = l.reduce((a, q) => a + q[1], 0); this.d.xp += t; this.d.noites++; this.d.fugas += p.fuga; this.salva(); const novo = this.nivel, abriu = [...FILTROS, ...VESTIDOS].filter((x) => x.nivel > nv && x.nivel <= novo); return { total: t, itens: l, subiu: novo > nv, novo, abriu };
  }
  filtro() { return FILTROS.find((f) => f.id === this.d.filtro) ?? FILTROS[0]; }
  vestido() { return VESTIDOS.find((f) => f.id === this.d.vestido) ?? VESTIDOS[0]; }
}
