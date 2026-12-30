// Mapas novos: Fazenda do Trem (grátis), Reino do Castelo, Cemitério Assombrado e Colônia em Marte.
import * as T from './three.module.min.js';
import { Construtor } from './construtor.js';
import { noCeu } from './motor.js';
import { GENTE, VERDES, ARBS, FLORES, TELHAS, nuvem, balanca } from './pecas.js';

const lista = (pre, n, poses) => { const l = []; for (let i = 0; i < n; i++) for (const p of poses) l.push(pre + i + p); return l; };
const laje = (b, L, c1, c2, topo) => { b.borda = L / 2; b.caixa(0, -.9, 0, L, .9, L, c1); b.caixa(0, -1.5, 0, L - .8, .6, L - .8, c2); b.caixa(0, 0, 0, L, .1, L, topo); };

/* ================= FAZENDA ================= */
// Trilho: quadrado de cantos redondos. s = distância andada; devolve x, z e o ângulo.
const TL = 12.7, TR = 3, RETA = 2 * (TL - TR), CURVA = Math.PI / 2 * TR, VOLTA = 4 * (RETA + CURVA);
function trilho(s) {
  s = (s % VOLTA + VOLTA) % VOLTA; const lado = Math.floor(s / (RETA + CURVA)), k = s - lado * (RETA + CURVA); let x, z, a;
  if (k < RETA) { x = -(TL - TR) + k; z = TL; a = Math.PI / 2; } else { const q = (k - RETA) / TR; x = TL - TR + Math.sin(q) * TR; z = TL - TR + Math.cos(q) * TR; a = Math.PI / 2 + q; }
  const g = lado * Math.PI / 2, c = Math.cos(g), n = Math.sin(g); return [x * c + z * n, -x * n + z * c, a + g];
}
const distTrilho = (x, z) => { const a = Math.max(Math.abs(x), Math.abs(z)), m = Math.min(Math.abs(x), Math.abs(z)), i = TL - TR; return m > i && a > i ? Math.abs(Math.hypot(a - i, m - i) - TR) : Math.abs(a - TL); };
export const naLinha = (x, z) => distTrilho(x, z) < .62;
export function fazenda() {
  const b = new Construtor(51), r = b.r; b.y = .1; laje(b, 30, '#8a6246', '#6b4a38', '#8cc653'); const fora = (x, z) => distTrilho(x, z) > .75;
  for (let i = 0; i < 16; i++) b.mancha(r.entre(-14, 14), r.entre(-14, 14), r.entre(.8, 1.9), .06, .045, '#7fba49');
  // estradas de terra
  b.chapa([[-11.6, -.8], [11.6, -.8], [11.6, .8], [-11.6, .8]], .07, .04, '#dcb780'); b.chapa([[-.8, -11.6], [.8, -11.6], [.8, 11.6], [-.8, 11.6]], .071, .04, '#dcb780'); b.mancha(0, 0, 2, .072, .042, '#e2c08c');
  // trilhos
  for (let s = 0; s < VOLTA; s += .34) { const [x, z, a] = trilho(s); b.caixaR(x, .1, z, .84, .04, .14, '#7a5138', a); } for (let s = 0; s < VOLTA; s += .22) for (const l of [-.24, .24]) { const [x, z, a] = trilho(s); b.caixaR(x + Math.cos(a) * l, .14, z - Math.sin(a) * l, .05, .05, .26, '#9aa3ab', a); }
  // sede
  b.m('casaE', -8.6, -9.4, { s: 1.35, cor: '#d3402a' }); b.m('estabulo', -4.2, -9.4, { s: 1.7, cor: '#d3402a' }); b.m('moinho', -10.2, -4.2, { s: 1.7, r: 45, cor: '#e8a33a' }); b.m('serraria', -4.6, -5, { s: 1.2, cor: '#2f8f9d', r: 15 }); b.m('poco', -7.4, -5.8, { s: 1, cor: '#d3402a' }); b.m('trator', -2.6, -2.4, { r: 60, s: 1.35 }); b.m('pickup', -6.3, -2.3, { r: 100, s: 1.15 }); b.caixa(-1.9, .1, -10.6, .9, 1.9, .9, '#d9dde0', 1); b.cilindro(-1.9, 2, -10.6, .5, .5, '#b4483a', 16, .05);
  b.espalha(['feno', 'feno', 'barrilP', 'saco', 'carrinho', 'cxMaca', 'cocho', 'cochoL', 'escada', 'toras', 'lixeira', 'cestaL', 'balde', 'cxAberta', 'arbA'], 40, -11.3, -8, -1.2, -1.2, { s: 1.3 });
  // roça de trigo e milho
  for (let i = 0; i < 10; i++) for (let j = 0; j < 9; j++) { const x = 1.9 + i * .52, z = -10.9 + j * .55; if ((i === 5 && j > 3) || r() < .06) continue; b.m('trigo', x, z, { s: 1.05, r: r() * 360, y: .1 }); }
  for (let i = 0; i < 8; i++) { b.caixa(7.7 + i * .5, .1, -7.9, .34, .06, 6.2, '#8d5a3a'); for (let j = 0; j < 12; j++) if (r() > .1) b.m('pesMilho', 7.7 + i * .5, -10.8 + j * .52, { s: .72, r: r() * 360, y: .15 }); }
  b.cilindro(4.2, .1, -4.6, .035, 1.1, '#7a5138', 6); b.caixa(4.2, .8, -4.6, .9, .05, .05, '#7a5138'); b.caixa(4.2, .6, -4.6, .3, .45, .16, '#2f6fbf'); b.cilindro(4.2, 1.06, -4.6, .15, .25, '#efd9a5', 10); b.cilindro(4.2, 1.28, -4.6, .28, .03, '#b98a3e', 14); b.cilindro(4.2, 1.3, -4.6, .15, .16, '#b98a3e', 12, .1); b.reserva(4.2, -4.6, .3);
  b.espalha(['feno', 'capim', 'planta', 'cestaL', 'carrinho', 'pesMilho'], 18, 1.4, -5.6, 7.2, -1.3, { s: 1.2 });
  // horta e pomar
  const H = ['couve', 'cenouraH', 'aboboraH', 'melanciaH', 'naboH', 'couve']; for (let i = 0; i < 6; i++) { b.caixa(-10.8 + i * .86, .1, 3.9, .56, .07, 4.6, '#8d5a3a'); for (let j = 0; j < 9; j++) if (r() > .08) b.m(H[i], -10.8 + i * .86, 1.9 + j * .5, { s: i === 2 || i === 3 ? .75 : .85, r: r() * 360, y: .16 }); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const x = -4.9 + i * 1.15, z = 1.8 + j * 1.15; b.m('macieira', x, z, { s: .95, r: r() * 360 }); for (let q = 0; q < 5; q++) b.caixa(x + r.entre(-.3, .3), .95 + r() * .45, z + .26 + r() * .1, .08, .08, .08, '#d3402a'); }
  // curral
  for (let x = -10.5; x < -5; x += 1) for (const z of [8.4, 11.2]) b.m('cerca', x, z + .47, { s: 1 }); for (const x of [-11, -5.1]) for (let z = 8.9; z < 11.3; z += 1) b.m('cerca', x + .47, z, { r: 90 }); b.espalha(['cav1', 'cav2', 'cav3', 'cav4'], 6, -10.4, 8.9, -5.8, 10.8, { s: 1 }); b.espalha(['feno', 'cocho', 'capim'], 7, -10.5, 8.8, -5.6, 10.9, { s: 1.2 });
  b.espalha(['cestaL', 'escada', 'cxMaca', 'feno', 'capim', ...FLORES], 26, -4.8, 7.6, -1.2, 11.4, { s: 1.15 });
  // lago com ponte
  b.mancha(6.2, 6.4, 3.7, .06, .05, '#e4cf98', .1); b.mancha(6.2, 6.4, 3.35, .07, .055, '#49b5dc', .1); b.m('ponte', 6.2, 6.4, { s: 1.5 }); b.reserva(6.2, 6.4, 2.6); for (const [x, z, g] of [[4.4, 5, 30], [7.9, 8, 80]]) b.m(x < 5 ? 'canoa' : 'bote', x, z, { y: .12, r: g, s: 1.3 }); for (let i = 0; i < 9; i++) { const a = r() * 6.28, q = r.entre(1.5, 2.6); b.m(r.um(['lirio', 'lirioG', 'taboa']), 6.2 + Math.cos(a) * q, 6.4 + Math.sin(a) * q, { y: .125, s: 1.2, r: r() * 360 }); }
  b.m('mesaPic', 2.2, 10, { s: 2 }); b.m('mesaPic', 10.4, 2.2, { s: 2 }); b.m('barraca', 10.3, 10.2, { r: -40, s: 1.3 }); b.espalha(['pedA', 'pedE', 'toco', 'tora', 'cestaL', 'taboa', 'arbB', 'bancoJ'], 24, 1.3, 1.3, 11.3, 11.4, { s: 1.25 });
  // estação
  b.caixa(-9, .1, 13.9, 4.4, .18, 1, '#c9a06d', 1); b.m('casaG', -9, 13.95, { s: .52, y: .28, cor: '#1d4f9f', sol: 1 }); for (const x of [-10.9, -7.2]) b.m('posteD', x, 14.2, { s: 1.3, y: .28, sol: 1 });
  b.espalha([...VERDES, 'arvG', 'macieira', 'pinheiro', 'carvalho'], 62, -14.6, -14.6, 14.6, 14.6, { s: 1.2, se: (x, z) => fora(x, z) && Math.max(Math.abs(x), Math.abs(z)) > 11.6 }); b.espalha([...VERDES, 'arvG'], 14, -11, -11, 11.4, 11.4, { s: 1.15 });
  b.espalha(GENTE(), 34, -11.4, -11.4, 11.4, 11.4); b.espalha(['cao1', 'cao2', 'cervo', 'alce', 'cav1', 'cav4'], 12, -11.4, -11.4, 11.4, 11.4, { var: .05 }); b.espalha([...FLORES, 'capim', 'capimP'], 120, -14.6, -14.6, 14.6, 14.6, { se: fora }); for (const [x, z] of [[-9.9, 14], [-8, 14.1]]) b.m('g' + (x < -9 ? 2 : 8) + 'i', x, z, { y: .28 });
  b.vivos = [['loco', 0], ['vagC', 1.5], ['vagT', 2.95], ['vagM', 4.4], ['vagB', 5.85]].map(([nome, d]) => ({ nome, s: .92, p: [0, .19, 0], anda(m, t) { const [x, z, a] = trilho(t * 1.7 - d); m.position.x = x; m.position.z = z; m.rotation.y = a; } }));
  for (let i = 0; i < 5; i++) b.vivos.push({ nome: 'nuvemP', s: .1, p: [0, 1, 0], anda(m, t) { const k = (t * .8 + i / 5) % 1, [x, z] = trilho(t * 1.7 - k * 1.7 + .35); m.position.set(x, 1.05 + k * 1.1, z); m.scale.setScalar(.04 + k * .13 * (k > .7 ? (1 - k) / .3 : 1)); } });
  b.vivos.push(nuvem(-19, 3, -9, .8, 1), nuvem(-9, 4, -19, .9, 2), nuvem(19, 2, -12, .7, 3)); return b;
}

/* ================= CASTELO ================= */
const M0 = 1.6; // face interna do fosso
export const noFosso = (x, z) => { const a = Math.max(x, z); return a > M0 - .75 && a < M0 + 2.3 && !(Math.abs(x + 5.2) < .55 && z > 0) && !(Math.abs(z + 5.2) < .55 && x > 0); };
// 1 = água do fosso, 2 = margem de fora (só quem nada passa por ali)
export const aguaFosso = (x, z) => { const a = Math.max(x, z); if (!noFosso(x, z)) return 0; return a > M0 + .45 && a < M0 + 1.88 ? 1 : a >= M0 + 1.88 ? 2 : 0; };
export function castelo() {
  const b = new Construtor(63), r = b.r; b.y = .1; laje(b, 30, '#87694c', '#69503c', '#93b955'); for (let i = 0; i < 18; i++) b.mancha(r.entre(-14, 14), r.entre(4, 14), r.entre(.8, 2), .06, .045, '#85ab4b'); const A = M0;
  b.caixa((A - 15) / 2, .02, (A - 15) / 2, A + 15, .1, A + 15, '#cdbf9f'); b.piso(-14.6, -14.6, A - .4, A - .4, .1, .025, 1.18, '#d5c8a9', '#c6b897'); b.y = .125;
  // fosso em L e pontes
  b.chapa([[-15, A + .35], [A + .35, A + .35], [A + .35, -15], [A + 2, -15], [A + 2, A + 2], [-15, A + 2]], .05, .06, '#3f9fc9'); for (const q of [.3, 1.9]) { b.caixa((A + q - 15) / 2, .05, A + q, A + q + 15, .1, .14, '#9b9484'); b.caixa(A + q, .05, (A + q - 15) / 2, .14, .1, A + q + 15, '#9b9484'); }
  for (let i = 0; i < 9; i++) { b.caixa(-5.2, .16, A + .1 + i * .24, 1.1, .06, .2, i % 2 ? '#a86d41' : '#b67a4b'); b.caixa(A + .1 + i * .24, .16, -5.2, .2, .06, 1.1, i % 2 ? '#a86d41' : '#b67a4b'); }
  // muralha: portões nas pontes, brasões e tochas
  const S = .86, W = 1.4 * S; for (let i = 0; i < 13; i++) { const p = A - .75 - i * W - W / 2 + .1, port = Math.abs(p + 5.2) < W / 2; const nm = port ? 'murP' : i % 4 === 2 ? 'murA' : 'mur'; if (p > -15) { b.m(nm, p, A - .15, { s: S }); b.m(nm, A - .15, p, { s: S, r: 90 }); if (i % 2 && !port) { b.m(['brasaoV', 'brasaoA', 'brasaoY'][i % 3], p, A - .13, { s: S * .85, sol: 1 }); b.m(['brasaoA', 'brasaoY', 'brasaoV'][i % 3], A - .13, p, { s: S * .85, r: 90, sol: 1 }); } } }
  b.m('torreB', A - .15, A - .15, { s: 1.15, cor: '#d3402a' }); b.m('torreB', -14, A - .3, { s: 1.05, cor: '#1d4f9f' }); b.m('torreB', A - .3, -14, { s: 1.05, cor: '#1d4f9f' });
  // pátio
  b.m('castelo', -10.4, -10.4, { s: 1.75, r: 45, cor: '#d3402a' }); b.m('quartel', -4.6, -11.6, { s: 1.35, cor: '#1d4f9f' }); b.m('igreja', -11.8, -4.6, { s: 1.6, r: 90, cor: '#e8a33a' }); b.m('ferreiro', -1.4, -11.6, { s: 1.5, cor: '#d3402a' }); b.m('arqueiros', -12, -1.4, { s: 1.35, r: 90, cor: '#1f7d5c' }); b.m('santuario', -7, -4.3, { s: 1.1 }); b.m('poco', -2.6, -7.8, { s: 1.1, cor: '#1d4f9f' });
  for (const [x, z, g] of [[-6.4, -7.6, 0], [-4.8, -7.6, 0], [-3.4, -3.2, 90]]) b.m('banquete', x, z, { s: 1.35, r: g }); for (const [x, z] of [[-8.6, -7.4], [-7.4, -8.6], [-1.6, -4]]) b.m('pendaoV', x, z, { s: 1.05 });
  b.espalha(['armas', 'flechas', 'barrilP', 'barris', 'cxPilha', 'alvoR', 'escada', 'arcaR', 'canhao', 'balasC', 'keg', 'carroca', 'cxAberta', 'balde', 'tecidos', 'pedras', 'feno'], 42, -13.6, -13.4, .2, .2, { s: 1.2 }); b.espalha([...GENTE('iwy'), 'ca2i', 'ca2w'], 26, -13.4, -13, .2, .2); b.espalha(['cav1', 'cav3', 'cav4', 'cao1'], 5, -13, -8, .2, .2);
  // campo do torneio (esquerda-baixo)
  b.chapa([[-13.6, 5.4], [-4.6, 5.4], [-4.6, 12], [-13.6, 12]], .07, .055, '#dfc38c'); for (let x = -13.2; x < -4.8; x += 1) for (const z of [5.4, 12]) b.m('cerca', x, z + .47); for (let x = -12.4; x < -5.6; x += 1) b.m('cerca', x, 9.1, { s: 1 });
  for (const [x, c] of [[-12.6, '#d3402a'], [-10.9, '#1d4f9f'], [-9.2, '#e8a33a'], [-7.5, '#1f7d5c'], [-5.8, '#7a5bb0']]) { b.m('tendaV', x, 13.4, { s: 1.35, cor: c, de: [-.01, .07] }); b.m('pendaoA', x + .8, 13, { s: .8 }); } b.m('arquib', -3.4, 7, { s: 1.5, r: -90 }); b.m('arquib', -3.4, 9.2, { s: 1.5, r: -90 }); b.m('cav1', -11.6, 8.2, { r: 90 }); b.m('cav3', -6.4, 9.9, { r: 270 });
  b.espalha(['alvoR', 'flechas', 'armas', 'barrilP', 'feno'], 14, -13.2, 5.9, -5, 11.6, { s: 1.3 }); b.espalha(GENTE(), 16, -13.4, 5.8, -2.4, 12.6);
  // vila e feira (direita)
  [['lar1', 5.6, -13], ['lar2', 8.2, -13], ['taverna', 11, -12.8], ['lar1', 13.4, -13], ['lar2', 13.4, -9.6], ['prefeitura', 5.8, -9.6], ['azenha', 5.4, -5.8]].forEach(([n, x, z], i) => b.m(n, x, z, { s: 1.5, cor: TELHAS[i % 6], r: n === 'azenha' ? 90 : 0 })); b.m('mercado', 9.6, -9.4, { s: 1.35, cor: '#d3402a' }); b.m('mercado', 9.4, -6, { s: 1.35, cor: '#1d4f9f', r: 15 }); b.m('carroca', 12.4, -6.4, { r: 200 }); b.m('moinho', 13.2, -3, { s: 1.5, cor: '#e8a33a' });
  b.espalha(['cestaL', 'pilhaC', 'cxMaca', 'cxLaranja', 'barrilPx', 'saco', 'feiraA', 'feiraB', 'feiraC', 'tecidos', 'carrinho', 'barrilP', 'farinha'], 36, 4.6, -11.4, 14.2, -1.4, { s: 1.25 }); b.espalha(GENTE(), 26, 4.6, -11.6, 14.2, -1);
  // acampamento goblin (frente)
  b.mancha(8.6, 8.4, 4.2, .06, .05, '#a99a63'); for (const [x, z, g] of [[6, 6.4, 20], [10.8, 5.9, -30], [11.6, 9.6, -80], [6.2, 10.8, 70]]) b.m('tendaR', x, z, { s: 1.15, r: g, cor: '#5c3a78' }); b.m('fogueira', 8.7, 8.4, { s: 1.8 }); b.cilindro(8.7, .16, 8.4, .2, .55, '#ff9a2e', 7, .01); b.cilindro(8.7, .16, 8.4, .11, .36, '#ffe07a', 7, .01); b.m('catapulta', 4.8, 8.7, { r: 225, s: 1.4 }); b.m('catapulta', 9.4, 4.6, { r: 215, s: 1.4 }); b.m('vigia', 12.8, 12.8, { s: 1.4, cor: '#5c3a78' });
  b.espalha(lista('ca', 2, 'iwsy'), 24, 5, 5, 12.4, 12.4, { s: 1.3 }); b.espalha(['armas', 'cranio', 'toras', 'barris', 'tora', 'balasC', 'pedE', 'cxB', 'saco', 'osso1'], 26, 4.6, 4.6, 13, 13, { s: 1.3 });
  b.espalha(['pinheiro', 'pinheiroF', 'bosque', 'carvalho', ...VERDES], 56, -14.4, 4.4, 14.4, 14.4, { s: 1.2, se: (x, z) => !(x < -2.4 && z < 14) }); b.espalha(['pinheiro', ...VERDES], 14, 4.4, -14.4, 14.4, 3.8, { s: 1.1 }); b.espalha([...FLORES, 'capim', 'capimP', 'pedA', 'toco'], 90, -14.4, 4.3, 14.4, 14.4); b.espalha([...FLORES, 'capim'], 30, 4.3, -14.4, 14.4, 4);
  b.vivos = [{ quadros: ['drag0', 'drag1', 'drag2', 'drag3'], fps: 7, s: 1.25, p: [0, 5, 0], anda(m, t) { const a = t * .32; m.position.set(-4 + Math.cos(a) * 9, 4.6 + Math.sin(t * .8) * .5, -4 - Math.sin(a) * 9); m.rotation.y = a + Math.PI; } }, nuvem(-19, 3, -9, .8, 1), nuvem(-9, 4, -19, .9, 2), nuvem(19, 2, -12, .7, 3)]; return b;
}

/* ================= CEMITÉRIO ================= */
export function assombrado() {
  const b = new Construtor(77), r = b.r, K = 14; b.y = .1; laje(b, 28, '#4a3b46', '#352a36', '#5f7a58'); b.brilhos = []; const luz = (x, z, q = 1.5, c = '#c9762a', y = .16) => b.brilhos.push([x, y, z, q, c]);
  for (let i = 0; i < 26; i++) b.mancha(r.entre(-13, 13), r.entre(-13, 13), r.entre(.7, 2), .06, .045, r() < .5 ? '#546d50' : '#6a7f56');
  const cam = '#8d8594'; b.chapa([[-.9, -13.6], [.9, -13.6], [.9, 13.8], [-.9, 13.8]], .07, .045, cam); b.chapa([[-13.6, -.9], [13.6, -.9], [13.6, .9], [-13.6, .9]], .071, .045, cam); b.mancha(0, 0, 2.6, .072, .047, '#9a91a3'); for (let i = 0; i < 60; i++) { const v = r() < .5, p = r.entre(-13, 13), q = r.entre(-.7, .7); b.m(r.um(['trilha1', 'trilha2', 'trilha3']), v ? q : p, v ? p : q, { r: r() * 360, y: .12, sol: 1 }); }
  // praça central
  b.cilindro(0, .1, 0, 1.3, .2, '#777f8b', 8); b.m('colunaC', 0, 0, { y: .3, s: 1.1 }); b.m('cranioV', 0, 0, { y: .3 + b.alt('colunaC', 1.1), s: 2.2, sol: 1 }); b.reserva(0, 0, 1.2); luz(0, 0, 3.4, '#6b8f3a');
  // igreja e mansão
  b.m('igreja', -8.8, -10.4, { s: 2.3, cor: '#4b3a78' }); b.m('casaE', 7.6, -11, { s: 1.7, cor: '#4b3a78' }); b.m('casaS', 11.6, -7, { s: 1.4, r: 90, cor: '#6a2f3f' }); luz(-8.8, -7.6, 2.4); luz(7.6, -9, 2.4); luz(9.6, -7, 2);
  b.m('cripta', -10.8, -3.4, { s: 1.35, r: 90 }); b.m('cripta', 9.4, 5, { s: 1.35 }); b.m('cripta', 3.4, -4.2, { s: 1.1 }); luz(-9, -3.4, 1.8, '#5b8f45'); luz(9.4, 7.2, 1.8, '#5b8f45');
  // fileiras de covas
  const T_ = ['cova1', 'cova2', 'cova3', 'lapide', 'lapide', 'cruz1', 'cruz2', 'altarV', 'placaV']; const fila = (x0, z0, nx, nz, dx, dz) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = x0 + i * dx + r.entre(-.08, .08), z = z0 + j * dz + r.entre(-.08, .08); if (!b.livre(x, z, .3)) continue; const n = r.um(T_); b.m(n, x, z, { s: 1.25, r: r.entre(-9, 9) }); if (/V$/.test(n)) luz(x, z + .1, .8); if (r() < .3) { b.caixa(x, .1, z + .62, .5, .05, .8, '#6b5242'); b.reserva(x, z + .62, .25, .4); } else if (r() < .2) b.m('buraco', x, z + .75, { s: .8, y: .112 }); } };
  fila(-12, 2, 6, 7, 1.9, 1.7); fila(2.4, 9.2, 6, 3, 1.95, 1.7); fila(2.2, 2.2, 3, 4, 1.8, 1.7); fila(-5.4, -6.4, 3, 3, 1.7, 1.7);
  for (let x = -13.2; x < 13.6; x += 1.44) { if (Math.abs(x) > 1) b.m(r() < .15 ? 'gradeQ' : 'gradeC', x, 13.55, { s: 1.2 }); if (Math.abs(x) > 1) b.m(r() < .15 ? 'gradeQ' : 'gradeC', 13.55, x, { s: 1.2, r: 90 }); } b.m('arcoP', 0, 13.55, { s: 1.5 }); b.m('arcoP', 13.55, 0, { s: 1.5, r: 90 }); b.m('arco', 0, 3.4, { s: 1.5 }); b.m('arco', 0, -6.6, { s: 1.5 });
  // pântano
  b.mancha(4.6, -8, 1.9, .07, .05, '#3f5a3c'); b.mancha(4.6, -8, 1.65, .08, .055, '#5fae5a', .12); luz(4.6, -8, 2.6, '#2f7a34'); b.reserva(4.6, -8, 1.6);
  for (const [x, z] of [[-1.4, 2], [1.4, 5.4], [-1.4, 9], [1.4, 12], [-1.4, -3], [1.4, -9.6], [-5, 1.4], [-9.4, -1.4], [5.6, 1.4], [10, -1.4]]) { b.m('posteC', x, z, { s: 1.35, r: x < 0 ? 90 : 270 }); luz(x + (x < 0 ? .4 : -.4), z, 2.1); }
  for (let i = 0; i < 46; i++) { const x = r.entre(-13, 13), z = r.entre(-13, 13), n = r.um(['abobJ', 'abobK', 'abobJ', 'lanternaS', 'velasC', 'bancoC']); if (!b.livre(x, z, .28)) continue; b.m(n, x, z, { r: r.entre(0, 90), s: 1.1 }); luz(x, z, n === 'bancoC' ? 1.2 : .95); }
  b.espalha(['secaG', 'secaD', 'secaM', 'secaP', 'pinhoG', 'pinhoM', 'pinhoY'], 56, -13.2, -13.2, 13, 13, { s: 1.1 }); b.espalha(['osso1', 'osso2', 'costelas', 'cranio', 'abobL', 'abobP', 'caixao', 'caixaoD', 'posteX', 'pedE', 'pedA', 'pilarC', 'toco', 'placaC'], 90, -13.2, -13.2, 13, 13, { s: 1.2 }); b.espalha(['capim', 'capimP'], 40, -13.2, -13.2, 13, 13); b.espalha(lista('zu', 4, 'iwwsy'), 52, -13, -13, 13, 13, { s: 1.3 });
  const voa = (cx, cz, q, v, f, y) => ({ quadros: ['fant0', 'fant1', 'fant2', 'fant3'], fps: 6, s: 1.1, p: [cx, y, cz], anda(m, t) { const a = t * v + f; m.position.set(cx + Math.cos(a) * q, y + Math.sin(t * 1.3 + f) * .3, cz - Math.sin(a) * q); m.rotation.y = a + (v > 0 ? Math.PI : 0); } });
  b.vivos = [voa(-6, 6, 4, .4, 0, 1.6), voa(5, 5, 5, -.33, 2, 1.9), voa(-6, -5, 4.4, .36, 4, 2.2), voa(6, -5, 4, -.42, 1, 1.8), voa(0, 0, 8, .22, 3, 2.6)];
  const lua = new T.Mesh(new T.SphereGeometry(3.4, 40, 28), new T.MeshBasicMaterial({ color: '#fff3cf', toneMapped: false })); lua.position.set(...noCeu(-13, 15, 30)); b.extras = [lua]; for (const [u, v, q] of [[-14.2, 16, .7], [-12, 13.6, .5], [-11.6, 16.2, .38], [-14.6, 13.9, .32]]) { const m = new T.Mesh(new T.CircleGeometry(q, 22), new T.MeshBasicMaterial({ color: '#ead9a6', toneMapped: false })); m.position.set(...noCeu(u, v, 26)); m.rotation.set(-37 * Math.PI / 180, 0, 0); const g = new T.Group(); g.add(m); m.position.set(0, 0, 0); g.position.set(...noCeu(u, v, 26)); g.rotation.y = Math.PI / 4; b.extras.push(g); }
  return b;
}

/* ================= MARTE ================= */
const PX = 1.4, PZ = 2, PR = 6.2; export const naPista = (x, z) => Math.abs(Math.hypot(x - PX, z - PZ) - PR) < .62;
function disco(luzes) { // disco voador feito só com formas
  const g = new T.Group(), L = c => new T.MeshLambertMaterial({ color: c }), B = (c, o = {}) => new T.MeshBasicMaterial({ color: c, toneMapped: false, ...o }), pt = l => l.map(p => new T.Vector2(...p));
  g.add(new T.Mesh(new T.LatheGeometry(pt([[0, -.24], [.5, -.24], [.95, -.08], [1.5, .02], [1.55, .08], [1.45, .14], [.75, .36], [0, .4]]), 36), L('#b9c2d8'))); const ab = new T.Mesh(new T.SphereGeometry(.62, 24, 14, 0, 6.29, 0, 1.6), new T.MeshLambertMaterial({ color: '#7df0c4', transparent: true, opacity: .62 })); ab.position.y = .32; g.add(ab); const et = new T.Mesh(new T.SphereGeometry(.24, 14, 12), L('#7ad04f')); et.position.y = .5; et.scale.y = 1.2; g.add(et); for (const s of [-1, 1]) { const o = new T.Mesh(new T.SphereGeometry(.075, 8, 8), B('#101522')); o.position.set(.12 + s * .09, .57, .12 - s * .09 + .06); g.add(o); }
  const bs = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, m = new T.Mesh(new T.SphereGeometry(.085, 8, 8), B(luzes[i % luzes.length])); m.position.set(Math.cos(a) * 1.3, -.01, Math.sin(a) * 1.3); g.add(m); bs.push(m); } g.userData.bs = bs; return g;
}
export function marte() {
  const b = new Construtor(91), r = b.r; b.y = .1; laje(b, 30, '#8f3f27', '#6d2e20', '#d6703f'); b.brilhos = []; const livreP = (x, z) => Math.abs(Math.hypot(x - PX, z - PZ) - PR) > .8;
  for (let i = 0; i < 34; i++) b.mancha(r.entre(-14, 14), r.entre(-14, 14), r.entre(.7, 2.4), .06, .045, r() < .5 ? '#c96538' : '#e07d49');
  const cratera = (x, z, q) => { b.mancha(x, z, q * 1.22, .062, .05, '#e88b57', .07); b.mancha(x, z, q, .064, .053, '#a54a2c', .07); b.mancha(x + q * .1, z + q * .1, q * .72, .066, .056, '#8f3d26', .07); for (let a = 0; a < 14; a++) if (r() < .75) b.m(r.um(['pmC', 'pmD']), x + Math.cos(a * .449) * q * 1.12, z + Math.sin(a * .449) * q * 1.12, { s: r.entre(.5, 1), r: r() * 360 }); };
  // montanhas no fundo
  for (let x = -14; x < 14.5; x += 2) { const h = r.entre(.5, 1.2); b.m(r() < .3 ? 'mina' : r() < .5 ? 'serraR' : 'serra', x, -14, { y: h - .1 - (1 - h) * .2, r: [0, 90, 180, 270][Math.floor(r() * 4)], s: 1 }); if (x > -14) { const g = r.entre(.5, 1.2); b.m(r() < .5 ? 'serraR' : 'serra', -14, x, { y: g - .15, r: [0, 90, 180, 270][Math.floor(r() * 4)] }); } }
  // pista dos jipes em volta do disco voador
  { const f = (q, y, h, c) => { const g = new T.RingGeometry(q[0], q[1], 80).rotateX(-Math.PI / 2).translate(PX, y, PZ); b.geo(g, c, PX, PZ); }; f([PR - .55, PR + .55], .112, 0, '#8b4a3a'); for (let i = 0; i < 44; i += 2) { const a = i / 44 * 6.283; b.caixaR(PX + Math.cos(a) * PR, .112, PZ + Math.sin(a) * PR, .06, .012, .5, '#f2d3a0', -a); } }
  // base: módulos ligados por túneis
  b.m('mod5', -10.4, -10.4, { s: 1.25 }); b.m('mod2', -6.6, -10.4, { s: 1.25 }); b.m('modG', -10.4, -6.6, { s: 1.2, r: 90 }); b.m('mod4', -2.8, -10.4, { s: 1.25 }); b.m('mod3', -10.4, -2.8, { s: 1.25 }); for (const x of [-8.5, -4.7]) b.m('tun1', x, -10.4, { s: .8 }); for (const z of [-8.5, -4.7]) b.m('tun1', -10.4, z, { s: .8, r: 90 }); b.m('tetoS', -6.6, -10.4, { y: 1.35, s: 1.2, sol: 1 }); b.m('tetoC', -2.8, -10.4, { y: 1.35, s: 1.2, sol: 1 }); b.m('tetoB', -10.4, -2.8, { y: 1.35, s: 1.2, sol: 1 }); b.m('antena', -10.4, -2.8, { y: 1.45, s: 1.1, sol: 1 });
  b.m('pouG', 2, -10, { s: 1.25 }); b.m('nav1', 2, -10, { y: .72, s: 1.15, sol: 1 }); b.m('pouP', 5.6, -10.6, { s: 1.2 }); b.m('nav2', 5.6, -10.6, { y: .7, s: 1.1, sol: 1 }); b.m('hangar', 10.6, -10.6, { s: 1.15 }); b.m('naveM', 10.6, -7.4, { s: .85, r: 30 }); b.m('motoE', 13, -7.6, { s: .7, r: 80 });
  // usina, mineração e cristais
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) b.m('solar', 10.2 + i * 1.12, -4.6 + j * .82, { s: 1.1 }); b.m('eolG', 13.4, -.2, { s: .95 }); b.m('eolG', 13.2, 2.6, { s: .85 }); b.m('eolP', 11.4, .4, { s: 1 }); b.m('geradorG', 11.8, 2.2, { s: 1.6 }); b.m('gerador', 10.6, 3.2, { s: 1.6 });
  cratera(-10.2, 3.6, 1.9); cratera(-6.2, 11.6, 2.2); cratera(11.2, 11.2, 2); cratera(-12.4, 9.6, 1.1); b.m('broca', -10.2, 3.6, { s: 1.2 }); b.m('estA', -7.4, 5.6, { s: .9 }); b.m('estB', -12.6, 6.4, { s: .9 }); b.m('camG', -7.6, 2.4, { s: 1.5, r: 60 }); b.m('camR', -8.2, 7.6, { s: 1.5, r: 100 });
  for (const [x, z, s] of [[11.2, 11.2, 1.1], [10, 12.2, .7], [12.4, 10.2, .65], [-6.2, 11.6, .95], [-5.2, 12.6, .6], [13.4, 6.6, .8], [-13, 12.6, .8], [6.4, 13.2, .7], [-2.6, 13, .6]]) { b.m('cristal', x, z, { s, r: r() * 360 }); b.brilhos.push([x, .17, z, 2.2 * s + .6, '#3a4fb8']); }
  // festa dos ETs embaixo do disco
  b.mancha(PX, PZ, 3.5, .063, .052, '#b85c35', .06); b.brilhos.push([PX, .18, PZ, 3.4, '#3fae5c'], [PX, .19, PZ, 1.7, '#58d67a']); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.cilindro(PX + Math.cos(a) * 3.9, .1, PZ + Math.sin(a) * 3.9, .06, .5, '#4a3a6a', 8); b.cilindro(PX + Math.cos(a) * 3.9, .6, PZ + Math.sin(a) * 3.9, .11, .16, i % 2 ? '#7dff9b' : '#c77dff', 8, .05); b.brilhos.push([PX + Math.cos(a) * 3.9, .17, PZ + Math.sin(a) * 3.9, .9, i % 2 ? '#2f8f4a' : '#6a35a8']); } for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + .3; b.m('et' + i % 5 + 'y', PX + Math.cos(a) * 2.7, PZ + Math.sin(a) * 2.7, { r: 270 - a * 57.3, sol: 1, s: 1.55 }); b.reserva(PX + Math.cos(a) * 2.7, PZ + Math.sin(a) * 2.7, .3); } b.m('mesaSol', PX - 1.6, PZ + 4.6, { s: 1.4 }); b.m('caixaSom', PX - 3.3, PZ - 3.3, { s: 2.2, r: 45 }); b.m('caixaSom', PX + 3.3, PZ - 3.3, { s: 2.2, r: -45 });
  // bagunça da colônia
  b.espalha(['dep1', 'dep2', 'dep3'], 7, -8.6, -8.6, 8.6, -5.4, { s: .95, r: 0, se: livreP }); b.espalha(['cgA', 'cgB', 'cgC', 'cgD', 'cgE', 'cgF', 'ctA', 'ctB', 'ctC', 'ctD', 'holof'], 78, -12, -12, 14.2, 14, { s: .95, se: livreP }); b.espalha(['canhaoL', 'antena', 'cristalP', 'meteoro', 'pouP', 'solar'], 16, -12.4, -8, 14, 13.8, { s: 1, se: livreP }); b.espalha(['pmA', 'pmB', 'pmC', 'pmD', 'pmD'], 90, -12.6, -12.6, 14.4, 14.4, { s: 1, se: livreP });
  b.espalha(lista('et', 5, 'iwwsy'), 62, -12.4, -12, 14, 14, { se: livreP, s: 1.5 }); b.espalha(GENTE('iw'), 8, -9, -8.6, 8, -4.6, { se: livreP, s: 1.25 });
  const G = disco(['#7dff9b', '#ffd34d', '#ff7ad1']), feixe = new T.Mesh(new T.CylinderGeometry(.5, 1.7, 3, 28, 1, true).translate(0, -1.65, 0), new T.MeshBasicMaterial({ color: '#7dffb0', transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false })); feixe.renderOrder = 4; G.add(feixe); const P = disco(['#ff5a5a', '#ffffff']);
  const pisca = (g, t) => g.userData.bs.forEach((m, i) => m.scale.setScalar((Math.floor(t * 6) + i) % 3 ? .75 : 1.5));
  b.vivos = [{ obj: G, fixo: true, p: [PX, 3.4, PZ], anda(m, t) { m.position.y = 3.35 + Math.sin(t * 1.2) * .14; m.rotation.y = 0; m.rotation.z = Math.sin(t * .9) * .05; pisca(m, t); } },
    { nome: 'carrocaS', s: .8, p: [PX, 1.4, PZ], anda(m, t) { m.position.y = 1.25 + Math.sin(t * 1.2 - .5) * .22; m.rotation.y = t * .6; m.rotation.z = Math.sin(t) * .25; } }, // a carroça de alguém sendo abduzida
    { obj: P, p: [0, 5, 0], anda(m, t) { const a = t * .21; m.scale.setScalar(.6); m.position.set(Math.cos(a) * 15, 5.4 + Math.sin(t) * .5, -9 - Math.sin(a) * 7); m.rotation.z = Math.sin(a) * .2; pisca(m, t); } },
    ...[['jipe', 2.4, 0], ['camP', 1.4, 2.1], ['camG', 1.35, 4.2]].map(([nome, s, f]) => ({ nome, s, p: [0, .12, 0], anda(m, t) { const a = f + t * .2; m.position.x = PX + Math.cos(a) * PR; m.position.z = PZ - Math.sin(a) * PR; m.rotation.y = a + Math.PI; } }))];
  const bola = (u, v, q, c, d = 32) => { const m = new T.Mesh(new T.SphereGeometry(q, 40, 28), new T.MeshLambertMaterial({ color: c })); m.position.set(...noCeu(u, v, d)); return m; }; const sat = bola(14, 15, 2.5, '#e0a95a'), an = new T.Mesh(new T.RingGeometry(3.2, 4.7, 60), new T.MeshBasicMaterial({ color: '#c9935a', side: T.DoubleSide, transparent: true, opacity: .8, toneMapped: false })); an.position.copy(sat.position); an.rotation.set(1.9, .5, 0); const terra = bola(-16, 14.5, 1.6, '#ffffff'); { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), q = b.r; x.fillStyle = '#2a78cc'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 16; i++) { x.fillStyle = i % 4 ? '#4c9d54' : '#c2a869'; const cx = q() * 256, cy = 22 + q() * 84; for (let k = 0; k < 7; k++) { x.beginPath(); x.ellipse(cx + (q() - .5) * 34, cy + (q() - .5) * 24, 5 + q() * 11, 4 + q() * 8, q() * 3, 0, 7); x.fill(); } } x.fillStyle = '#f4f8fb'; x.fillRect(0, 0, 256, 9); x.fillRect(0, 118, 256, 10); x.globalAlpha = .6; for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(q() * 256, q() * 128, 8 + q() * 16, 1.6 + q() * 2, 0, 0, 7); x.fill(); } const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; terra.material.map = tx; } b.extras = [sat, an, terra, bola(-19, -11, 1, '#b9b4c9'), bola(20, -9, 1.7, '#7a4fb0')]; return b;
}
