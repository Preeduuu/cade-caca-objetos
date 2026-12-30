// Desenhos feitos em canvas que viram textura: muro, piso, azulejo, céu.
import * as THREE from 'three';

function tela(w, h, pintar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pintar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// sorteio com semente: o cenário sai igual para todo mundo
function dado(semente) { let s = semente; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

function azulejo(c, x, y, l) {
  c.fillStyle = '#f4f1e6'; c.fillRect(x, y, l, l);
  c.save(); c.translate(x + l / 2, y + l / 2); c.fillStyle = '#2459a6';
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.2, -l * 0.18, 0, -l * 0.4); c.quadraticCurveTo(-l * 0.2, -l * 0.18, 0, 0); c.fill();
    c.beginPath(); c.moveTo(l / 2, l / 2); c.arc(l / 2, l / 2, l * 0.24, Math.PI, Math.PI * 1.5); c.fill();
  }
  c.fillStyle = '#ffc23d'; c.beginPath(); c.arc(0, 0, l * 0.075, 0, 7); c.fill(); c.restore();
  c.strokeStyle = '#c9c4b2'; c.lineWidth = 2; c.strokeRect(x, y, l, l);
}

// Muro do fundo: letreiro de pintor em cima, azulejo embaixo.
export const pintarMuro = () => tela(2048, 512, (c, w, h) => {
  const r = dado(7);
  c.fillStyle = '#ffedc9'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '190,150,95' : '255,255,245'},.07)`; c.beginPath(); c.ellipse(r() * w, r() * h, 30 + r() * 120, 14 + r() * 40, 0, 0, 7); c.fill(); }
  // faixa vermelha em onda, atrás do nome
  c.fillStyle = '#e03a2f'; c.beginPath(); c.moveTo(0, 56); c.bezierCurveTo(420, -20, 900, 120, 1420, 30); c.lineTo(1420, 268); c.bezierCurveTo(900, 356, 420, 216, 0, 292); c.fill();
  c.lineJoin = 'round'; c.textAlign = 'left'; c.font = '150px Chango';
  for (const [cor, dx, dy, traco] of [['#8e1d17', 10, 12, 20], ['#fff6e6', 0, 0, 20], ['#0b6b60', 0, 0, 0]]) {
    c.fillStyle = c.strokeStyle = cor; c.lineWidth = traco; if (traco) c.strokeText('Lava-jato', 300, 216); if (traco) c.translate(dx, dy);
    c.fillText('Lava-jato', 300, 216); if (traco) c.translate(-dx, -dy);
  }
  // bolhas de sabão
  for (const [x, y, a] of [[1385, 92, 34], [1440, 168, 20], [1352, 208, 15], [44, 98, 20], [70, 250, 13]]) {
    c.fillStyle = '#d6f0f2'; c.beginPath(); c.arc(x, y, a, 0, 7); c.fill(); c.strokeStyle = '#0b6b60'; c.lineWidth = 5; c.stroke();
    c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, y, a * 0.6, 3.5, 4.6); c.stroke();
  }
  // tabela de preços
  c.fillStyle = '#0b6b60'; c.beginPath(); c.roundRect(1530, 34, 450, 288, 18); c.fill();
  c.fillStyle = '#ffc23d'; c.font = '44px Chango'; c.fillText('Preços', 1562, 92);
  c.font = '700 50px "Barlow Condensed"';
  [['Simples', '40'], ['Completa', '70'], ['Moto', '20'], ['Fiado', 'amanhã']].forEach(([a, b], i) => { c.fillStyle = '#fff6e6'; c.textAlign = 'left'; c.fillText(a, 1562, 152 + i * 50); c.textAlign = 'right'; c.fillText(b, 1950, 152 + i * 50); });
  for (let x = 0; x < w; x += 64) for (let y = 384; y < h; y += 64) azulejo(c, x, y, 64);
  c.fillStyle = '#e03a2f'; c.fillRect(0, 370, w, 14);
  for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(96,72,44,${0.05 + r() * 0.1})`; c.beginPath(); c.ellipse(r() * w, h - r() * 26, 20 + r() * 70, 6 + r() * 16, 0, 0, 7); c.fill(); }
});

// Piso do lote. Onde a tinta é transparente (poças), aparece o reflexo que fica embaixo.
export const pintarPiso = () => tela(2048, 2048, (c, w) => {
  const r = dado(31), m = w / 24, X = (x) => (x + 12) * m;           // metros -> pixels
  c.fillStyle = '#b3aa9a'; c.fillRect(0, 0, w, w);
  for (let x = -12; x < 12; x += 3) for (let z = -12; z < 12; z += 3) { c.fillStyle = `rgba(${r() < 0.5 ? '70,60,48' : '255,248,230'},${r() * 0.1})`; c.fillRect(X(x), X(z), 3 * m, 3 * m); }
  for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${r() < 0.6 ? '66,58,48' : '255,250,238'},${0.04 + r() * 0.1})`; const a = 2 + r() * 12; c.beginPath(); c.ellipse(r() * w, r() * w, a, a * (0.4 + r() * 0.6), r() * 3, 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(66,58,48,.5)'; c.lineWidth = 4;
  for (let i = -12; i <= 12; i += 3) { c.beginPath(); c.moveTo(X(i), 0); c.lineTo(X(i), w); c.moveTo(0, X(i)); c.lineTo(w, X(i)); c.stroke(); }
  // rachaduras
  c.lineWidth = 2; for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * w; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) c.lineTo((x += (r() - 0.5) * 90), (y += (r() - 0.3) * 60)); c.stroke(); }
  // vaga de lavagem pintada
  c.fillStyle = 'rgba(11,107,96,.62)'; c.fillRect(X(-2.7), X(-3.6), 5.4 * m, 7.2 * m);
  c.strokeStyle = '#ffc23d'; c.lineWidth = 0.16 * m; c.strokeRect(X(-2.7), X(-3.6), 5.4 * m, 7.2 * m);
  c.globalCompositeOperation = 'destination-out';
  // tinta gasta
  for (let i = 0; i < 1; i++) for (const [x, z, a, b, q] of [[0, 0, 2.6, 3.4, 0.34], [2.6, 2.6, 1.5, 1, 0.62], [-2.3, 2.9, 1.7, 1.1, 0.6], [2.7, -1.6, 1, 1.6, 0.55], [-3, -1.3, 1.1, 1.5, 0.5], [0.4, 4.4, 2.3, 0.9, 0.62], [5.6, 3.6, 1.5, 0.8, 0.5], [-5.4, 5.6, 1.7, 0.8, 0.5]]) {
    c.save(); c.translate(X(x), X(z)); c.scale(a * m, b * m); const g = c.createRadialGradient(0, 0, 0.55, 0, 0, 1); g.addColorStop(0, `rgba(0,0,0,${q})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g;
    c.beginPath(); for (let k = 0; k < 40; k++) { const t = (k / 40) * 6.283, d = 0.86 + 0.14 * Math.sin(t * 3 + x) * Math.cos(t * 2 + z); c.lineTo(Math.cos(t) * d, Math.sin(t) * d); } c.fill(); c.restore();
  }
  c.globalCompositeOperation = 'source-over';
});

// Sombra macia que assenta os objetos no chão.
export const pintarSombra = () => tela(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(24,18,20,.8)'); g.addColorStop(0.55, 'rgba(24,18,20,.42)'); g.addColorStop(1, 'rgba(24,18,20,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });

// Céu de fim de tarde.
export const pintarCeu = () => tela(2048, 1024, (c, w, h) => {
  const r = dado(12), g = c.createLinearGradient(0, 0, 0, h * 0.56);
  for (const [p, cor] of [[0, '#2f8fc4'], [0.5, '#74bcd6'], [0.8, '#ffd9a0'], [1, '#ffb877']]) g.addColorStop(p, cor);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 15; i++) {
    const x = (i / 15) * w + r() * 60, y = h * (0.27 + r() * 0.15), s = 0.5 + r() * 0.9;
    for (const [cor, dy] of [['#f2a878', 12], ['#fff1dc', 0]]) { c.fillStyle = cor; for (const [dx, k] of [[-70, 22], [-34, 36], [6, 46], [48, 34], [84, 20]]) { c.beginPath(); c.ellipse(x + dx * s, y + (dy - k * 0.3) * s, k * 1.2 * s, k * 0.62 * s, 0, 0, 7); c.fill(); } }
  }
});
