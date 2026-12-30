// O mapa de sujeira do carro.
//
// O carro é fotografado por 6 lados (esquerda, direita, teto, frente, traseira, embaixo).
// Cada lado vira uma grade de quadradinhos, e cada um guarda:
//   lama (0 a 1), água (0 a 1) e onde ele fica no carro.
// A mangueira mexe nos quadradinhos perto do ponto tocado e o desenho
// do carro (carro.js) lê esse mapa como se fosse uma textura.
import * as THREE from 'three';
import { LAMA_SOLTA, PARTE_PRONTA } from './config.js';

export const LARGURA = 80, ALTURA = 168;
export const CAIXA = { x: 0.9, y: 1.6, z: 1.95 };   // meia largura, altura, meio comprimento
const RODA_PONTOS = 40;                             // pontos extras em cada roda

// x0,y0 = canto do lado dentro do mapa; de(u,v) = de onde sai o raio; dir = para onde vai
const { x: X, y: Y, z: Z } = CAIXA;
export const LADOS = [
  { nome: 'o lado do motorista',  x0: 0,  y0: 0,   w: 80, h: 32, eixo: 0, sinal: 1,  de: (u, v) => [3, v * Y, (u * 2 - 1) * Z],  dir: [-1, 0, 0] },
  { nome: 'o lado do passageiro', x0: 0,  y0: 32,  w: 80, h: 32, eixo: 0, sinal: -1, de: (u, v) => [-3, v * Y, (u * 2 - 1) * Z], dir: [1, 0, 0] },
  { nome: 'o teto e o capô',      x0: 0,  y0: 64,  w: 80, h: 36, eixo: 1, sinal: 1,  de: (u, v) => [(v * 2 - 1) * X, 4, (u * 2 - 1) * Z], dir: [0, -1, 0] },
  { nome: 'a frente',             x0: 0,  y0: 100, w: 36, h: 32, eixo: 2, sinal: 1,  de: (u, v) => [(u * 2 - 1) * X, v * Y, 4],  dir: [0, 0, -1] },
  { nome: 'a traseira',           x0: 40, y0: 100, w: 36, h: 32, eixo: 2, sinal: -1, de: (u, v) => [(u * 2 - 1) * X, v * Y, -4], dir: [0, 0, 1] },
  { nome: 'embaixo',              x0: 0,  y0: 132, w: 80, h: 36, eixo: 1, sinal: -1, de: (u, v) => [(v * 2 - 1) * X, -2, (u * 2 - 1) * Z], dir: [0, 1, 0] },
];

export const PARTES = [...LADOS.map((l) => l.nome), 'as rodas'];
const RODAS = 6;                                    // número da parte "rodas"

const N = LARGURA * ALTURA, TOTAL = N + RODA_PONTOS * 4;

export class Sujeira {
  constructor() {
    this.prontas = PARTES.map(() => false);
    this.lama = new Float32Array(TOTAL);
    this.agua = new Float32Array(TOTAL);
    this.branco = new Float32Array(TOTAL);             // 1 = presente do pombo
    this.pos = new Float32Array(TOTAL * 3).fill(99);   // 99 = fora do carro
    this.conta = new Uint8Array(TOTAL);                // 1 = entra na porcentagem
    this.parte = new Uint8Array(TOTAL);               // a qual das 6 partes pertence
    this.dados = new Uint8Array(N * 4);
    this.textura = new THREE.DataTexture(this.dados, LARGURA, ALTURA);
    this.textura.minFilter = this.textura.magFilter = THREE.LinearFilter;
    this.rodas = [0, 1, 2, 3].map(() => ({ lama: 0 }));
  }

  // Descobre onde cada quadradinho encosta na lataria. Roda uma vez por carro.
  mapear(carroceria, centrosRodas) {
    this.pos.fill(99); this.conta.fill(0);
    const raio = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3();
    LADOS.forEach((L, k) => {
      d.fromArray(L.dir);
      for (let j = 0; j < L.h; j++) for (let i = 0; i < L.w; i++) {
        const n = (L.y0 + j) * LARGURA + L.x0 + i;
        this.parte[n] = k;
        raio.set(o.fromArray(L.de((i + 0.5) / L.w, (j + 0.5) / L.h)), d);
        const toque = raio.intersectObject(carroceria, false)[0];
        if (!toque) continue;
        this.pos.set([toque.point.x, toque.point.y, toque.point.z], n * 3);
        const m = toque.normal.toArray(), a = m.map(Math.abs);
        // só conta se este é mesmo o lado que o jogador enxerga ali
        const visivel = m[L.eixo] * L.sinal > 0.6 && a[L.eixo] === Math.max(...a);
        // o fundo do para-lama fica atrás da roda: ninguém alcança, então não conta
        const atrasDaRoda = (L.eixo === 0 && Math.abs(toque.point.x) < 0.6 && toque.point.y < 0.7)
          || (L.sinal < 0 && L.eixo === 1 && centrosRodas.some((c) => Math.abs(c.x - toque.point.x) < 0.24 && Math.abs(c.z - toque.point.z) < 0.4));
        this.conta[n] = visivel && !atrasDaRoda ? 1 : 0;
      }
      this.#esticarBorda(L);
    });
    centrosRodas.forEach((c, r) => {
      for (let i = 0; i < RODA_PONTOS; i++) {
        const n = N + r * RODA_PONTOS + i, g = i * 2.4, dist = 0.3 * Math.sqrt(i / RODA_PONTOS);
        this.pos.set([c.x + Math.sign(c.x) * 0.1, c.y + Math.sin(g) * dist, c.z + Math.cos(g) * dist], n * 3);
        this.conta[n] = 1; this.parte[n] = RODAS;
      }
    });
    this.totalParte = PARTES.map((_, k) => this.conta.reduce((s, v, n) => s + (v && this.parte[n] === k ? 1 : 0), 0));
  }

  // Repete a borda para fora, senão a beirada do carro nasceria limpa.
  #esticarBorda(L) {
    for (let volta = 0; volta < 3; volta++) {
      const novos = [];
      for (let j = 0; j < L.h; j++) for (let i = 0; i < L.w; i++) {
        const n = (L.y0 + j) * LARGURA + L.x0 + i;
        if (this.pos[n * 3] !== 99) continue;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (i + di < 0 || i + di >= L.w || j + dj < 0 || j + dj >= L.h) continue;
          const v = n + di + dj * LARGURA;
          if (this.pos[v * 3] !== 99) { novos.push([n, v]); break; }
        }
      }
      for (const [n, v] of novos) this.pos.copyWithin(n * 3, v * 3, v * 3 + 3);
    }
  }

  // a mesma semente dá sempre a mesma sujeira (justiça na disputa)
  sujar(semente = Math.random() * 1e6) {
    const s = ((semente * 0.61803) % 1) * 50;
    const onda = (x, y, z) => Math.sin(x * 3.1 + s) * Math.sin(z * 2.3 + s * 2) + Math.sin(y * 5 + z * 4.1 + s) * 0.6;
    for (let n = 0; n < TOTAL; n++) {
      const x = this.pos[n * 3], y = this.pos[n * 3 + 1], z = this.pos[n * 3 + 2];
      const grossa = 0.62 + onda(x, y, z) * 0.3 + (0.7 - y) * 0.45;
      this.lama[n] = x === 99 ? 0 : Math.min(1, Math.max(0.3, grossa));
      this.agua[n] = this.branco[n] = 0;
    }
    this.prontas = PARTES.map(() => false);
    this.inicio = this.#medir();
    this.mudou = true; this.atualizar(0);
  }

  // p = ponto no carro, jato = { raio, forca, encardido }. Devolve quanta lama saiu.
  molhar(p, jato, dt) {
    const { raio, forca, encardido } = jato, r2 = raio * raio; let saiu = 0;
    for (let n = 0; n < TOTAL; n++) {
      const x = this.pos[n * 3] - p.x; if (x > raio || x < -raio) continue;
      const y = this.pos[n * 3 + 1] - p.y, z = this.pos[n * 3 + 2] - p.z, d = x * x + y * y + z * z;
      if (d > r2) continue;
      const f = (1 - (d / r2) * 0.7) * dt, antes = this.lama[n];      // mais forte no centro
      this.lama[n] = antes > LAMA_SOLTA ? Math.max(LAMA_SOLTA, antes - f * forca) : Math.max(0, antes - f * encardido);
      this.agua[n] = Math.min(1, this.agua[n] + f * 6);
      saiu += antes - this.lama[n];
    }
    this.mudou = true;
    return saiu;
  }

  // Suja de novo em volta de um ponto (o pombo). As partes atingidas voltam a contar.
  manchar(p, raio) {
    for (let n = 0; n < TOTAL; n++) {
      const d = Math.hypot(this.pos[n * 3] - p.x, this.pos[n * 3 + 1] - p.y, this.pos[n * 3 + 2] - p.z);
      if (d > raio) continue;
      this.branco[n] = 1; this.lama[n] = Math.max(this.lama[n], 0.75 - (d / raio) * 0.4); if (this.conta[n]) this.prontas[this.parte[n]] = false;
    }
    this.mudou = true;
  }

  limpo(n) { return this.lama[n] < 0.1; }

  // Quanto cada parte vale: lama grossa 0, encardido 0.5, limpo 1
  #medir() {
    const soma = PARTES.map(() => 0);
    for (let n = 0; n < TOTAL; n++) if (this.conta[n]) soma[this.parte[n]] += this.limpo(n) ? 1 : this.lama[n] <= LAMA_SOLTA + 0.02 ? 0.5 : 0;
    return soma.map((v, k) => v / this.totalParte[k]);
  }

  // Progresso de cada parte, de 0 a 1. Quem passa do limite fica pronta sozinha,
  // para ninguém caçar o último pinguinho. "novas" = partes que acabaram agora.
  progresso() {
    const partes = this.#medir().map((v, k) => (this.prontas[k] ? 1 : Math.max(0, Math.min(1, (v - this.inicio[k]) / (PARTE_PRONTA - this.inicio[k])))));
    const novas = partes.flatMap((v, k) => (v >= 1 && !this.prontas[k] ? [k] : []));
    for (const k of novas) this.prontas[k] = true;
    return { partes, novas, total: partes.reduce((a, b) => a + b, 0) / partes.length, acabou: this.prontas.every(Boolean) };
  }

  // Seca a água aos poucos e manda o mapa para a placa de vídeo.
  atualizar(dt) {
    if (this.prontas.some(Boolean)) for (let n = 0; n < TOTAL; n++)
      if (this.lama[n] > 0 && this.prontas[this.parte[n]]) { this.lama[n] = Math.max(0, this.lama[n] - dt * 2.5); this.mudou = true; }
    for (let n = 0; n < TOTAL; n++) if (this.agua[n] > 0) { this.agua[n] = Math.max(0, this.agua[n] - dt * 0.12); this.mudou = true; }
    if (!this.mudou && dt) return;
    for (let n = 0; n < N; n++) {
      this.dados[n * 4] = this.lama[n] * 255; this.dados[n * 4 + 1] = this.agua[n] * 255; this.dados[n * 4 + 2] = this.branco[n] * 255; this.dados[n * 4 + 3] = 255;
    }
    this.rodas.forEach((R, r) => {
      R.lama = 0;
      for (let i = 0; i < RODA_PONTOS; i++) R.lama += this.lama[N + r * RODA_PONTOS + i] / RODA_PONTOS;
    });
    this.textura.needsUpdate = true; this.mudou = false;
  }
}
