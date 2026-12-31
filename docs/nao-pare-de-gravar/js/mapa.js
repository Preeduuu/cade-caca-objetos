// Carrega um mapa: cenário com luz já calculada, colisão, caminhos dos robôs, céu, fachos de luz e poeira.
import * as T from 'three';
import { GLTFLoader } from '../libs/addons/GLTFLoader.js';
import { luzDoLugar } from './gente.js';
import { MeshoptDecoder } from '../libs/addons/meshopt_decoder.module.js';

const carregador = new GLTFLoader(); carregador.setMeshoptDecoder(MeshoptDecoder);
// Internet de celular falha: baixa poucos arquivos por vez e tenta cada um de novo antes de desistir.
let baixando = 0; const filaB = []; const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function insiste(nome, f, vezes = 6) {
  if (baixando >= 6) await new Promise((ok) => filaB.push(ok)); baixando++;
  try { for (let i = 1; ; i++) { try { return await f(); } catch (e) { if (i >= vezes) { const x = new Error(`${nome}: ${e?.message ?? 'não baixou'}`); x.arquivo = nome; throw x; } await espera(Math.min(6000, 400 * 2 ** i)); } } } finally { baixando--; filaB.shift()?.(); }
}
export const glb = (url) => insiste(url, () => carregador.loadAsync(url));
const imagem = new T.TextureLoader(); export const guardadas = {};
function textura(n, cor) { return guardadas[n] ??= insiste(n, () => imagem.loadAsync(`tex/${n}.webp`), cor ? 6 : 4).then((t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; t.anisotropy = 4; if (cor) t.colorSpace = T.SRGBColorSpace; return t; }).catch((e) => { delete guardadas[n]; if (cor) throw e; return null; }); }

// A luz calculada no Blender entra como iluminação indireta; o brilho de metal e verniz vem de um reflexo do próprio lugar.
const LUZ = (fonte) => `
#if defined( RE_IndirectDiffuse )
  vec3 assada = ${fonte}; assada *= assada * float(LMAX) * PI * brilhoMapa; irradiance += assada;
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * clamp( dot( assada, vec3(.33) ) * .9, 0., 1.6 );
#endif`;
export const brilhoMapa = { value: 1 };
export function assa(m, fonte, lmax) {
  m.onBeforeCompile = (s) => {
    s.uniforms.brilhoMapa = brilhoMapa; s.fragmentShader = `#define LMAX ${lmax.toFixed(2)}\nuniform float brilhoMapa;\n` + s.fragmentShader.replace('#include <lights_fragment_maps>', LUZ(fonte)).replace('#include <color_fragment>', '');
  };
  m.customProgramCacheKey = () => fonte + lmax; return m;
}

export class Mapa {
  static async carrega(nome, motor, aviso = () => {}) {
    const m = new Mapa(); m.nome = nome; const d = m.d = await insiste(nome + '.json', () => fetch(`mapas/${nome}.json`).then((r) => { if (!r.ok) throw new Error('resposta ' + r.status); return r.json(); })); aviso(.1);
    const usadas = [...new Set(Object.values(d.materiais).map((x) => x.tex))].filter((x) => !SEM_FOTO.has(x));
    let n = 0; const passo = (p) => p.then((x) => { aviso(.1 + .85 * ++n / (usadas.length * 3 + 2)); return x; });
    const [g, luz, ...tx] = await Promise.all([passo(glb(`mapas/${nome}.glb`)), passo(insiste(nome + '_luz', () => imagem.loadAsync(`mapas/${nome}_luz.webp`))), ...usadas.flatMap((k) => [passo(textura(k + '_d', true)), passo(textura(k + '_n')), passo(textura(k + '_r'))])]);
    luz.flipY = false; luz.channel = 1; luz.anisotropy = 2; const foto = Object.fromEntries(usadas.map((k, i) => [k, tx.slice(i * 3, i * 3 + 3)]));
    m.grupo = new T.Group(); m.monta(g.scene, luz, foto); m.fisica(); m.ceu(); m.fachos(); m.chamas(); m.poeira(); if (nome === 'rua') { m.nevoa(); m.muro(foto.reboco2); } return m;
  }
  monta(cena, luz, foto) {
    const d = this.d; this.mats = []; cena.updateMatrixWorld(true);
    cena.traverse((o) => {
      if (!o.isMesh) return; const q = d.materiais[o.material.name]; o.matrixAutoUpdate = false;
      if (q) {
        const f = foto[q.tex], e = SEM_FOTO.get(q.tex) ?? {};
        const m = o.material = new T.MeshStandardMaterial({ color: new T.Color(...q.cor), map: f?.[0] ?? null, normalMap: f?.[1] ?? null, roughnessMap: f?.[2] ?? null, roughness: e.roughness ?? 1, metalness: e.metalness ?? 0, lightMap: luz, side: T.DoubleSide /* parede desenhada dos dois lados: nenhuma some vista por dentro */, envMapIntensity: 1 });
        if (m.normalMap) m.normalScale.set(1.1, 1.1); assa(m, 'texture2D( lightMap, vLightMapUv ).rgb', d.lmax); this.mats.push(m);
      } else { const m = o.material; m.envMapIntensity = 1; m.side = T.DoubleSide; if (m.transparent || m.alphaTest) { m.transparent = false; m.alphaTest = .45; m.side = T.DoubleSide; } if (m.normalMap) m.normalMap.anisotropy = 1; assa(m, 'vColor.rgb', d.lmax); m.vertexColors = true; this.mats.push(m); }
    });
    this.cenario = cena; this.grupo.add(cena); this.livros();
  }
  livros() { // lombadas nas estantes: caixas com altura, cor e inclinação sorteadas
    const L = []; let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const cores = [0x3a1512, 0x15233a, 0x1d2f20, 0x4a3420, 0x2b2622, 0x5a4a30, 0x3d1a2a, 0x6b6250];
    for (const [x, z, g, k = 1] of this.d.estantes ?? []) for (const y of [.115, .39, .67, .96, 1.28, 1.66]) { if (r() < .16) continue; let u = -.56 + r() * .25; const fim = r() < .5 ? .56 : r() * .5; while (u < fim) { const w = .022 + r() * .034, h = Math.min(.25, .17 + r() * .08), p = .15 + r() * .05; L.push([x, z, g * Math.PI / 180, u + w / 2, (y + h / 2) * k, w, h, p, cores[Math.floor(r() * 8)], r() < .1 ? .22 : 0]); u += w + .001 + (r() < .06 ? .09 : 0); } }
    if (!L.length) return; const m = new T.MeshStandardMaterial({ roughness: .8 }); m.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <lights_fragment_maps>', `
#if defined( RE_IndirectDiffuse )
  irradiance += luzLivro * PI * ( .6 + .4 * inverseTransformDirection( geometryNormal, viewMatrix ).y );
#endif`).replace('#include <common>', '#include <common>\nvarying vec3 luzLivro;'); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 luzL; varying vec3 luzLivro;').replace('#include <begin_vertex>', '#include <begin_vertex>\nluzLivro = luzL;'); }; m.customProgramCacheKey = () => 'livro';
    const I = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), m, L.length), o = new T.Object3D(), c = new T.Color(), lz = new Float32Array(L.length * 3), pai = new T.Object3D(); pai.add(o); L.forEach(([x, z, g, u, y, w, h, p, cor, inc], i) => { pai.position.set(x, 0, z); pai.rotation.y = g; o.position.set(u, y, .03 + r() * .05); o.rotation.z = inc; o.scale.set(w, h, p); pai.updateMatrixWorld(true); I.setMatrixAt(i, o.matrixWorld); I.setColorAt(i, c.setHex(cor).multiplyScalar(.7 + r() * .6)); this.ambiente(x + Math.sin(g) * .8, z + Math.cos(g) * .8, c); lz.set([c.r * .8, c.g * .8, c.b * .8], i * 3); }); I.geometry.setAttribute('luzL', new T.InstancedBufferAttribute(lz, 3)); I.computeBoundingSphere(); this.grupo.add(I);
  }
  // reflexo: fotografa a própria sala mais clara e usa como ambiente
  reflexo(motor, x, y, z) {
    const rt = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType }), c = new T.CubeCamera(.1, 60, rt), p = new T.PMREMGenerator(motor.r); c.position.set(x, y, z); const antes = motor.cena.environment; motor.cena.environment = null; brilhoMapa.value = 2.2; c.update(motor.r, motor.cena); brilhoMapa.value = 1;
    this.env = p.fromCubemap(rt.texture).texture; motor.cena.environment = this.env; rt.dispose(); p.dispose(); antes?.dispose?.();
  }
  fisica() {
    const d = this.d, t = .1; this.solidos = []; this.altos = []; this.portas = d.saidas.map((s) => ({ s, aberta: false, r: s[2] === 'x' ? [s[0] - s[3] / 2, s[1] - .15, s[0] + s[3] / 2, s[1] + .15] : [s[0] - .15, s[1] - s[3] / 2, s[0] + .15, s[1] + s[3] / 2] }));
    const cortadas = d.paredes.flatMap((p) => { let l = [p]; for (const [x, z, e, w] of d.saidas) l = l.flatMap((q) => { // abre o buraco da saída na parede
      const [a, b, c, f] = q; if (e === 'x' && b === f && Math.abs(b - z) < .05 && a < x && c > x) return [[a, b, x - w / 2, b], [x + w / 2, b, c, b]]; if (e === 'z' && a === c && Math.abs(a - x) < .05 && b < z && f > z) return [[a, b, a, z - w / 2], [a, z + w / 2, a, f]]; return [q]; }); return l; });
    for (const [a, b, c, e] of cortadas) { const v = a === c ? 0 : t, r = [Math.min(a, c) - (t - v), Math.min(b, e) - v, Math.max(a, c) + (t - v), Math.max(b, e) + v]; this.solidos.push(r); this.altos.push(r); }
    for (const [a, b, c, e, alto] of d.caixas) { this.solidos.push([a, b, c, e]); if (alto) this.altos.push([a, b, c, e]); }
    this.extras = []; const N = this.N = .3; this.gx = Math.ceil(d.larg / N); this.gz = Math.ceil(d.fundo / N); this.refaz();
  }
  refaz() { // malha de caminhos dos robôs
    const { N, gx, gz } = this; this.livre = new Uint8Array(gx * gz); for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) this.livre[j * gx + i] = this.bate((i + .5) * N, (j + .5) * N, .25) ? 0 : 1;
    // só vale o que se alcança a pé a partir do nascimento
    const v = new Uint8Array(gx * gz), s = [this.celula(...this.d.nasceV[0])]; v[s[0]] = 1; while (s.length) { const c = s.pop(); for (const q of [c - 1, c + 1, c - gx, c + gx]) if (q >= 0 && q < v.length && !v[q] && this.livre[q]) { v[q] = 1; s.push(q); } } this.livre = v;
  }
  todos(f) { for (const r of this.solidos) if (f(r)) return true; for (const r of this.extras) if (f(r)) return true; for (const p of this.portas) if (!p.aberta && f(p.r)) return true; return false; }
  bate(x, z, raio) { return this.todos((r) => { const a = x - Math.max(r[0], Math.min(x, r[2])), b = z - Math.max(r[1], Math.min(z, r[3])); return a * a + b * b < raio * raio; }); }
  empurra(p, raio) { // tira o círculo de dentro das paredes
    for (let k = 0; k < 3; k++) this.todos((r) => {
      const cx = Math.max(r[0], Math.min(p.x, r[2])), cz = Math.max(r[1], Math.min(p.z, r[3])); let a = p.x - cx, b = p.z - cz; const d2 = a * a + b * b; if (d2 >= raio * raio) return false;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), f = (raio - d) / d; p.x += a * f; p.z += b * f; } else { const L = [p.x - r[0], r[2] - p.x, p.z - r[1], r[3] - p.z], i = L.indexOf(Math.min(...L)); if (i === 0) p.x = r[0] - raio; else if (i === 1) p.x = r[2] + raio; else if (i === 2) p.z = r[1] - raio; else p.z = r[3] + raio; } return false;
    });
    p.x = Math.max(-1.2, Math.min(this.d.larg + 1.2, p.x)); p.z = Math.max(-1.2, Math.min(this.d.fundo + 1.2, p.z));
  }
  ve(ax, az, bx, bz) { // nada alto entre A e B?
    const dx = bx - ax, dz = bz - az; const corta = (r) => { let a = 0, b = 1; for (const [o, d, lo, hi] of [[ax, dx, r[0], r[2]], [az, dz, r[1], r[3]]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return false; } else { let p = (lo - o) / d, q = (hi - o) / d; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); if (a > b) return false; } } return b > .02 && a < .97; };
    for (const r of this.altos) if (corta(r)) return false; return true;
  }
  celula(x, z) { return Math.max(0, Math.min(this.gz - 1, Math.floor(z / this.N))) * this.gx + Math.max(0, Math.min(this.gx - 1, Math.floor(x / this.N))); }
  centro(c) { return [(c % this.gx + .5) * this.N, (Math.floor(c / this.gx) + .5) * this.N]; }
  // onde a carruagem cabe: a mesma malha, com folga dos dois lados
  largo(raio) { const v = new Uint8Array(this.gx * this.gz); for (let c = 0; c < v.length; c++) if (this.livre[c] && !this.bate(...this.centro(c), raio)) v[c] = 1; return v; }
  perto(x, z, L = this.livre) { let c = this.celula(x, z); if (L[c]) return c; let m = 1e9, q = c; const i0 = c % this.gx, j0 = Math.floor(c / this.gx); for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const a = i0 + i, b = j0 + j; if (a < 0 || b < 0 || a >= this.gx || b >= this.gz || !L[b * this.gx + a]) continue; const f = b * this.gx + a, [cx, cz] = this.centro(f), d = Math.hypot(cx - x, cz - z) + (this.ve(x, z, cx, cz) ? 0 : 50); if (d < m) { m = d; q = f; } } return q; }
  caminho(ax, az, bx, bz, L = this.livre) { // A* na malha
    const A = this.perto(ax, az, L), B = this.perto(bx, bz, L), gx = this.gx, n = this.livre.length; if (A === B) return [[bx, bz]]; const g = new Float32Array(n).fill(1e9), de = new Int32Array(n).fill(-1), pilha = [[0, A]]; let mh = 1e9, mq = A; const bi = B % gx, bj = Math.floor(B / gx); g[A] = 0;
    const poe = (x) => { let i = pilha.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (pilha[p][0] <= x[0]) break; pilha[i] = pilha[p]; i = p; } pilha[i] = x; };
    const tira = () => { const r = pilha[0], x = pilha.pop(); if (pilha.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= pilha.length) break; if (c + 1 < pilha.length && pilha[c + 1][0] < pilha[c][0]) c++; if (pilha[c][0] >= x[0]) break; pilha[i] = pilha[c]; i = c; } pilha[i] = x; } return r; };
    while (pilha.length) { const [, c] = tira(); if (c === B) break; const i = c % gx, j = Math.floor(c / gx); for (const [a, b, w] of VIZ) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= gx || y >= this.gz) continue; const q = y * gx + x; if (!L[q] || (a && b && (!L[j * gx + x] || !L[y * gx + i]))) continue; const k = g[c] + w; if (k < g[q]) { g[q] = k; de[q] = c; const h = Math.hypot(x - bi, y - bj); if (h < mh) { mh = h; mq = q; } poe([k + h, q]); } } }
    if (de[B] < 0 && L === this.livre) return [[bx, bz]]; const r = []; for (let c = de[B] < 0 ? mq : B; c !== A && c >= 0; c = de[c]) r.push(this.centro(c)); return r.reverse();
  }
  sorteiaLivre(rnd) { for (let k = 0; k < 400; k++) { const c = Math.floor(rnd() * this.livre.length); if (this.livre[c]) return this.centro(c); } return this.d.nasceV[0]; }
  sorteiaPerto(x, z, r) { for (let k = 0; k < 40; k++) { const a = Math.random() * 6.28, d = 1 + Math.random() * r, c = this.celula(x + Math.cos(a) * d, z + Math.sin(a) * d); if (this.livre[c]) return this.centro(c); } return this.sorteiaLivre(Math.random); }
  sala(x, z) { return this.d.salas.find((s) => x >= s.r[0] && x <= s.r[2] && z >= s.r[1] && z <= s.r[3]); }
  // cor da luz que bate numa pessoa nesse ponto
  ambiente(x, z, sai = new T.Color()) {
    const [nx, nz, v] = this.d.sondas, L = this.d.lmax, X = Math.max(0, Math.min(nx - 1.001, x - .5)), Z = Math.max(0, Math.min(nz - 1.001, z - .5)), i = Math.floor(X), j = Math.floor(Z), a = X - i, b = Z - j, le = (i, j, k) => (v[(j * nx + i) * 3 + k] / 255) ** 2 * L, c = [0, 1, 2].map((k) => (le(i, j, k) * (1 - a) + le(i + 1, j, k) * a) * (1 - b) + (le(i, j + 1, k) * (1 - a) + le(i + 1, j + 1, k) * a) * b);
    return sai.setRGB(...c);
  }
  ceu() {
    const R = Math.max(52, Math.hypot(this.d.larg, this.d.fundo) / 2 + 22);
    const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 512); f.addColorStop(0, '#0a1226'); f.addColorStop(.6, '#1d2c4b'); f.addColorStop(.8, '#3a4a66'); f.addColorStop(1, '#141a24'); g.fillStyle = f; g.fillRect(0, 0, 2048, 512);
    let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(220,230,255,${r() * .7})`; const q = r() < .08 ? 2 : 1; g.fillRect(r() * 2048, r() * 330, q, q); }
    for (let i = 0; i < 26; i++) { const x = r() * 2048, y = 140 + r() * 220, w = 120 + r() * 320; const q = g.createRadialGradient(0, 0, 0, 0, 0, w); q.addColorStop(0, 'rgba(120,140,175,.10)'); q.addColorStop(1, 'rgba(120,140,175,0)'); g.save(); g.translate(x, y); g.scale(1, .22); g.fillStyle = q; g.fillRect(-w, -w, 2 * w, 2 * w); g.restore(); }
    g.fillStyle = '#05070b'; for (let x = 0; x < 2048;) { const w = 50 + r() * 110, h = 46 + r() * 52; g.fillRect(x, 512 - 96 - h * .6, w, 400); if (r() < .8) { g.beginPath(); g.moveTo(x - 6, 512 - 96 - h * .6); g.lineTo(x + w / 2, 512 - 96 - h * .6 - 20); g.lineTo(x + w + 6, 512 - 96 - h * .6); g.fill(); } if (r() < .3) { const px = x + w * .6, py = 512 - 210 - r() * 50; g.lineWidth = 5; g.strokeStyle = '#05070b'; g.beginPath(); g.moveTo(px - 6, 440); g.quadraticCurveTo(px + 6, 380, px, py); g.stroke(); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.28; g.lineWidth = 4; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * 26, py + Math.sin(a) * 14 - 14, px + Math.cos(a) * 46, py + Math.sin(a) * 20 + 12); g.stroke(); } } x += w; }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.CylinderGeometry(R, R, 46 * R / 52, 40, 1, true), new T.MeshBasicMaterial({ map: t, side: T.BackSide, fog: false, color: 0x3c4350 })); m.position.set(this.d.larg / 2, 15 * R / 52, this.d.fundo / 2);
    const tampa = new T.Mesh(new T.CircleGeometry(R, 32), new T.MeshBasicMaterial({ color: 0x03050b, side: T.DoubleSide, fog: false })); tampa.rotation.x = Math.PI / 2; tampa.position.set(this.d.larg / 2, 15 * R / 52 + 22.9 * R / 52, this.d.fundo / 2); const chao = new T.Mesh(new T.CircleGeometry(R, 32), new T.MeshBasicMaterial({ color: 0x05070a, fog: false })); chao.rotation.x = -Math.PI / 2; chao.position.set(this.d.larg / 2, -.06, this.d.fundo / 2);
    const lua = new T.Sprite(new T.SpriteMaterial({ map: bola('rgba(255,255,255,1)', .30), color: 0xdfe9ff, blending: T.AdditiveBlending, depthWrite: false, fog: false })); const l = this.d.lua, k = (R - 8) / Math.hypot(...l); lua.position.set(this.d.larg / 2 - l[0] * k, -l[1] * k * .8, this.d.fundo / 2 - l[2] * k); lua.scale.setScalar(9); this.grupo.add(m, tampa, chao, lua);
  }
  fachos() { // luz da lua entrando pelas janelas
    const [lx, ly, lz] = this.d.lua, V = [], U = [], C = 2.9; const n = Math.hypot(lx, ly, lz), D = [lx / n * C, ly / n * C, lz / n * C];
    for (const [x, z, e, l, a, b, s] of this.d.janelas) { const entra = (e === 'x' ? lz : lx) * s; if (entra <= 0) continue; const h = l / 2 * .9; for (const y of [b + .1, b + a / 2, b + a - .1]) quad(e === 'x' ? [x - h, y, z] : [x, y, z - h], e === 'x' ? [x + h, y, z] : [x, y, z + h]); for (const q of [-1, 0, 1]) quad(e === 'x' ? [x + q * h, b, z] : [x, b, z + q * h], e === 'x' ? [x + q * h, b + a, z] : [x, b + a, z + q * h]); }
    function quad(p, q) { const r = [p, q, [q[0] + D[0], q[1] + D[1], q[2] + D[2]], [p[0] + D[0], p[1] + D[1], p[2] + D[2]]], w = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { V.push(...r[i]); U.push(...w[i]); } }
    if (!V.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    this.facho = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t;void main(){float a=(1.-u.y)*(1.-u.y)*smoothstep(0.,.18,u.x)*smoothstep(1.,.82,u.x);a*=.75+.25*sin(u.x*21.+t*.3+u.y*5.);gl_FragColor=vec4(vec3(.34,.5,.82)*a*.055,1.);}' })); this.facho.renderOrder = 5; this.grupo.add(this.facho);
  }
  chamas() { // fogo das velas e halo das lâmpadas
    this.fogos = []; const halo = bola('rgba(255,255,255,1)', .02); for (const [x, y, z, cor, e] of this.d.luzes) { if (x < 0 || z < 0) continue; const quente = cor[2] < .5, alto = quente && y > 1.9, s = new T.Sprite(new T.SpriteMaterial({ map: halo, color: new T.Color(...cor).multiplyScalar(quente ? .5 : .3), blending: T.AdditiveBlending, depthWrite: false })); s.position.set(x, alto ? y + .5 : y, z); s.base = alto ? 2.4 : quente ? .8 : 1.7; if (alto) s.material.map = bola('rgba(255,255,255,.35)', .01); s.scale.setScalar(s.base); s.quente = quente; this.fogos.push(s); this.grupo.add(s); }
  }
  poeira() {
    const n = Math.min(1400, Math.round(this.d.larg * this.d.fundo * .75)), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * this.d.larg; p[i * 3 + 1] = .2 + Math.random() * 2.8; p[i * 3 + 2] = Math.random() * this.d.fundo; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    this.po = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: 'uniform float t;varying float a;void main(){vec3 p=position;p.x+=sin(t*.2+p.y*5.)*.3;p.y+=sin(t*.13+p.x*3.)*.2;vec4 q=modelViewMatrix*vec4(p,1.);a=smoothstep(6.,1.,-q.z);gl_PointSize=min(7.,9./-q.z);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float a;uniform float k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.5,.55,.62)*a*k*.10*smoothstep(.5,.1,d),1.);}' })); this.po.frustumCulled = false; this.grupo.add(this.po);
  }
  muro([d, n, r]) { // o trecho de muro ao lado da igreja, em pedaços para cada um pegar a luz do seu lugar
    for (let x = 24.1; x < 45.2; x += 1.1) { const g = new T.Group(), a = new T.Mesh(new T.BoxGeometry(1.1, 3.4, .4), new T.MeshStandardMaterial({ map: d, normalMap: n, roughnessMap: r, color: 0xa89a86 })), t = new T.Mesh(new T.BoxGeometry(1.1, .14, .56), new T.MeshStandardMaterial({ map: d, color: 0x7d7060 })); const uv = a.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * 1.1) * .4, uv.getY(i) * 1.36); a.position.y = 1.7; t.position.y = 3.46; g.add(a, t); g.position.set(x + .55, 0, 49.8); const u = luzDoLugar(g); this.ambiente(x + .55, 48.6, u.value); this.grupo.add(g); }
  }
  nevoa() { // névoa baixa que anda devagar pelas ruas
    this.nv = []; for (let i = 0; i < 34; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: bola('rgba(255,255,255,.5)', .01), color: 0x5f7290, transparent: true, depthWrite: false, opacity: .16 })); const q = this.sorteiaLivre(Math.random); s.position.set(q[0], .5 + Math.random() * .5, q[1]); s.scale.set(9 + Math.random() * 7, 2.6 + Math.random() * 1.6, 1); s.vx = (Math.random() - .3) * .35; this.nv.push(s); this.grupo.add(s); }
  }
  anda(dt, t) { for (const s of this.nv ?? []) { s.position.x += s.vx * dt; if (s.position.x > this.d.larg) s.position.x = 0; if (s.position.x < 0) s.position.x = this.d.larg; } this.po.material.uniforms.t.value = t; if (this.facho) this.facho.material.uniforms.t.value = t; for (const [i, s] of this.fogos.entries()) { const f = this.assombra && Math.hypot(s.position.x - this.assombra.x, s.position.z - this.assombra.z) < 13 ? (Math.sin(t * 23 + i * 7) * Math.sin(t * 9.1 + i) > -.1 ? .12 : .8) : s.quente ? .85 + .15 * Math.sin(t * 9 + i * 4) * Math.sin(t * 5.3 + i) : (Math.sin(t * 1.7 + i * 9) > .93 ? .3 : 1); s.scale.setScalar(s.base * (.9 + .1 * f)); s.material.opacity = f; } }
}
const VIZ = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];
const SEM_FOTO = new Map([['ferro', { roughness: .55, metalness: .5 }], ['vidro', { roughness: .08, metalness: .1 }], ['agua', { roughness: .05, metalness: .3 }], ['telha', { roughness: .9 }], ['lousa', { roughness: .75 }], ['metal', { roughness: .35, metalness: .9 }], ['espelho', { roughness: .06, metalness: 1 }]]);
const bolas = {};
export function bola(cor, miolo) { const k = cor + miolo; if (bolas[k]) return bolas[k]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, cor); r.addColorStop(miolo, cor); r.addColorStop(Math.min(.99, miolo + .06), 'rgba(255,255,255,.28)'); r.addColorStop(.5, 'rgba(255,255,255,.06)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); return (bolas[k] = t); }
