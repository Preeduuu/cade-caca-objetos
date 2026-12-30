// Os três mapas. Cada um é montado por código com os modelos 3D: mexeu aqui, mudou o cenário.
// Eixos: x cresce para a direita-baixo da tela, z para a esquerda-baixo. Prédio alto fica atrás (x e z pequenos).
import * as T from './three.module.min.js';
import { Construtor } from './construtor.js';
import { transito, naRua } from './vida.js';
import { GENTE, VERDES, ARBS, FLORES, TELHAS, nuvem, balanca } from './pecas.js';
import { fazenda, castelo, assombrado, marte, naLinha, noFosso, aguaFosso, naPista } from './mapas2.js';

/* ================= 1. VILA ================= */
function vila() {
  const b = new Construtor(11), r = b.r, V = [-12, -2, 8]; // ruas em x e z
  b.y = .1;
  b.caixa(0, -.9, 0, 30, .9, 30, '#8a6a52'); b.caixa(0, -1.5, 0, 29.2, .6, 29.2, '#6b4f40');
  // ruas
  for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) {
    const x = (i - 7) * 2, z = (j - 7) * 2, vx = V.includes(x), vz = V.includes(z); if (!vx && !vz) continue;
    const perto = vx ? V.some(q => Math.abs(q - z) === 2) : V.some(q => Math.abs(q - x) === 2);
    b.m(vx && vz ? 'ruaX' : perto ? 'ruaF' : 'ruaR', x, z, { y: 0, r: vx && !vz ? 0 : 90, sol: 1 });
  }
  const calc = (x0, z0, x1, z1, a = '#c9cdd0', c = '#bfc4c8') => b.piso(x0, z0, x1, z1, 0, .1, 1, a, c);
  const grama = (x0, z0, x1, z1, cor = '#7cc04f') => { b.caixa((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, .1, z1 - z0, '#d8d3c6'); b.caixa((x0 + x1) / 2, .02, (z0 + z1) / 2, x1 - x0 - .3, .1, z1 - z0 - .3, cor); };
  // fundo de prédios
  const fila = 'predH predF predG predE predB predH predD predG predE predC predF predB'.split(' '); let k = 0;
  for (let i = 1; i < 15; i++) { const x = (i - 7) * 2; if (!V.includes(x)) b.m(fila[k++ % 12], x, -14, { y: 0 }); }
  for (let j = 0; j < 15; j++) { const z = (j - 7) * 2; if (!V.includes(z)) b.m(fila[(k += 5) % 12], -14, z, { y: 0, r: 90 }); }

  // Quadra A: comércio e feira
  calc(-11, -11, -3, -3);
  b.m('predA', -10, -10, { y: 0 }); b.m('predD', -8, -10, { y: 0 }); b.m('predB', -6, -10, { y: 0 }); b.m('predC', -4, -10, { y: 0 });
  [['tendaV', -9.8, -7.4], ['tendaT', -7.6, -7.3], ['tendaV', -5.6, -7.5], ['tendaT', -3.7, -7.2]].forEach(([t, x, z], i) => { b.m(t, x, z, { s: 1.1, r: t === 'tendaT' ? 90 : 0, cor: i % 2 && TELHAS[i] }); b.espalha(['feiraA', 'feiraB', 'feiraC', 'cxMaca', 'cxLaranja'], 3, x - .6, z + .55, x + .6, z + .95, { r: 0 }); });
  b.m('mercado', -9.6, -4.6, { r: 20, cor: '#e2653b' }); b.m('mercado', -5, -4.4, { r: -10, cor: '#e8a33a' }); b.m('carroca', -7.3, -4.6, { r: 60, s: .9 });
  b.espalha(['cestaL', 'farinha', 'barrilPx', 'pilhaC', 'cxAberta', 'tecidos', 'cxMaca', 'cxLaranja', 'barrilP', 'saco', 'cxPilha'], 34, -10.8, -6.3, -3.2, -3.2);
  b.espalha(GENTE(), 26, -10.8, -8.8, -3.2, -3.2);

  // Quadra B: praça da fonte
  grama(-1, -11, 7, -3);
  b.caixa(3, .03, -7, 1.5, .1, 7.7, '#e9cf9c'); b.caixa(3, .031, -7, 7.7, .1, 1.5, '#e9cf9c'); b.cilindro(3, .035, -7, 1.9, .1, '#efdab0', 32);
  b.cilindro(3, .1, -7, 1.05, .28, '#b9bec4', 28); b.cilindro(3, .3, -7, .9, .1, '#58c4e8', 28); b.cilindro(3, .3, -7, .3, .5, '#cdd2d6', 14); b.cilindro(3, .72, -7, .5, .1, '#cdd2d6', 20); b.cilindro(3, .77, -7, .42, .07, '#8fdcf2', 20); b.cilindro(3, .8, -7, .1, .32, '#e8ecee', 10, .04); b.reserva(3, -7, 1.05);
  for (const [x, z, g] of [[1.4, -5.9, 135], [4.6, -5.9, 225], [1.4, -8.1, 45], [4.6, -8.1, -45]]) { b.m('banco', x, z, { r: g, s: 1.7 }); b.m('posteD', x * 1.12 - .36, z * 1.05 + .35, { s: 1.4 }); }
  b.m('igreja', .4, -9.6, { s: 1.35, cor: '#d9483b', r: 20 }); b.m('arquib', 5.7, -10, { s: 1.35 }); 
  b.espalha(VERDES, 13, -.7, -10.6, 6.7, -3.4, { s: 1.05 }); b.espalha(ARBS, 12, -.7, -10.6, 6.7, -3.4); b.espalha(FLORES, 34, -.7, -10.6, 6.7, -3.4, { s: 1.1 }); b.espalha(['cao1', 'cao2'], 4, -.5, -10, 6.5, -4); b.espalha(GENTE(), 20, 0, -10, 6.5, -3.5); b.espalha(['capim', 'capimP'], 22, -.7, -10.6, 6.7, -3.4);

  // Quadra C: casinhas
  grama(9, -11, 15, -3, '#86c854');
  [['casaE', 10.6, -9.8], ['casaS', 13.6, -9.8], ['casaR', 10.4, -6.1], ['casaU', 13.6, -6.1]].forEach(([c, x, z], i) => { b.m(c, x, z, { cor: TELHAS[i] }); b.caixa(x, .03, z + 1.35, .5, .1, 1.1, '#d9c9a8'); });
  for (const z of [-7.9, -4.1]) for (let x = 9.5; x < 14.8; x += .78) if (Math.abs(x - 10.6) > .5 && Math.abs(x - 13.6) > .5) b.m('cercaT', x, z, { s: 1.6 });
  b.espalha(['hidrante', 'canteiro', 'arvT', 'arvG', 'moita', 'cercaViva', 'bancoJ', 'balanco', 'lixeira'], 26, 9.3, -10.8, 14.7, -3.2, { s: 1.5 }); b.espalha(FLORES, 26, 9.3, -8, 14.7, -3.2); b.espalha(GENTE(), 7, 9.3, -8, 14.7, -3.2);

  // Quadra D: obra
  b.caixa(-7, 0, 3, 8, .1, 8, '#d8b27e'); b.mancha(-7.5, 3.4, 2.6, .05, .07, '#c79a63');
  const est = (x, z, n) => { for (let f = 0; f < n; f++) { for (const [i, j] of [[-1, -.8], [1, -.8], [-1, .8], [1, .8]]) b.caixa(x + i, .1 + f * .95, z + j, .1, .95, .1, '#e8a33a'); b.caixa(x, .98 + f * .95, z, 2.2, .1, 1.8, f % 2 ? '#c9cdd0' : '#b9bec4'); } b.reserva(x, z, 1.1, .9); };
  est(-9.6, .5, 3); est(-6.6, .3, 2); b.m('escada', -8.3, .9, { s: 1.3 }); b.m('escada', -5.6, 1.5, { s: 1.2 });
  // guindaste
  b.caixa(-3.9, .1, .1, .7, .2, .7, '#8d949a', 1); b.caixa(-3.9, .1, .1, .2, 4, .2, '#f2b632'); b.caixa(-5, 4, .1, 4.4, .16, .16, '#f2b632'); b.caixa(-3.9, 3.7, .1, .42, .4, .4, '#e2653b'); b.caixa(-6.6, 2.4, .1, .03, 1.6, .03, '#444'); b.caixa(-3.2, 3.72, .1, .5, .32, .4, '#8d949a');
  b.m('trator', -8.8, 4.4, { r: 40, s: 1.2 }); b.m('trator', -4.4, 4.9, { r: 200, s: 1.2 }); b.m('cacamba', -10.4, 5.7, { r: 90, s: 1.4 }); b.m('caixaDagua', -10.3, 2.6, { s: 1.5 }); b.m('toras', -6.8, 6.3, { s: 1.3 });
  b.espalha(['coneT'], 14, -10.8, 1.6, -3.2, 6.8, { s: 1.1 }); b.espalha(['tabuas', 'palete', 'paleteG', 'tamborV', 'tamborA', 'madeira', 'cxB', 'cxA', 'pilhaM', 'carrinho', 'toras', 'caixaA', 'caixaB', 'barris', 'pedE', 'pedA'], 40, -10.7, 1.4, -3.2, 6.8, { s: 1.25 }); b.espalha(GENTE('iw'), 12, -10.6, 1.8, -3.4, 6.7);

  // Quadra E: parquinho e piquenique
  grama(-1, -1, 7, 7, '#8acb58');
  b.mancha(1.6, 1.7, 2, .05, .09, '#f0d79b'); b.m('escorrega', .6, .3, { s: 1.9, r: 0 }); b.m('balancoP', 2.7, .3, { s: 1.9 }); b.m('areia', 1.6, 2.6, { s: 1.7 });
  b.mancha(5.2, 1.4, 1.35, .05, .085, '#e9cf9c'); b.cilindro(5.2, .1, 1.4, .95, .13, '#e2653b', 24); b.cilindro(5.2, .2, 1.4, .06, 1.1, '#efe6d2', 10); b.cilindro(5.2, 1.25, 1.4, 1.15, .4, '#ffc82e', 12, .05); b.reserva(5.2, 1.4, 1);
  for (let a = 0; a < 6; a++) { const x = 5.2 + Math.cos(a * 1.047) * .72, z = 1.4 + Math.sin(a * 1.047) * .72; b.caixa(x, .22, z, .025, 1.05, .025, '#fff'); b.m('g' + a + 's', x, z, { y: .38, r: -a * 60, s: .72, sol: 1 }); }
  [[.4, 5.2], [2.4, 5.6], [4.5, 4.6], [6, 5.8]].forEach(([x, z], i) => { b.m('mesaPic', x, z, { s: 1.9 }); }); b.espalha(['tapXadrez', 'tapLisA'], 3, -.5, 4, 6.5, 6.6, { s: 1.4, y: .125, var: 0 });
  b.espalha(VERDES, 9, -.7, -.7, 6.7, 6.7); b.espalha([...FLORES, 'capim'], 40, -.7, -.7, 6.7, 6.7); b.espalha(GENTE(), 24, -.6, -.6, 6.6, 6.6); b.espalha(['cao1', 'cao2', 'cestaL', 'lixeira', 'arbA'], 12, -.6, -.6, 6.6, 6.6);

  // Quadra F: bombeiros, posto e estacionamento
  calc(9, -1, 15, 7, '#9aa1a8', '#949ba2');
  b.caixa(10.8, .1, .1, 2.6, 1.15, 1.7, '#d9483b', 1); b.caixa(10.8, 1.25, .1, 2.8, .14, 1.9, '#f3efe6'); for (const x of [10.1, 11.5]) { b.caixa(x, .1, .96, .95, .85, .04, '#f3efe6'); for (let q = 0; q < 4; q++) b.caixa(x, .2 + q * .2, .99, .85, .03, .03, '#b9bec4'); }
  b.m('bombeiro', 10.1, 2, { r: 0 }); b.m('ambulancia', 11.6, 1.9, { r: 8 });
  b.caixa(13.9, .1, .1, 1.6, .85, 1.5, '#f3efe6', 1); b.caixa(13.9, .95, .1, 1.75, .12, 1.65, '#19b5a5'); b.caixa(13.9, 1.25, 1.9, 2, .13, 1.5, '#ffc82e'); for (const x of [13.1, 14.7]) b.caixa(x, .1, 1.9, .09, 1.2, .09, '#fff'); for (const x of [13.5, 14.3]) { b.caixa(x, .1, 1.9, .2, .5, .16, '#e2653b', 1); b.caixa(x, .42, 1.99, .13, .12, .02, '#dff3ff'); }
  for (let i = 0; i < 7; i++) { b.caixa(9.35 + i * .87, .101, 4.9, .05, .012, 1.4, '#fff'); if (i < 6) { b.m(['carroA', 'carroB', 'taxi', 'carroC', 'pickup', 'vanA'][i], 9.78 + i * .87, 4.85, { r: i % 2 * 180 }); } }
  b.espalha(['lixeiro', 'entrega'], 2, 9.6, 6, 14.4, 6.4, { r: 90 }); b.espalha(['coneT', 'hidrante', 'cxA', 'tamborV', 'caixaA', 'lixeira', 'vasoCidade', 'canteiro', 'cacamba'], 24, 9.2, 1.2, 14.8, 6.8, { s: 1.15 }); b.espalha(GENTE(), 12, 9.2, 1.2, 14.8, 6.8);

  // Quadra G: rua residencial
  grama(-11, 9, -3, 15);
  [['casaG', -9.8, 10.1], ['casaJ', -7.1, 10.1], ['casaA', -4.3, 10.1]].forEach(([c, x, z], i) => { b.m(c, x, z, { cor: TELHAS[5 - i] }); b.caixa(x, .03, z + 1.6, .5, .1, 1.6, '#d9c9a8'); });
  b.cilindro(-9.3, .1, 13.2, 1, .16, '#e9e4d6', 28); b.cilindro(-9.3, .12, 13.2, .86, .15, '#4fc3e6', 28); b.reserva(-9.3, 13.2, 1);
  for (let x = -10.7; x < -3; x += .8) b.m('cercaT', x, 14.7, { s: 1.64 });
  b.espalha(['mesaSol', 'balanco', 'bancoJ', 'cercaViva', 'moita', 'canteiro', 'arvT', 'lixeira', 'cadCoz'], 26, -10.8, 11.6, -3.2, 14.4, { s: 1.5 }); b.espalha([...FLORES, 'capimP'], 34, -10.8, 11.3, -3.2, 14.5); b.espalha(GENTE(), 9, -10.8, 11.6, -3.2, 14.4); b.espalha(['cao1', 'cao2'], 3, -10.6, 11.6, -3.4, 14.4);

  // Quadra H: sítio
  grama(-1, 9, 7, 15, '#93c95a');
  b.m('moinho', .3, 10.1, { s: 1.25, r: 35, cor: '#d9483b' }); b.m('lar2', 2.6, 10, { s: 1.35, cor: '#e2653b' });
  for (let i = 0; i < 6; i++) { b.caixa(4.4 + i * .42, .12, 10.6, .3, .06, 2.4, '#8d5a3a'); for (let j = 0; j < 6; j++) b.m(i % 3 === 0 ? 'pesMilho' : i % 3 === 1 ? 'aboboraH' : 'planta', 4.4 + i * .42, 9.6 + j * .4, { y: .16, s: i % 3 === 0 ? .62 : .5, r: r() * 360 }); }
  b.mancha(1.4, 13.3, 1.15, .06, .075, '#d7c08c'); b.mancha(1.4, 13.3, 1, .07, .08, '#4fbfe0'); b.reserva(1.4, 13.3, .95); for (let i = 0; i < 5; i++) b.m('lirio', .8 + r() * 1.2, 12.8 + r(), { y: .16, r: r() * 360, s: 1.4 });
  for (let x = -.4; x < 7; x += 1) b.m('cerca', x, 15.1, { s: 1 }); b.m('poco', 3.6, 12.9, { s: .8, cor: '#d9483b' });
  b.espalha(['feno', 'carrinho', 'cocho', 'barrilP', 'cxMaca', 'saco', 'toco', 'tora', 'aboboraH', 'cestaL', 'placa', 'taboa'], 30, -.7, 11.4, 6.7, 14.5, { s: 1.3 }); b.espalha(['cervo', 'alce', 'cao1'], 6, -.6, 11.5, 6.6, 14.4); b.espalha(['arvG', 'arvT', ...VERDES], 7, -.6, 9.4, 6.7, 14.4, { s: 1.3 }); b.espalha([...FLORES, 'capim', 'capimP'], 38, -.7, 9.3, 6.7, 14.6); b.espalha(GENTE(), 6, -.6, 11.5, 6.6, 14.4);

  // Quadra I: acampamento
  grama(9, 9, 15, 15, '#7dbb52');
  [[10.2, 10, 20], [12.4, 9.8, -10], [14.1, 11, -50], [9.9, 12.2, 80]].forEach(([x, z, g]) => b.m('barraca', x, z, { r: g, s: 1.35 })); b.cilindro(12, .1, 12.2, .42, .07, '#8d949a', 12); b.m('fogueira', 12, 12.2, { y: .16, s: 1.4 }); b.cilindro(12, .22, 12.2, .15, .42, '#ff9a2e', 7, .01); b.cilindro(12, .22, 12.2, .08, .28, '#ffe07a', 7, .01);
  for (const [x, z, g] of [[11.1, 12.4, 90], [12.9, 12.6, 80], [12, 13.2, 0]]) b.m('tora', x, z, { r: g, s: 1.2 });
  b.espalha([...VERDES, 'arvG'], 14, 9.3, 9.3, 14.7, 14.7, { s: 1.15 }); b.espalha(['pedE', 'pedB', 'toco', 'arbA', 'arbB', 'capim', ...FLORES], 46, 9.3, 9.3, 14.7, 14.7, { s: 1.2 }); b.espalha(GENTE('iwsy'), 9, 10, 11, 14.2, 14.4); b.espalha(['cestaL', 'malaV', 'cxAberta', 'canoa'], 7, 9.4, 11, 14.5, 14.5, { s: 1.2 });

  // Trânsito e calçadas
  b.carros = transito(r);
  for (const x of V) for (const z of V) { b.m('semaforo', x + 1.15, z + 1.15, { s: 1.25, r: 180 }); b.m('posteS', x - 1.15, z + 1.15, { s: 1.35 }); b.m('hidrante', x + 1.2, z - 1.2, { s: 1 }); }
  b.vivos = [nuvem(-19, 3, -9, .8, 1), nuvem(-10, 4, -19, .9, 2), nuvem(19, 2, -12, .7, 3), nuvem(-13, 1.5, 20, .7, 4)];
  return b;
}

/* ================= 2. PRAIA ================= */
const beira = x => 3.4 + 1.7 * Math.sin(x * .23 + .6) + .8 * Math.sin(x * .61 + 2);
const terra = (x, z) => Math.max(beira(x) - z, 2.15 + .3 * Math.sin(Math.atan2(z - 10.6, x - 9.6) * 3) - Math.hypot(x - 9.6, z - 10.6), 1.2 - Math.hypot(x + 11.5, z - 12)); // distância até a água
const chaoPraia = (x, z) => { const d = terra(x, z), a = d > 0 ? Math.min(1, d / .9) : 0; return d > 0 ? -.03 + a * a * (3 - 2 * a) * .16 : Math.max(-.8, -.03 + d * .28); };
function praia() {
  const b = new Construtor(23), r = b.r, S = 15, N = 130, seco = (x, z) => terra(x, z) > .8, y = chaoPraia, p = [], c = [], ix = [], mata = (x, z) => -4.6 + 1.1 * Math.sin(x * .4) + .6 * Math.sin(x * .9 + 1) - z;
  b.y = .13;
  // relevo: areia, grama lá atrás e trilhas
  const A = new T.Color('#f6dca4'), A2 = new T.Color('#e9c888'), MO = new T.Color('#d8b277'), G1 = new T.Color('#8ccb55'), G2 = new T.Color('#79ba4b'), q = new T.Color(); const xs = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = -S + i / N * 30, z = -S + j / N * 30, d = terra(x, z), g = mata(x, z), n = Math.sin(x * 1.7 + Math.sin(z * 1.3)) * Math.sin(z * 1.9 + x * .4); p.push(x, y(x, z), z); q.copy(A).lerp(A2, .5 + n * .5 > .75 ? .55 : 0); if (d < .55) q.lerp(MO, Math.min(1, (.55 - d) * 1.6)); if (g > 0) q.copy(n > .35 ? G2 : G1); c.push(q.r, q.g, q.b); if (i < N && j < N) { const k = j * (N + 1) + i; ix.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } }
  { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const nn = g.attributes.normal; for (let k = 0; k < ix.length; k += 6) { const v = ix[k], bl = b.bloco(p[v * 3], p[v * 3 + 2]), m = [ix[k], ix[k + 1], ix[k + 2], ix[k + 5]], o = bl.p.length / 3; for (const w of m) { bl.p.push(p[w * 3], p[w * 3 + 1], p[w * 3 + 2]); bl.n.push(nn.getX(w), nn.getY(w), nn.getZ(w)); bl.c.push(c[w * 3], c[w * 3 + 1], c[w * 3 + 2]); } bl.i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
  b.caixa(0, -1.7, 0, 30, .9, 30, '#d3a868'); b.caixa(0, -2.2, 0, 29.2, .5, 29.2, '#a97e4c');
  // água com distância até a praia em cada ponto
  { const M = 110, P = [], D = [], I = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) { const x = -S + i / M * 30, z = -S + j / M * 30; P.push(x, 0, z); D.push(-terra(x, z)); if (i < M && j < M && (terra(x, z) < .8)) { const k = j * (M + 1) + i; I.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('praia', new T.Float32BufferAttribute(D, 1)); g.setIndex(I); b.aguas = [{ geo: g }];
    const w = new T.PlaneGeometry(30, .8, 60, 1).translate(0, -.4, 15), e = new T.PlaneGeometry(30, .8, 60, 1).rotateY(Math.PI / 2).translate(15, -.4, 0);
    for (const h of [w, e]) { const pp = h.attributes.position, d = []; for (let i = 0; i < pp.count; i++) d.push(terra(pp.getX(i), pp.getZ(i)) > 0 ? .5 : 3); h.setAttribute('praia', new T.Float32BufferAttribute(d, 1)); { const I = h.index.array, n = []; for (let i = 0; i < I.length; i += 3) if ([0, 1, 2].every(k => terra(pp.getX(I[i + k]), pp.getZ(I[i + k])) < .15)) n.push(I[i], I[i + 1], I[i + 2]); h.setIndex(n); } b.aguas.push({ geo: h }); } }

  // Vilarejo na grama
  b.m('torre', -13, -12.6, { s: 1.5, cor: '#d9483b' }); b.m('igreja', -9.6, -12.8, { s: 1.6, cor: '#2f8f9d' }); b.m('lar2', -6.6, -13, { s: 1.6, cor: '#e8a33a' }); b.m('taverna', -3.4, -12.7, { s: 1.6, cor: '#d9483b' }); b.m('lar1', -.5, -13, { s: 1.6, cor: '#2f8f9d' }); b.m('prefeitura', 2.7, -12.8, { s: 1.5, cor: '#e2653b' }); b.m('lar2', 6, -13, { s: 1.6, cor: '#7a5bb0' }); b.m('moinho', 9.2, -12.8, { s: 1.6, cor: '#e8a33a' }); b.m('mont2', 12.9, -12.8, { s: 1.7 });
  b.m('lar1', -13, -8.8, { s: 1.6, r: 90, cor: '#e2653b' }); b.m('ferreiro', -12.9, -5.8, { s: 1.4, r: 90, cor: '#e8a33a' }); b.m('mercado', -8.8, -8.8, { s: 1.4, cor: '#d9483b', r: 15 }); b.m('mercado', -4.6, -8.9, { s: 1.4, cor: '#2f8f9d', r: -8 }); b.m('poco', -1.6, -9.2, { s: 1.1, cor: '#e8a33a' }); b.m('lar1', 2.2, -8.8, { s: 1.5, cor: '#7a5bb0' }); b.m('vigia', 6, -8.6, { s: 1.4, cor: '#d9483b' }); b.m('mercado', 9.6, -8.8, { s: 1.4, cor: '#e8a33a', r: 10 }); b.m('mont1', 13.2, -8.8, { s: 1.3 });
  b.espalha(['palm1', 'palm2', 'palm4', ...VERDES], 34, -14.5, -14.3, 14.5, -5.6, { s: 1.25 }); b.espalha(['cestaL', 'pilhaC', 'cxMaca', 'cxLaranja', 'barrilP', 'barrilPx', 'cxPilha', 'saco', 'carrocaS', 'feno', 'carrinho', 'tecidos', 'escada', 'cxAberta', 'cocho'], 46, -14.4, -11.2, 14.4, -5.6, { s: 1.25 }); b.espalha(GENTE(), 34, -14.3, -11, 14.3, -5.4); b.espalha([...FLORES, 'capim', 'capimP', 'planta', 'arbA', 'pedE'], 100, -14.6, -14.6, 14.6, -5.3, { s: 1.15, se: (x, z) => mata(x, z) > .2 });

  // Areia: guarda-sóis, cadeiras, quiosques
  const guarda = (x, z, c1, c2) => { const h = y(x, z); b.cilindro(x, h, z, .025, 1, '#f3efe6', 8); for (let i = 0; i < 10; i++) { const g = new T.CylinderGeometry(.03, .72, .26, 2, 1, false, i * Math.PI / 5, Math.PI / 5).toNonIndexed(); g.computeVertexNormals(); g.translate(x, h + .98, z); b.geo(g, i % 2 ? c1 : c2, x, z); } b.cilindro(x, h + 1.1, z, .03, .08, '#f3efe6', 6); b.reserva(x, z, .12); };
  const cadeira = (x, z, g, cor) => { const h = y(x, z), a = g * Math.PI / 180, put = (dx, dy, dz, w, hh, d, co, rx = 0) => { const q = new T.BoxGeometry(w, hh, d).rotateX(rx).translate(dx, dy, dz).rotateY(a).translate(x, h, z); b.geo(q, co, x, z); }; put(0, .14, .1, .3, .035, .62, cor); put(0, .27, -.3, .3, .035, .36, cor, .95); for (const i of [-.13, .13]) for (const j of [-.1, .36]) put(i, .07, j, .03, .14, .03, '#f3efe6'); b.reserva(x, z, .24, .36); };
  const cores = ['#ff5a3c', '#19b5a5', '#ffc82e', '#3f7fc4', '#e0569a', '#7a5bb0']; let n = 0;
  for (let x = -13; x < 14; x += 2.45) for (const dz of [1.7, 4.3]) { const X = x + r.entre(-.4, .4), Z = beira(X) - dz + r.entre(-.25, .25); if (Z < -4.4 || X > 13.8) continue; const co = cores[n++ % 6]; guarda(X, Z, co, '#fff8ea'); cadeira(X - .5, Z + .3, 200 + r() * 20, co); if (r() < .8) cadeira(X + .5, Z + .25, 160 + r() * 20, co); }
  const quiosque = (x, z, co) => { b.caixa(x, .12, z, 1.7, .55, 1, '#c98a55', 1); b.caixa(x, .67, z, 1.85, .06, 1.15, '#efe0bd'); for (const i of [-.8, .8]) for (const j of [-.42, .42]) b.caixa(x + i, .1, z + j, .07, 1.35, .07, '#8d5a3a'); const g = new T.ConeGeometry(1.45, .7, 4, 1).rotateY(Math.PI / 4).scale(1, 1, .68).toNonIndexed(); g.computeVertexNormals(); g.translate(x, 1.72, z); b.geo(g, co, x, z); for (const i of [-.5, 0, .5]) b.m('banqueta', x + i, z + .8, { s: 1.5 }); };
  quiosque(-10.4, -3, '#d9a441'); quiosque(-1.6, -3.4, '#e2653b'); quiosque(7.6, -2.6, '#2f8f9d'); b.m('maqSorv', -1.9, -3.4, { y: .73, s: 1.1 }); b.m('tendaV', 3.4, -3.2, { s: 1.2, cor: '#19b5a5' }); b.m('tendaV', 11.9, -3.3, { s: 1.2 });
  // rede de vôlei
  for (const x of [-7.4, -4.6]) b.cilindro(x, .1, -2.4, .035, 1, '#f3efe6', 8); b.caixa(-6, .7, -2.4, 2.8, .035, .02, '#fff'); b.caixa(-6, 1.03, -2.4, 2.8, .035, .02, '#fff'); for (let i = 0; i < 15; i++) b.caixa(-7.4 + i * .2, .7, -2.4, .012, .35, .012, '#fff'); b.reserva(-6, -2.4, 1.4, .15);
  // castelos de areia
  for (const [x, z] of [[-8.6, -.3], [2.8, -.6], [10.4, 0]]) { const h = y(x, z), k = '#e2b566'; for (const [i, j] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) { b.cilindro(x + i, h, z + j, .12, .32, k, 10, .1); b.cilindro(x + i, h + .32, z + j, .13, .13, k, 10, .01); } b.caixa(x, h, z, .5, .24, .5, k); b.cilindro(x, h + .2, z, .14, .3, k, 10, .11); b.m('bandeirola', x, z, { y: h + .46, s: .7, cor: '#d9483b' }); b.reserva(x, z, .45); }
  b.espalha(['tapLisA', 'tapLisB', 'tapXadrez', 'tapOval'], 14, -14, -4.4, 14, 4, { s: 1.45, var: 0, y: (x, z) => y(x, z) + .005, se: (x, z) => terra(x, z) > 1.1 });
  b.espalha(['palm1', 'palm2', 'palm3', 'palm4'], 20, -14.3, -5, 14.3, 3, { s: 1.35, y, se: seco }); b.espalha(GENTE('iwsy'), 62, -14.4, -5, 14.4, 5, { y, se: seco }); b.espalha(['rocS', 'pedA', 'pedE', 'tora', 'cestaL', 'malaV', 'canoa', 'toalhas', 'cxA', 'barrilP', 'balasC', 'planta', 'cao1', 'cao2', 'capimP'], 60, -14.4, -4.8, 14.4, 5, { s: 1.15, y, se: seco });
  b.m('bote', 5.2, 1.4, { r: 70, s: 1.6, y: y(5.2, 1.4) }); b.m('suporteBote', -13.3, .2, { s: 1.6, r: 30, y: y(-13.3, .2) });

  // Píer de madeira
  const pier = (x, z0, z1, l = 1.3) => { for (let z = z0; z < z1; z += .27) b.caixa(x + r.entre(-.03, .03), .2, z, l, .07, .235, r() < .5 ? '#b67a4b' : '#a86d41'); for (let z = z0; z <= z1; z += 1.3) for (const i of [-l / 2, l / 2]) { b.cilindro(x + i, -.8, z, .075, 1.28, '#7d4f31', 8); b.cilindro(x + i, .46, z, .085, .04, '#f3efe6', 8); } };
  pier(-4, 3.4, 13.4, 1.6); for (let x = -7.6; x < -.6; x += .27) b.caixa(x, .195, 11.6, .235, .07, 1.7, r() < .5 ? '#b67a4b' : '#a86d41'); for (let x = -7.5; x <= -.6; x += 1.4) for (const j of [10.75, 12.45]) b.cilindro(x, -.8, j, .075, 1.2, '#7d4f31', 8); pier(3.6, 3.6, 8.6, 1.1);
  b.y = .27; b.caixa(-6.4, .27, 11.5, 1.5, .9, 1, '#e2653b', 1); { const g = new T.CylinderGeometry(.72, .72, 1.7, 3, 1).rotateZ(Math.PI / 2).rotateX(Math.PI / 2 * 0).scale(1, .55, .95).toNonIndexed(); g.computeVertexNormals(); g.translate(-6.4, 1.32, 11.5); b.geo(g, '#f3efe6', -6.4, 11.5); } b.caixa(-6.4, .27, 12.02, .32, .6, .03, '#6b3f2a'); b.caixa(-5.9, .62, 12.02, .28, .26, .03, '#bfe9f5');
  b.espalha(['barrilP', 'barrilPx', 'cxA', 'cxB', 'cxAberta', 'cxPilha', 'saco', 'barris', 'balasC', 'cestaL', 'malaV', 'palete'], 20, -7.4, 10.95, -.8, 12.3, { s: 1.1, aperta: .7 }); b.espalha(GENTE('iws'), 9, -7.3, 10.95, -.8, 12.3); b.espalha(['barrilP', 'cxA', 'barrilPx', 'cestaL', 'g3i', 'g7w', 'g9i'], 9, -4.6, 4.8, -3.4, 10.4); b.espalha(['cxB', 'cestaL', 'g1i', 'g5s', 'barrilP'], 6, 3.2, 4.6, 4, 8.3);

  // Ilha do tesouro
  b.y = .13; b.m('moai', 9, 9.7, { r: 45, s: 1.3 }); b.m('moai', 10.6, 9.5, { r: 30, s: 1 }); b.m('canhao', 10.7, 11.1, { r: 60 }); b.m('barraca', 8.6, 11.2, { r: 60, s: 1.1 }); b.espalha(['palm1', 'palm2', 'palm3', 'palm4'], 6, 8, 9, 11.4, 12.2, { s: 1.3, y, se: seco }); b.espalha(['barris', 'rocS', 'pedE', 'balasC', 'cxPilha', 'g2i', 'g6w', 'planta', 'tora', 'bandeirola'], 16, 8, 9, 11.4, 12.2, { y, se: seco }); b.m('palm4', -11.5, 12, { y: .1, s: 1.4 }); b.m('rocS', -11, 12.5, { y: .05 }); b.m('bote', -12, 12.4, { y: .06, s: 1.2, r: 40 });
  for (const [x, z, s] of [[13, 6.2, 1.1], [-13.4, 8, 1.3], [1, 12.8, .9], [6.4, 13.4, 1], [13.6, 13.6, 1.4]]) b.m(r.um(['rocA', 'rocD', 'rocT']), x, z, { y: -.12, s, r: r() * 360 });
  b.m('navio', 1.4, 9.6, { y: -.2, s: 1.35, r: 25, cor: '#d9483b' });
  b.vivos = [balanca('navioA', -9.4, -.2, 8.9, 60, 1.4, 1), balanca('bote', -1.9, 0, 6, 20, 1.7, 2), balanca('bote', 5.6, 0, 7.2, 100, 1.7, 3), balanca('canoa', 12.6, 0, 8.4, 40, 1.2, 4), balanca('bote', -7, 0, 6.4, -30, 1.7, 5), balanca('canoa', 4.6, 0, 11.6, 70, 1.2, 6), nuvem(-19, 3, -9, .8, 1), nuvem(-9, 4, -19, .9, 2), nuvem(19, 2, -12, .7, 3)];
  return b;
}

/* ================= 3. CASARÃO ================= */
function casarao() {
  const b = new Construtor(37), r = b.r, F = 1.95; // móveis maiores: aqui a gente está "dentro" da casa
  b.caixa(0, -.8, 0, 26, .8, 26, '#6fae4a'); b.caixa(0, -1.4, 0, 25.2, .6, 25.2, '#7a5540');
  // cômodos: [x0,z0,x1,z1, piso1, piso2, parede]
  const C = { coz: [-12, -12, -5, -5.4, '#f4efe4', '#59b6b0', '#f7d98b'], jan: [-5, -12, 2, -5.4, '#c98a5a', '#bd7e50', '#e88b6a'], bib: [2, -12, 9, -5.4, '#a8653f', '#9c5c38', '#4f8a8b'], sala: [-12, -5.4, -3.6, 2.4, '#d9a067', '#d0965c', '#8fc3c9'], qua: [-3.6, -5.4, 3, 2.4, '#e3b98a', '#dbb07f', '#f0a9a0'], ban: [3, -5.4, 9, 2.4, '#ffffff', '#8ed0e6', '#bfe3ea'], bri: [-12, 2.4, -5, 9, '#f2c879', '#ecbf6b', '#b8a4dc'], las: [-5, 2.4, 1.6, 9, '#dfe5e8', '#cdd6da', '#f7c9a8'], mus: [1.6, 2.4, 9, 9, '#7d5a8c', '#75528a', '#f2b84f'] };
  b.caixa(-1.5, 0, -1.5, 21.6, .1, 21.6, '#efe6d2'); b.y = .16;
  for (const [n, [x0, z0, x1, z1, a, c]] of Object.entries(C)) { const m = /coz|ban|las/.test(n); if (m) b.piso(x0 + .06, z0 + .06, x1 - .06, z1 - .06, .1, .06, .55, a, c); else for (let z = z0 + .06, i = 0; z < z1 - .1; z += .33, i++) { const cor = i % 2 ? a : c; b.caixa((x0 + x1) / 2, .1, Math.min(z + .165, z1 - .22), x1 - x0 - .12, .06, .325, cor); } }
  // paredes só atrás de cada cômodo (a frente fica aberta, estilo casinha de boneca), com vão de porta
  const HP = 1.5, topo = '#fff8ea';
  const parX = (z, x0, x1, cor, porta) => { const seg = porta ? [[x0, porta - .5], [porta + .5, x1]] : [[x0, x1]]; for (const [a, c] of seg) { b.caixa((a + c) / 2, .1, z, c - a, HP, .14, cor); b.caixa((a + c) / 2, .1, z + .08, c - a, .16, .04, topo); b.caixa((a + c) / 2, HP + .1, z, c - a, .05, .2, topo); } b.reserva((x0 + x1) / 2, z, 0, 0); };
  const parZ = (x, z0, z1, cor, porta) => { const seg = porta ? [[z0, porta - .5], [porta + .5, z1]] : [[z0, z1]]; for (const [a, c] of seg) { b.caixa(x, .1, (a + c) / 2, .14, HP, c - a, cor); b.caixa(x + .08, .1, (a + c) / 2, .04, .16, c - a, topo); b.caixa(x, HP + .1, (a + c) / 2, .2, .05, c - a, topo); } };
  const portasX = { sala: -6, qua: 1.9, ban: 4.2, bri: -8, las: -2, mus: 5.6 }, portasZ = { jan: -6.6, bib: -6.6, qua: 1, ban: 1.2, las: 7.6, mus: 7.6 };
  for (const [n, [x0, z0, x1, z1, , , cor]] of Object.entries(C)) { parX(z0, x0, x1, cor, portasX[n]); parZ(x0, z0, z1, cor, portasZ[n]); }
  const janela = (x, z, lado) => { const q = lado === 'x'; b.caixa(x + (q ? 0 : .06), .7, z + (q ? .06 : 0), q ? 1 : .06, .62, q ? .06 : 1, '#fffdf5'); b.caixa(x + (q ? 0 : .08), .75, z + (q ? .08 : 0), q ? .42 : .06, .52, q ? .06 : .42, '#a9e0f2'); };
  for (const x of [-9.4, -1.6, 4.4, 7]) janela(x, -12, 'x'); for (const z of [-9.8, -3.8, 5.4]) janela(-12, z, 'z');
  const quadro = (x, z, lado, c) => { const q = lado === 'x'; b.caixa(x + (q ? 0 : .09), .85, z + (q ? .09 : 0), q ? .6 : .05, .46, q ? .05 : .6, '#8d5a3a'); b.caixa(x + (q ? 0 : .11), .91, z + (q ? .11 : 0), q ? .48 : .05, .34, q ? .05 : .48, c); };
  quadro(-9, -5.4, 'x', '#e88b6a'); quadro(-4.6, -5.4, 'x', '#59b6b0'); quadro(-.6, -5.4, 'x', '#ffc82e'); quadro(7.4, -5.4, 'x', '#3f7fc4'); quadro(-10.6, 2.4, 'x', '#ff5a3c'); quadro(3.4, 2.4, 'x', '#19b5a5'); quadro(-12, -1, 'z', '#7a5bb0'); quadro(-12, 7.6, 'z', '#ffc82e');
  const m = (n, x, z, g = 0, o = {}) => b.m(n, x, z, { r: g, s: F, ...o });

  // Cozinha
  { let x = -11.5; for (const n of ['geladeira', 'balcao', 'balcao', 'pia', 'balcao', 'fogao', 'balcao', 'balcao']) { const w = { geladeira: .84, balcao: .38, pia: .76, fogao: .8 }[n]; m(n, x + w / 2 + .05, -11.9); if (n === 'balcao' && r() < .7) b.m(r.um(['escorredor', 'jiboia', 'livros']), x + .24, -11.75, { y: .16 + b.alt('balcao', F), s: n ? 1.3 : 1, sol: 1 }); x += w + .02; } }
  for (const x of [-9.6, -8.8]) m('armP', x, -11.92, 0, { y: 1.05, sol: 1 }); m('mesaCoz', -8.6, -8.9, 0, { s: 2.6 }); for (const [x, z, g] of [[-9.5, -8.5, 90], [-7.7, -8.5, -90], [-8.6, -9.5, 0], [-8.6, -7.5, 180]]) m('cadCoz', x, z, g); m('fornoPz', -11.85, -8.2, 90); m('maqSorv', -11.6, -6.6, 90, { s: 1.6 });
  b.espalha(['cestaL', 'cxMaca', 'farinha', 'lixinho', 'cxLaranja', 'banqueta', 'cadCoz', 'barrilP', 'tapRed', 'g3y', 'g8w'], 30, -11.5, -10.4, -5.5, -5.9, { s: 1.6 });
  // Sala de jantar
  m('tapXadrez', -1.5, -9.3, 0, { s: 3.2, sol: 1, y: .165 }); m('mesaT', -1.5, -8.9, 90, { s: 3.4 }); for (let i = 0; i < 4; i++) { m('cadeira', -2.4 + i * .62, -9.9, 0); m('cadeira', -2.4 + i * .62, -7.9, 180); } m('gabinete', -3.8, -11.7, 0); m('estante', .9, -11.8, 0, { s: 2 }); m('relogioP', -4.75, -9, 90); m('lumPe', 1.4, -10.6);
  b.espalha(['espada', 'costela', 'iuca', 'banquinho', 'poltrona', 'mesaLat', 'g1y', 'g10i', 'keg', 'cadeira'], 25, -4.4, -11, 1.6, -5.8, { s: 1.8 });
  // Biblioteca
  for (const x of [2.9, 4.4, 5.9, 7.4]) m('estante', x + .1, -11.82, 0, { s: 1.95 }); for (const z of [-10.8, -8.6]) m('estante', 2.18, z, 90, { s: 1.95 }); m('tapOval', 5.6, -8.4, 0, { s: 2.8, sol: 1, y: .165 }); m('escriv', 7.4, -9.6, 0, { s: 2.2 }); m('pc', 7.3, -9.5, 0, { y: .16 + b.alt('escriv', 2.2), sol: 1 }); m('cadEsc', 7.4, -8.7, 180); m('poltronaK', 4.6, -9.2, 30, { s: 2.1 }); m('poltrona', 5.8, -7, 200, { s: 2.1 }); m('escada', 5.2, -11.45, 0, { s: 1.7 });
  b.espalha(['livros', 'livros', 'pufe', 'mesaLat', 'lumPe', 'iuca', 'costela', 'banquinho', 'g5s', 'g9i', 'g0w', 'almofada'], 38, 2.7, -11, 8.7, -5.8, { s: 1.75 });
  // Sala de estar
  m('tapXadrez', -8, -2.1, 0, { s: 4, sol: 1, y: .165 }); m('lareira', -8, -5.25, 0, { s: 2.1 }); m('sofaG', -8, -.4, 180, { s: 2.3 }); m('sofaA', -10.6, -1.9, 90, { s: 2.2 }); m('poltronaK', -5.8, -2, -90, { s: 2.2 }); m('mesaCentro', -8, -2.6, 0, { s: 2.1 }); m('rackTv', -10.6, -5.2, 0, { s: 2.2 }); m('tele', -10.6, -5.05, 0, { y: .16 + b.alt('rackTv', 2.2), s: 2.1, sol: 1 }); m('estanteT', -11.85, .9, 90, { s: 2.1 }); m('relogioP', -5, -5.2, 0); m('caixaSom', -11.7, -5, 45, { s: 1.6 });
  b.espalha(['costela', 'espada', 'iuca', 'almofada', 'pufe', 'mesaLat', 'livros', 'cao1', 'g2s', 'g4i', 'g11w', 'lumPe', 'balanco', 'tapRed'], 38, -11.4, -4.6, -4, 2, { s: 1.8 });
  // Quarto
  m('tapAm', -.4, -1.4, 0, { s: 3, sol: 1, y: .165 }); m('camaC', -.7, -4, 0, { s: 2 }); m('criado', -2.2, -5.25); m('criado', .85, -5.25); m('guardaR', -3.3, -3.4, 90, { s: 2.2 }); m('comoda', -3.45, -1.4, 90); m('beliche', 2.2, -3.2, 0, { s: 1.9 }); m('escriv', 0, 1.2, 180, { s: 2 });
  b.espalha(['almofada', 'livros', 'pufe', 'iuca', 'cabide', 'lumPe', 'tapRed', 'g6y', 'g7i', 'cadEsc', 'papelao', 'jiboia'], 32, -3, -2.3, 2.6, 2, { s: 1.8 });
  // Banheiro
  m('banheira', 7.7, -5.2, 0, { s: 2.2 }); m('lavatorio', 5.4, -5.25); m('chuveiro', 6.5, -5.2, 0, { s: 1.9 }); m('privada', 3.15, -2.6, 90, { s: 2 }); m('lavatorio', 3.15, -3.9, 90); m('tapBanho', 6.6, -3.2, 0, { s: 2.1, sol: 1, y: .165 }); m('lavadora', 3.4, -.6, 90); m('secadora', 3.4, .45, 90); m('aquec', 8.6, -1.6, -90);
  b.espalha(['toalhas', 'toalhas', 'lixinho', 'tapRed', 'banquinho', 'jiboia', 'espada', 'papelao', 'comoda', 'g8y', 'tapBanho'], 34, 3.9, -3, 8.7, 2, { s: 1.75 });
  // Brinquedoteca
  m('tapAm', -8.4, 5.6, 0, { s: 4, sol: 1, y: .165 }); m('escorrega', -10.6, 2.9, 0, { s: 1.9 }); m('beliche', -5.7, 2.9, 0, { s: 1.8 }); m('mesaLonga', -8.4, 5, 0, { s: 1.9 }); m('estante', -8.9 + 2, 2.62, 0, { s: 1.5 }); { const cs = ['#ff5a3c', '#19b5a5', '#ffc82e', '#3f7fc4', '#7a5bb0']; for (let i = 0; i < 26; i++) { const x = r.entre(-11.4, -5.6), z = r.entre(4.6, 8.6); if (!b.livre(x, z, .16)) continue; const h = r.entre(.16, .3); b.caixa(x, .16, z, h, h, h, r.um(cs), 1); if (r() < .4) b.caixa(x, .16 + h, z, h * .8, h * .8, h * .8, r.um(cs)); } }
  b.espalha(['pufe', 'almofada', 'livros', 'papelao', 'banquinho', 'g0s', 'g1s', 'g5y', 'g9w', 'cao2'], 34, -11.3, 4.4, -5.5, 8.6, { s: 1.6 });
  // Lavanderia e despensa
  for (let i = 0; i < 3; i++) m(i % 2 ? 'secadora' : 'lavadora', -4.2 + i * .8, 2.6); m('estante', .5, 2.62, 0, { s: 1.9 }); m('mesaM', -1.6, 6, 0, { s: 3 }); 
  b.espalha(['papelao', 'papelao', 'toalhas', 'toalhas', 'caixaA', 'cxA', 'cxB', 'cestaL', 'farinha', 'cxMaca', 'barrilP', 'barris', 'keg', 'tamborA', 'malaV', 'carrinho', 'escada', 'saco', 'tecidos', 'g3w', 'g10y'], 65, -4.5, 3.7, 1.2, 8.6, { s: 1.6 });
  // Sala de música e festa
  { b.caixa(7.4, .16, 4, 2.6, .22, 2.4, '#5a3d66', 1); b.caixa(7.4, .38, 4, 2.6, .03, 2.4, '#8d5a3a'); m('caixaSom', 6.4, 3.1, 0, { y: .41, sol: 1, s: 2 }); m('caixaSom', 8.4, 3.1, 0, { y: .41, sol: 1, s: 2 }); m('g4y', 7.1, 4.1, 0, { y: .41, sol: 1, s: 1.8 }); m('g6y', 7.9, 4.3, 20, { y: .41, sol: 1, s: 1.8 }); }
  m('mesaRV', 3.4, 4, 0, { s: 2 }); m('mesaRG', 4.2, 6.4, 0, { s: 2 }); m('sofaK', 7.2, 8.2, 180, { s: 2 }); for (const [x, z, g] of [[2.6, 4.6, 90], [4.3, 4.6, -90], [3.4, 6.9, 90], [5.1, 7, -90]]) m('cadRest', x, z, g);
  b.espalha(['g2y', 'g7y', 'g11y', 'g8i', 'g1y', 'banqueta', 'pufe', 'keg', 'costela', 'lumPe', 'almofada'], 32, 2, 3, 8.7, 8.7, { s: 1.75 });

  // Quintal em volta
  b.y = 0; const fora = (x, z) => x > 9.4 || z > 9.4;
  b.chapa([[9.9, -9.8], [12.5, -9.8], [12.5, -3.2], [9.9, -3.2]], 0, .1, '#efe6d2'); b.chapa([[10.15, -9.5], [12.2, -9.5], [12.2, -3.5], [10.15, -3.5]], .02, .09, '#4fc3e6'); b.reserva(11.2, -6.5, 1.3, 3.3);
  for (let i = 0; i < 9; i++) b.cilindro(9.9 + (i % 2) * .5, 0, -1.9 + i * 1.25, .33, .05, '#d8d3c6', 9); for (let i = 0; i < 11; i++) b.cilindro(-11 + i * 1.7, 0, 10 + (i % 2) * .45, .33, .05, '#d8d3c6', 9);
  b.m('mesaPic', 11.2, .8, { s: 2.2 }); b.m('balancoP', -9.4, 10.7, { s: 2.1 }); b.m('areia', -6.6, 10.7, { s: 2 }); b.m('bancoJ', -3.8, 10.8, { s: 2 }); b.m('mesaPic', -.6, 10.6, { s: 2.2 }); b.m('poco', 5.2, 11.3, { s: 1.4, cor: '#d9483b' }); b.m('barraca', 8.4, 11.2, { s: 1.7, r: -20 }); b.m('casaG', 11.2, 4, { s: .8, r: 0, cor: '#e2653b' });
  for (let x = -12.6; x < 12.8; x += .94) { b.m('cercaT', x, 12.7, { s: 1.95 }); b.m('cercaT', 12.75, x, { s: 1.95, r: 90 }); }
  b.espalha(['arvT', 'arvG', 'moita', 'cercaViva', ...VERDES], 49, -12.4, 9.7, 12.3, 12.3, { s: 1.5 }); b.espalha(['arvT', 'arvG', 'moita', ...VERDES], 23, 9.7, -12.3, 12.3, 9, { s: 1.45 }); b.espalha([...FLORES, 'capim', 'capimP'], 88, -12.5, 9.5, 12.4, 12.4, { s: 1.5 }); b.espalha([...FLORES, 'capim', 'capimP'], 66, 9.5, -12.5, 12.4, 9.5, { s: 1.5 });
  b.espalha(['canteiro', 'carrinho', 'lixeira', 'toco', 'pedE', 'balanco', 'tora', 'cao1', 'cao2', 'g0w', 'g5i', 'g10w', 'cestaL', 'mesaSol', 'canoa'], 42, -12.2, 9.8, 12.2, 12.2, { s: 1.6 }); b.espalha(['canteiro', 'mesaSol', 'pedE', 'g3i', 'g7w', 'lixeira', 'toalhas', 'cestaL', 'bancoJ'], 27, 9.8, -12, 12.2, 9, { s: 1.6 });
  b.vivos = [nuvem(-17, 2, -9, .8, 1), nuvem(-8, 3, -17, .9, 2), nuvem(17, 1, -12, .7, 3)];
  return b;
}

export const MAPAS = {
  vila: { nome: 'Vila do Centro', frase: 'Feira, obra, praça e trânsito', preco: 0, lado: 30, util: 14.6, minY: .05, nao: naRua, monta: vila, luz: { fundo: '#8fd9d6', sol: '#fff1d6', forca: 2.9, de: [-3.2, 6.2, 4.6], ceu: '#e4f4ff', chao: '#c9b79a', ambiente: 1.75 } },
  praia: { nome: 'Praia do Calhau', frase: 'Guarda-sóis, píer e navio pirata', preco: 0, lado: 30, util: 14.4, minY: .07, nivel: 0, agua: (x, z) => { const d = terra(x, z); return d > .12 ? 0 : d > -3 ? 1 : 3; }, piso: (x, z) => terra(x, z) > 0 ? chaoPraia(x, z) : -.03, monta: praia, luz: { fundo: '#ffb98a', sol: '#ffe2b8', forca: 3.1, de: [-4.6, 5, 3.6], ceu: '#ffeede', chao: '#d9a878', ambiente: 1.65, agua: ['#5fdccb', '#1b87b5'] } },
  fazenda: { nome: 'Fazenda do Trem', frase: 'Roça, lago, cavalos e um trem que não para', preco: 0, lado: 30, util: 14.5, minY: .05, nao: naLinha, nivel: .125, agua: (x, z) => Math.hypot(x - 6.2, z - 6.4) < 2.95 ? 1 : 0, monta: fazenda, luz: { fundo: '#bfe3f2', sol: '#fff0cf', forca: 3, de: [-3.6, 5.6, 4.4], ceu: '#eaf6ff', chao: '#b9c48f', ambiente: 1.7 } },
  casarao: { nome: 'Casarão', frase: 'Nove cômodos lotados e um quintal', preco: 300, lado: 26, util: 12.5, minY: -.02, itens: 1.08, gente: 1.7, nivel: .11, agua: (x, z) => x > 10.2 && x < 12.15 && z > -9.45 && z < -3.55 ? 1 : 0, monta: casarao, luz: { fundo: '#c9b3e6', sol: '#fff0da', forca: 2.7, de: [2.6, 6.8, 4.4], ceu: '#f1ebff', chao: '#cdb6a6', ambiente: 1.9 } },
  castelo: { pacote: true, nome: 'Reino do Castelo', frase: 'Muralha, torneio, goblins e um dragão no céu', preco: 500, lado: 30, util: 14.5, minY: .05, nao: noFosso, nivel: .11, agua: aguaFosso, povo: ['g0', 'g3', 'g7', 'ca0', 'ca1', 'ca2'], monta: castelo, luz: { fundo: '#e7c9a0', sol: '#ffe3b5', forca: 3, de: [-4.4, 5.2, 4], ceu: '#fff0dc', chao: '#a9a277', ambiente: 1.6 } },
  assombrado: { pacote: true, nome: 'Cemitério Assombrado', frase: 'Meia-noite, zumbis à solta e fantasmas voando', preco: 800, lado: 28, util: 13.5, minY: .05, nivel: .135, agua: (x, z) => Math.hypot(x - 4.6, z + 8) < 1.42 ? 1 : 0, gente: 1.3, povo: ['zu0', 'zu1', 'zu2', 'zu3'], sem: ['esqueleto', 'fantasma', 'vela', 'dragao'], monta: assombrado, estrelas: 260, luz: { fundo: '#1a1d3d', sol: '#b9c8ff', forca: 3, de: [-3.4, 6, 4.4], ceu: '#8f9ae0', chao: '#5d4f78', ambiente: 1.95 } },
  marte: { pacote: true, nome: 'Colônia em Marte', frase: 'Fora da Terra: base espacial, disco voador e ETs', preco: 1200, lado: 30, util: 14.4, minY: .05, nao: naPista, gente: 1.5, povo: ['et0', 'et1', 'et2', 'et3', 'et4'], sem: ['astronauta', 'geleca', 'robo'], monta: marte, estrelas: 420, luz: { fundo: '#120f2b', sol: '#fff0e0', forca: 3.1, de: [-4.2, 5.4, 3.8], ceu: '#b9b4ff', chao: '#b0563a', ambiente: 1.35 } },
};
