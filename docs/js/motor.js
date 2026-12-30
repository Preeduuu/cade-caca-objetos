// Motor: cena 3D, câmeras isométricas, sorteio dos esconderijos e efeitos.
import * as T from './three.module.min.js';
import { modelo } from './modelos.js';
import { MAPAS } from './mapas.js';
import { ITENS } from './itens.js';
import { sorteador, limita } from './util.js';
import { Vida } from './vida.js';

const EL = 37 * Math.PI / 180, SE = Math.sin(EL), CE = Math.cos(EL), Q = Math.SQRT1_2;
// Eixos da tela no mundo: direita, cima e "para perto da câmera".
export const paraU = (x, y, z) => (x - z) * Q;
export const paraV = (x, y, z) => y * CE - (x + z) * Q * SE;
const paraD = (x, y, z) => y * SE + (x + z) * Q * CE;

/* ---------- Câmera de um jogador ---------- */
// Põe algo no "céu": u e v são a posição na tela, d a distância atrás do mapa.
export const noCeu = (u, v, d) => [Q * u - Q * SE * v - Q * CE * d, CE * v - SE * d, -Q * u - Q * SE * v - Q * CE * d];
import { Tinta } from './tinta.js';
export class Visao {
  constructor() { this.cu = 0; this.cv = 0; this.zoom = 30; this.x = this.y = 0; this.w = this.h = 100; this.vu = this.vv = 0; this.alvo = null; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 220); this.lim = [-10, 10, -10, 10]; this.margem = 0; }
  ajusta(x, y, w, h) { this.x = x; this.y = y; this.w = w; this.h = h; const L = this.lim; this.min = Math.max(6, Math.min(w / (L[1] - L[0]), (h - this.margem) / (L[3] - L[2])) * .96); this.max = Math.max(100, Math.min(170, Math.min(w, h) / 2.6)); this.prende(); }
  prende() {
    this.zoom = limita(this.zoom, this.min, this.max); const L = this.lim, hw = this.w / 2 / this.zoom, hh = this.h / 2 / this.zoom, f = 1.5;
    const pr = (c, a, b, m) => b - a <= 2 * m ? (a + b) / 2 : limita(c, a + m, b - m);
    this.cu = pr(this.cu, L[0] - f, L[1] + f, hw); this.cv = pr(this.cv, L[2] - f - this.margem / this.zoom, L[3] + f, hh);
  }
  tela(p) { return [this.x + this.w / 2 + (paraU(...p) - this.cu) * this.zoom, this.y + this.h / 2 - (paraV(...p) - this.cv) * this.zoom]; }
  chao(sx, sy) { const u = (sx - this.x - this.w / 2) / this.zoom + this.cu, v = this.cv - (sy - this.y - this.h / 2) / this.zoom, a = -v * Math.SQRT2 / SE, b = u * Math.SQRT2; return [(a + b) / 2, (a - b) / 2]; }
  arrasta(dx, dy) { const f = 1 / this.zoom; this.cu -= dx * f; this.cv += dy * f; this.alvo = null; this.prende(); }
  aproxima(fator, sx, sy) { // zoom que mantém o ponto do dedo parado
    const ox = sx - this.x - this.w / 2, oy = -(sy - this.y - this.h / 2), z0 = this.zoom;
    this.zoom = limita(this.zoom * fator, this.min, this.max); this.cu += ox / z0 - ox / this.zoom; this.cv += oy / z0 - oy / this.zoom; this.alvo = null; this.prende();
  }
  vai(p, zoom) { this.alvo = [paraU(...p), paraV(...p), zoom || this.zoom]; this.vu = this.vv = 0; }
  passo(dt) {
    if (this.alvo) { const k = 1 - Math.exp(-dt * 5); this.cu += (this.alvo[0] - this.cu) * k; this.cv += (this.alvo[1] - this.cv) * k; this.zoom += (this.alvo[2] - this.zoom) * k; if (Math.abs(this.alvo[0] - this.cu) + Math.abs(this.alvo[1] - this.cv) < .02) this.alvo = null; this.prende(); }
    else if (Math.abs(this.vu) + Math.abs(this.vv) > 4) { const a = [this.vu * dt, this.vv * dt]; this.arrasta(...a); const k = Math.exp(-dt * 5.5); this.vu *= k; this.vv *= k; }
  }
  camera() {
    const c = this.cam, s = -this.cv * Math.SQRT2 / SE, d = this.cu * Math.SQRT2, x = (s + d) / 2, z = (s - d) / 2, hw = this.w / 2 / this.zoom, hh = this.h / 2 / this.zoom;
    c.left = -hw; c.right = hw; c.top = hh; c.bottom = -hh; c.position.set(x + Q * CE * 90, SE * 90, z + Q * CE * 90); c.lookAt(x, 0, z); c.updateProjectionMatrix(); return c;
  }
}

/* ---------- Mapas de altura e de visibilidade (para saber onde dá para esconder) ---------- */
function rasteriza(partes, W, H, fx, fy, fval, limiteY = 1e9) {
  const buf = new Float32Array(W * H).fill(-1e9);
  for (const [p, idx] of partes) {
    const n = p.length / 3, X = new Float32Array(n), Y = new Float32Array(n), V = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = p[i * 3], b = p[i * 3 + 1], c = p[i * 3 + 2]; X[i] = fx(a, b, c); Y[i] = fy(a, b, c); V[i] = fval(a, b, c); }
    for (let t = 0; t < idx.length; t += 3) {
      const i = idx[t], j = idx[t + 1], k = idx[t + 2], x0 = X[i], y0 = Y[i], x1 = X[j], y1 = Y[j], x2 = X[k], y2 = Y[k], ar = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (Math.abs(ar) < 1e-7) continue;
      const ax = Math.max(0, Math.ceil(Math.min(x0, x1, x2))), bx = Math.min(W - 1, Math.floor(Math.max(x0, x1, x2))), ay = Math.max(0, Math.ceil(Math.min(y0, y1, y2))), by = Math.min(H - 1, Math.floor(Math.max(y0, y1, y2)));
      for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) {
        const w1 = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / ar, w2 = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / ar, w0 = 1 - w1 - w2;
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue; const v = w0 * V[i] + w1 * V[j] + w2 * V[k], q = y * W + x; if (v > buf[q]) buf[q] = v;
      }
    }
  }
  return buf;
}

/* ---------- Água com espuma na beira ---------- */
const matAgua = () => new T.ShaderMaterial({
  transparent: true, uniforms: { t: { value: 0 }, fundo: { value: new T.Color() }, raso: { value: new T.Color() } },
  vertexShader: 'attribute float praia; varying float d; varying vec3 w; void main(){ d=praia; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float t; uniform vec3 fundo, raso; varying float d; varying vec3 w;
  float o(vec2 p){ return sin(p.x*1.7+t*.6+sin(p.y*1.3-t*.4)*1.2)*sin(p.y*1.9-t*.5+sin(p.x*1.1+t*.3)*1.3); }
  void main(){ float s=smoothstep(0.,3.2,d); vec3 c=mix(raso,fundo,s); float n=o(w.xz*1.1);
  c+=smoothstep(.72,.9,n)*.045*(.4+s); c-=smoothstep(.5,.95,-n)*.035;
  float b=d+sin(w.x*2.3+w.z*1.7+t*.5)*.07; float e=smoothstep(.13,.05,abs(b-.16-.09*sin(t*.9)))+.55*smoothstep(.08,.02,abs(b-.62-.16*sin(t*.7+1.)));
  c=mix(c,vec3(1.),clamp(e,0.,1.)*.85); gl_FragColor=vec4(c,mix(.72,.97,smoothstep(0.,1.6,d))); 
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`,
});

// Recorta o retrato como figurinha: contorno a tinta e, por fora, uma beirada branca para o objeto escuro não sumir no azul.
function figurinha(cv, n) {
  const f = document.createElement('canvas'); f.width = f.height = n; const y = f.getContext('2d'), o = document.createElement('canvas'); o.width = o.height = n; const x = o.getContext('2d');
  for (const [cor, r] of [['#f4f6ec', 7], ['#151a2e', 3.4]]) { x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, n, n); x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = cor; x.fillRect(0, 0, n, n); for (let i = 0; i < 20; i++) y.drawImage(o, Math.cos(i * .3142) * r, Math.sin(i * .3142) * r); }
  y.drawImage(cv, 0, 0); return f.toDataURL();
}

export class Motor {
  constructor(canvas) {
    this.canvas = canvas;
    const R = this.R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    canvas.addEventListener('webglcontextrestored', () => { this.sombra = true; this.tinta.rt = null; }); /* o iPhone às vezes derruba o 3D em segundo plano: ao voltar, refaz sombra e imagem */
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.autoClear = false; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1;
    this.cena = new T.Scene(); { const g = new T.DataTexture(new Uint8Array([70, 70, 168, 224, 255, 255]), 6, 1, T.RedFormat); g.minFilter = g.magFilter = T.NearestFilter; g.needsUpdate = true; this.mat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: g }); } /* luz em degraus, como tinta chapada */ this.tinta = new Tinta(R);
    this.sol = new T.DirectionalLight(0xffffff, 3); this.sol.castShadow = true; const s = this.sol.shadow, c = s.camera; const g = Math.min(4096, R.capabilities.maxTextureSize); s.mapSize.set(g, g); s.bias = -.0006; s.normalBias = .025; s.radius = 2.2; c.near = 5; c.far = 120;
    this.ceu = new T.HemisphereLight(0xffffff, 0xffffff, 1.4); this.cena.add(this.sol, this.sol.target, this.ceu);
    this.itens = []; this.vivos = []; this.t = 0; this.agua = matAgua(); this.prontos = {}; this.visoes = [new Visao()]; this.dprMax = Math.min(2, devicePixelRatio || 1); this.dpr = this.dprMax; this.lento = 0;
    const N = 90; this.conf = new T.InstancedMesh(new T.BoxGeometry(.075, .02, .05), new T.MeshBasicMaterial({ toneMapped: false }), N); this.conf.frustumCulled = false; this.conf.instanceMatrix.setUsage(T.DynamicDrawUsage); this.confs = []; this.conf.count = 0; this.cena.add(this.conf);
    this.conf.setColorAt(0, new T.Color(1, 1, 1));
    this.aneis = []; this.mini = {}; this.usaEfeito('confete'); this.vida = new Vida(this);
  }

  tamanho(w, h) { this.W = w; this.H = h; this.dpr = Math.min(this.dprMax, Math.max(1, Math.sqrt(4e6 / (w * h)))); /* tela enorme: segura a quantidade de pontos para não faltar memória */ this.R.setPixelRatio(this.dpr); this.R.setSize(w, h, false); }

  /* Monta (uma vez) e mostra um mapa. */
  mapa(id) {
    if (this.atual === id) return;
    this.limpaItens(); if (this.pronto) this.cena.remove(this.pronto.raiz);
    if (!this.prontos[id]) {
      const def = MAPAS[id], b = def.monta(), fim = b.finaliza(this.mat), raiz = new T.Group(); raiz.add(fim.grupo);
      if (b.aguas) for (const a of b.aguas) { const m = new T.Mesh(a.geo, this.agua); m.renderOrder = 2; raiz.add(m); }
      if (b.extras) raiz.add(...b.extras); if (b.brilhos) raiz.add(this.luzes(b.brilhos)); if (def.estrelas) raiz.add(this.estrelas(def.estrelas));
      const vivos = (b.vivos || []).map(v => { let m; if (v.quadros) { m = new T.Group(); m.scale.setScalar(v.s || 1); v.quadros.forEach(q => m.add(this.malha(q))); m.children.forEach(c => c.castShadow = false); } else m = v.obj || this.malha(v.nome, v.s || 1); m.position.set(...v.p); m.rotation.y = (v.r || 0) * Math.PI / 180; m.castShadow = false; raiz.add(m); return { ...v, m }; });
      const L = def.lado / 2, U = L * Math.SQRT2, passo = .045, topo = 4.6, vmin = -U * SE - 1.2, vmax = U * SE + topo * CE, W = Math.ceil(2 * U / passo) + 2, H = Math.ceil((vmax - vmin) / passo) + 2;
      const prof = rasteriza(fim.partes, W, H, (x, y, z) => (paraU(x, y, z) + U) / passo, (x, y, z) => (paraV(x, y, z) - vmin) / passo, paraD);
      const pa = .07, G = Math.ceil(def.lado / pa) + 1, alt = rasteriza(fim.partes, G, G, x => (x + L) / pa, (x, y, z) => (z + L) / pa, (x, y) => y);
      raiz.updateMatrixWorld(true); const tampas = [], cx = new T.Box3(), tampa = (x0, y0, z0, x1, y1, z1) => { const U_ = [], V_ = []; let d = -1e9; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { U_.push(paraU(x, y, z)); V_.push(paraV(x, y, z)); d = Math.max(d, paraD(x, y, z)); } tampas.push({ u0: Math.min(...U_), u1: Math.max(...U_), v0: Math.min(...V_), v1: Math.max(...V_), d }); };
      for (const v of vivos) if (v.fixo) { cx.setFromObject(v.m); tampa(cx.min.x, cx.min.y, cx.min.z, cx.max.x, cx.max.y, cx.max.z); } for (const s of b.seres) if (s.preso) tampa(s.x - .15, s.y, s.z - .15, s.x + .15, s.y + .55, s.z + .15);
      for (const k of Object.keys(this.prontos).slice(0, -2)) this.descarta(k); // guarda só os últimos mapas: celular tem pouca memória
      this.prontos[id] = { id, def, raiz, vivos, L, U, passo, vmin, W, H, prof, pa, G, alt, tris: b.tris, tampas, carros: b.carros, seres: b.seres };
    }
    const m = this.pronto = this.prontos[id]; this.atual = id; this.cena.add(m.raiz); this.vivos = m.vivos;
    const z = m.def.luz; this.cena.background = null; this.fundo = new T.Color(z.fundo); this.R.setClearColor(this.fundo, 1);
    this.sol.color.set(z.sol); this.sol.intensity = z.forca; this.sol.position.set(...z.de).normalize().multiplyScalar(60); this.ceu.color.set(z.ceu); this.ceu.groundColor.set(z.chao); this.ceu.intensity = z.ambiente;
    const c = this.sol.shadow.camera, q = m.L * 1.5; c.left = -q; c.right = q; c.top = q; c.bottom = -q; c.updateProjectionMatrix();
    if (z.agua) { this.agua.uniforms.raso.value.set(z.agua[0]); this.agua.uniforms.fundo.value.set(z.agua[1]); }
    this.lim = [-m.U, m.U, -m.U * SE - 1, m.U * SE + 2.2]; for (const v of this.visoes) v.lim = this.lim;
    this.tinta.mapa(id, m.def); this.sombra = true;
  }

  descarta(id) { const p = this.prontos[id]; if (p.raiz.parent) return; p.raiz.traverse(o => { if (o.geometry && !Object.values(this.geos || {}).includes(o.geometry)) o.geometry.dispose(); }); delete this.prontos[id]; }
  luzes(l) { // poças de luz de lampião, sem custo de luz de verdade
    if (!this.halo) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.halo = new T.CanvasTexture(c); }
    const o = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: this.halo, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), l.length), m = new T.Matrix4(); l.forEach(([x, y, z, r, cor], i) => { m.makeScale(r, 1, r).setPosition(x, y, z); o.setMatrixAt(i, m); o.setColorAt(i, new T.Color(cor)); }); o.frustumCulled = false; o.renderOrder = 3; return o;
  }
  estrelas(n) { const r = sorteador(99), g = new T.BufferGeometry(), p = [], c = []; for (let i = 0; i < n; i++) { p.push(...noCeu(r.entre(-48, 48), r.entre(-36, 36), 40)); const b = r.entre(.35, 1); c.push(b, b, b * r.entre(.85, 1.1)); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return new T.Points(g, new T.PointsMaterial({ size: 2.4 * this.dpr, sizeAttenuation: false, vertexColors: true, toneMapped: false, depthWrite: false, transparent: true })); }
  geometria(nome) { return this.malha(nome).geometry; }
  malha(nome, s = 1) {
    this.geos ||= {}; let g = this.geos[nome];
    if (!g) { const m = modelo(nome); g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(m.nor, 3)); g.setAttribute('color', new T.BufferAttribute(m.cor, 3)); g.setIndex(new T.BufferAttribute(m.idx, 1)); this.geos[nome] = g; }
    const o = new T.Mesh(g, this.mat); o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; return o;
  }

  // Que parte do objeto (0 a 1) a câmera enxerga se ele estiver neste lugar?
  visivel(nome, x, y, z, rot) {
    const M = this.pronto, g = modelo(nome), esc = M.def.itens || 1, ca = Math.cos(rot), sa = Math.sin(rot), passo = Math.max(1, Math.floor(g.pos.length / 3 / 70)); let vis = 0, tot = 0;
    for (let i = 0; i < g.pos.length; i += 3 * passo) {
      const px = x + (g.pos[i] * ca + g.pos[i + 2] * sa) * esc, py = y + .01 + g.pos[i + 1] * esc, pz = z + (-g.pos[i] * sa + g.pos[i + 2] * ca) * esc, u = Math.round((paraU(px, py, pz) + M.U) / M.passo), v = Math.round((paraV(px, py, pz) - M.vmin) / M.passo); tot++;
      if (M.tampas.some(k => k.d > paraD(px, py, pz) && paraU(px, py, pz) > k.u0 && paraU(px, py, pz) < k.u1 && paraV(px, py, pz) > k.v0 && paraV(px, py, pz) < k.v1)) continue; // atrás de barco, disco voador ou alguém que não sai do lugar
      if (u < 0 || v < 0 || u >= M.W || v >= M.H || paraD(px, py, pz) >= M.prof[v * M.W + u] - .07) vis++;
    }
    return vis / tot;
  }

  /* Sorteia n objetos diferentes e um esconderijo para cada um. nivel: 0 fácil, 1 médio, 2 difícil. */
  sorteia(n, semente, nivel, proibidos = []) {
    const M = this.pronto, r = sorteador(semente), tipos = r.mistura(ITENS.map(i => i[0]).filter(i => !proibidos.includes(i) && !(M.def.sem || []).includes(i))), fim = [], esc = M.def.itens || 1;
    const altura = (x, z) => { const i = Math.round((x + M.L) / M.pa), j = Math.round((z + M.L) / M.pa); return i < 0 || j < 0 || i >= M.G || j >= M.G ? -1e9 : M.alt[j * M.G + i]; };
    const faixa = [[.9, 1.01], [.8, 1.01], [.68, 1.01], [.8, 1.01]][nivel];
    // O mapa é dividido em células para os objetos não se amontoarem.
    const lado = Math.ceil(Math.sqrt(n * 1.35)); let cel = []; for (let i = 0; i < lado * lado; i++) cel.push(i); cel = r.mistura(cel); let ic = 0;
    for (const id of tipos) {
      if (fim.length >= n) break; const g = modelo('i_' + id); let ok = null;
      for (let t = 0; t < 420 && !ok; t++) {
        if (t % 60 === 59) ic++;
        const c = cel[ic % cel.length], tam = M.def.util * 2 / lado, x = -M.def.util + (c % lado + r()) * tam, z = -M.def.util + (Math.floor(c / lado) + r()) * tam, rot = r.entre(.1, 1.45), y = altura(x, z);
        if (y < M.def.minY || y > (nivel === 3 ? .6 : 3.4) || (M.def.nao && M.def.nao(x, z, y))) continue;
        const hx = Math.max(.07, g.max[0] * esc * .8), hz = Math.max(.07, g.max[2] * esc * .8), ca = Math.cos(rot), sa = Math.sin(rot); let plano = true, perto = 0;
        for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const dx = a * hx, dz = b * hz; if (Math.abs(altura(x + dx * ca + dz * sa, z - dx * sa + dz * ca) - y) > .035) { plano = false; break; } }
        if (!plano) continue;
        for (let a = 0; a < 8; a++) if (Math.abs(altura(x + Math.cos(a * .785) * .75, z + Math.sin(a * .785) * .75) - y) > .12) perto++;
        if (perto < (t < 250 ? 2 : 0) || fim.some(f => Math.hypot(f.x - x, f.z - z) < (t < 300 ? 1.7 : 1))) continue;
        const f = this.visivel('i_' + id, x, y, z, rot); if (f < faixa[0] || f > faixa[1]) { if (!(t > 330 && f > .66)) continue; }
        ok = { id, x: +x.toFixed(2), y: +(y + .005).toFixed(2), z: +z.toFixed(2), rot: +rot.toFixed(2), vis: +(f * (g.max[1] + g.max[0])).toFixed(3) };
      }
      if (ok) { fim.push(ok); ic++; }
    }
    return fim;
  }

  poeItens(lista) {
    this.limpaItens(); const esc = this.pronto.def.itens || 1;
    this.itens = lista.map(o => { const m = this.malha('i_' + o.id, esc); m.position.set(o.x, o.y, o.z); m.rotation.y = o.rot; this.cena.add(m); const g = modelo('i_' + o.id); return { ...o, m, esc, c: [o.x, o.y + g.max[1] * esc / 2, o.z], raio: Math.max(g.max[0], g.max[1] / 2, g.max[2]) * esc, achado: false }; });
    this.sombra = true;
  }
  limpaItens() { for (const i of this.itens) this.cena.remove(i.m); this.itens = []; for (const a of this.aneis) this.cena.remove(a.m); this.aneis = []; }

  // Qual objeto está debaixo do dedo? Dá preferência aos da missão e tem folga para dedo.
  toca(visao, sx, sy, serve) {
    let melhor = null, dist = 1e9;
    for (const i of this.itens) { if (i.achado) continue; const [x, y] = visao.tela(i.c), d = Math.hypot(x - sx, y - sy), R = i.raio * visao.zoom + 9, k = d / R * (serve(i) ? .7 : 1); if (d < R && k < dist) { dist = k; melhor = i; } }
    return melhor;
  }

  comemora(item, efeito) { item.achado = true; item.fim = 0; this.usaEfeito(efeito); this.confete(item.c, efeito === 'fogos' ? 44 : 22); }
  usaEfeito(e = 'confete') { // troca a forma e as cores das partículas (vendidas na loja)
    if (this.efeito === e) return; this.efeito = e; const F = { confete: () => new T.BoxGeometry(.075, .02, .05), moedas: () => new T.CylinderGeometry(.05, .05, .016, 12), coracoes: () => { const s = new T.Shape(); s.moveTo(0, -.05); s.bezierCurveTo(-.09, .02, -.05, .08, 0, .035); s.bezierCurveTo(.05, .08, .09, .02, 0, -.05); return new T.ExtrudeGeometry(s, { depth: .018, bevelEnabled: false, curveSegments: 5 }); }, estrelas: () => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .028 : .066, a = i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new T.ExtrudeGeometry(s, { depth: .016, bevelEnabled: false }); }, fogos: () => new T.SphereGeometry(.032, 6, 5) };
    this.conf.geometry.dispose(); this.conf.geometry = (F[e] || F.confete)();
    this.cores = { moedas: ['#ffc82e', '#ffdf6b', '#e8a31c'], coracoes: ['#ff4f7a', '#ff86a5', '#ffffff'], estrelas: ['#fff3b0', '#ffc82e', '#8fe3ff'], fogos: ['#ff5a3c', '#ffc82e', '#4fd8ff', '#c77dff', '#7dff9b'] }[e] || ['#ffc82e', '#ffffff', '#ff5a3c', '#19b5a5', '#3f7fc4'];
  }
  confete(c, n) { const cs = this.cores; for (let i = 0; i < n && this.confs.length < 90; i++) { const a = Math.random() * 6.28, v = .8 + Math.random() * 1.5; this.confs.push({ p: [...c], v: [Math.cos(a) * v, 2.2 + Math.random() * 2, Math.sin(a) * v], r: Math.random() * 6, g: Math.random() * 14 - 7, t: 0, c: new T.Color(cs[i % cs.length]) }); } }
  anel(x, z, y, raio, dur, cor) { const m = new T.Mesh(new T.RingGeometry(raio * .93, raio, 56).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: cor, transparent: true, depthTest: false, toneMapped: false })); m.position.set(x, y, z); m.renderOrder = 9; this.cena.add(m); this.aneis.push({ m, t: 0, dur }); }

  quadro(dt) {
    this.t += dt; this.agua.uniforms.t.value = this.t;
    this.tv = (this.tv || 0) + (this.vida.ritmo === 0 ? 0 : dt); for (const v of this.vivos) { v.anda(v.m, this.tv); if (v.quadros) { const q = Math.floor(this.tv * (v.fps || 8)) % v.quadros.length; v.m.children.forEach((c, i) => c.visible = i === q); } } this.vida.passo(dt);
    for (const i of this.itens) if (i.achado && i.m.visible) { // pula, gira e some
      i.fim += dt; const k = i.fim / .75; i.m.position.y = i.y + Math.sin(Math.min(1, k) * Math.PI * .6) * .9; i.m.rotation.y += dt * 11; const s = k < .3 ? 1 + k * 1.6 : Math.max(0, 1.48 * (1 - (k - .3) / .7)); i.m.scale.setScalar(Math.max(.001, i.esc * s)); i.m.castShadow = false;
      if (k >= 1) { i.m.visible = false; } this.sombra = this.sombra || i.fim < dt * 1.5;
    }
    this.confs = this.confs.filter(c => (c.t += dt) < 1.3); const o = this._o ||= new T.Object3D(); this.conf.count = this.confs.length;
    this.confs.forEach((c, i) => { c.v[1] -= 7 * dt; for (let k = 0; k < 3; k++) c.p[k] += c.v[k] * dt; o.position.set(...c.p); o.rotation.set(c.r += c.g * dt, c.r * .7, 0); o.scale.setScalar(Math.min(1, (1.3 - c.t) * 3)); o.updateMatrix(); this.conf.setMatrixAt(i, o.matrix); this.conf.setColorAt(i, c.c); });
    if (this.confs.length) { this.conf.instanceMatrix.needsUpdate = true; this.conf.instanceColor.needsUpdate = true; }
    this.aneis = this.aneis.filter(a => { a.t += dt; const k = a.t / a.dur; a.m.scale.setScalar(1 + Math.sin(a.t * 5) * .06); a.m.material.opacity = Math.min(1, (1 - k) * 4); if (k < 1) return true; this.cena.remove(a.m); a.m.geometry.dispose(); a.m.material.dispose(); return false; });
    const R = this.R; if (this.sombra) { R.shadowMap.needsUpdate = true; this.sombra = false; }
    for (const v of this.visoes) { v.passo(dt); this.tinta.desenha(this.cena, v, this.W, this.H, this.dpr, this.t); }
    // Aparelho lento? Baixa a resolução aos poucos em vez de travar.
    if (dt > .034) { if (++this.lento > 50 && this.dpr > 1) { this.dprMax = Math.max(1, this.dpr - .35); this.lento = 0; this.tamanho(this.W, this.H); } else if (this.lento > 110 && !this.tinta.leve) { this.tinta.leve = true; this.tinta.rt = null; this.lento = 0; } } else this.lento = Math.max(0, this.lento - .5);
  }

  /* Retratinho de um objeto para a bandeja. */
  foto(id) {
    if (this.mini[id]) return this.mini[id];
    const n = 144, R = this.R, rt = this._rt ||= new T.WebGLRenderTarget(n, n, { samples: 4 }), cn = this._cn ||= (() => { const c = new T.Scene(), l = new T.DirectionalLight(0xfff4e0, 2.7); l.position.set(3, 6, 2); c.add(l, new T.HemisphereLight(0xffffff, 0xd8c8b8, 1.9)); return c; })();
    const m = this.malha('i_' + id), g = modelo('i_' + id); m.rotation.y = .5; m.receiveShadow = false; cn.add(m); m.updateMatrixWorld(true);
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 20), p = new T.Vector3(); cam.position.set(Q * CE * 5, SE * 5, Q * CE * 5); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < g.pos.length; i += 3) { p.fromArray(g.pos, i).applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse); a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.y); d = Math.max(d, p.y); }
    const h = Math.max(b - a, d - c) / 2 * 1.17; cam.left = (a + b) / 2 - h; cam.right = (a + b) / 2 + h; cam.bottom = (c + d) / 2 - h; cam.top = (c + d) / 2 + h; cam.updateProjectionMatrix();
    const k = R.getClearAlpha(); R.setScissorTest(false); R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); const au = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; R.render(cn, cam); R.shadowMap.needsUpdate = au;
    const u = new Uint8Array(n * n * 4); R.readRenderTargetPixels(rt, 0, 0, n, n, u); R.setRenderTarget(null); R.setClearColor(this.fundo || 0, k); cn.remove(m);
    const cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d'), im = x.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = ((n - 1 - j) * n + i) * 4, w = (j * n + i) * 4, al = u[q + 3] / 255; for (let e = 0; e < 3; e++) { const v = al ? Math.min(1, u[q + e] / 255 / al) : 0; im.data[w + e] = 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); } im.data[w + 3] = u[q + 3]; }
        x.putImageData(im, 0, 0); return this.mini[id] = figurinha(cv, n);
  }
}
