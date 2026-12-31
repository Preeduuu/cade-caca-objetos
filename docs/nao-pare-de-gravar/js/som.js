// Som: efeitos com posição no espaço, ambiente em camadas e a trilha que muda com o perigo.
const NOMES = 'casco1 casco2 casco3 relincho1 relincho2 sino cascos_longe l_vento aviso aviso2 agua batida cai_livro cai_madeira cai_metal coracao cordas1 cordas2 corre_1 corre_2 corre_3 corrente criatura1 criatura2 criatura3 descarga desliga dor_ela dor_ele estatica falha gemido golpe grave grito_ela1 grito_ela2 grito_ele1 grito_ele2 impacto1 impacto2 impacto3 l_casa l_chuva l_lampada l_noite l_sussurro l_tensao liga m_caca m_fuga m_menu maca metal1 orgao osso pano papel passo_grama1 passo_grama2 passo_grama3 passo_grama4 passo_grama5 passo_madeira1 passo_madeira2 passo_madeira3 passo_madeira4 passo_madeira5 passo_pedra1 passo_pedra2 passo_pedra3 passo_pedra4 passo_pedra5 perde pilha porta_abre porta_fecha rangido1 rangido2 rangido3 relogio respira riso sobe sussurro toque tranca vaso vence volta vulto vulto2'.split(' ');
export class Som {
  constructor() { this.b = {}; this.camadas = {}; this.volume = 1; }
  async liga() { // só pode começar depois de um toque
    if (this.c) { this.c.resume(); return; }
    const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.geral = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; this.geral.connect(k); k.connect(c.destination); this.geral.gain.value = this.volume;
    // eco de casa vazia
    const n = c.sampleRate * 2.2, ir = c.createBuffer(2, n, c.sampleRate); for (let q = 0; q < 2; q++) { const d = ir.getChannelData(q); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * .35; d[i] = y * Math.exp(-i / n * 6.5); } } this.eco = c.createConvolver(); this.eco.buffer = ir; const e = c.createGain(); e.gain.value = .5; this.eco.connect(e); e.connect(this.geral);
    addEventListener('visibilitychange', () => document.hidden ? c.suspend() : c.resume()); c.resume();
    const primeiro = ['m_menu', 'l_noite', 'toque', 'volta']; for (const n of primeiro) this.pega(n); for (const n of NOMES) if (!primeiro.includes(n)) this.pega(n);
  }
  pega(n) { return this.b[n] ??= fetch(`som/${n}.mp3`).then((r) => r.arrayBuffer()).then((a) => new Promise((ok, ruim) => this.c.decodeAudioData(a, ok, ruim))).then((x) => (this.b[n] = x)).catch(() => null); }
  // toca um efeito. pos = {x,z} no mapa; sem pos = dentro da cabeça
  toca(n, { pos, v = 1, tom = 1, eco = .25, alcance = 16, quando = 0 } = {}) {
    if (!this.c) return null; const b = this.b[n]; if (!b || b.then) { if (!b) this.pega(n); return null; }
    if (pos && this.eu && Math.hypot(pos.x - this.eu.x, pos.z - this.eu.z) > alcance * 1.6) return null;
    const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = tom; g.gain.value = v; s.connect(g); let f = g;
    if (pos) { const p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'linear'; p.refDistance = 1; p.maxDistance = alcance; p.positionX ? (p.positionX.value = pos.x, p.positionY.value = Number.isFinite(pos.y) ? pos.y : 1, p.positionZ.value = pos.z) : p.setPosition(pos.x, 1, pos.z); g.connect(p); f = p; }
    f.connect(this.geral); if (eco) { const e = c.createGain(); e.gain.value = eco; f.connect(e); e.connect(this.eco); } s.start(c.currentTime + quando); return { pare: (t = .2) => { try { g.gain.setTargetAtTime(0, c.currentTime, t / 3); s.stop(c.currentTime + t * 2); } catch { /* já parou */ } } };
  }
  // Susto alto: vários gritos ao mesmo tempo, por um caminho que não passa pelo compressor. O tanh impede de estourar o fone.
  susto(forca = 1) {
    if (!this.c) return; const c = this.c, t = c.currentTime, w = c.createWaveShaper(), e = c.createGain(), s = c.createGain(), k = new Float32Array(2049); for (let i = 0; i < 2049; i++) k[i] = Math.tanh((i / 1024 - 1) * 3.2); w.curve = k; e.gain.value = 1.5 * forca; e.connect(w); w.connect(s); s.connect(c.destination); const v = Math.min(1, this.geral.gain.value) * .92; s.gain.setValueAtTime(v, t); s.gain.setValueAtTime(v, t + .75); s.gain.exponentialRampToValueAtTime(.001, t + 1.7);
    const sorte = (a) => a[Math.floor(Math.random() * a.length)]; for (const [n, g, tom] of [[sorte(['grito_ela1', 'grito_ela2']), 1.2, .82 + Math.random() * .1], [sorte(['grito_ela1', 'grito_ela2']), .9, 1.28 + Math.random() * .15], [sorte(['criatura1', 'criatura2', 'criatura3']), 1.2, .9], ['cordas2', 1, 1.12], [sorte(['impacto1', 'impacto2']), 1.3, 1], ['metal1', .7, 1.5]]) { const b = this.b[n]; if (!b || b.then) { if (!b) this.pega(n); continue; } const q = c.createBufferSource(), a = c.createGain(); q.buffer = b; q.playbackRate.value = tom; a.gain.value = g; q.connect(a); a.connect(e); q.start(t); }
    const g = this.geral.gain, volta = g.value; if (g.setTargetAtTime) { g.setValueAtTime(volta, t); g.linearRampToValueAtTime(volta * .25, t + .03); g.setValueAtTime(volta * .25, t + 1); g.linearRampToValueAtTime(volta, t + 1.8); } // o resto abaixa para o grito sobrar
  }
  camada(n, v, t = 1.2) { // sons que ficam rodando (ambiente e música)
    if (!this.c) return; let k = this.camadas[n]; if (!k) { if (v <= 0) return; const b = this.b[n]; if (!b || b.then) { this.pega(n); return; } const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; s.loop = true; s.loopStart = .03; s.loopEnd = b.duration - .03; g.gain.value = 0; s.connect(g); g.connect(this.geral); s.start(); k = this.camadas[n] = { s, g, v: 0 }; }
    if (Math.abs(k.v - v) < .004) return; k.v = v; k.g.gain.setTargetAtTime(v, this.c.currentTime, t / 3);
  }
  silencio(t = .8) { for (const n in this.camadas) this.camada(n, 0, t); }
  ouve(x, z, giro) { if (!this.c) return; this.eu = { x, z }; const l = this.c.listener, fx = -Math.sin(giro), fz = -Math.cos(giro); if (l.positionX) { l.positionX.value = x; l.positionY.value = 1; l.positionZ.value = z; l.forwardX.value = fx; l.forwardY.value = 0; l.forwardZ.value = fz; l.upY.value = 1; l.upX.value = l.upZ.value = 0; } else { l.setPosition(x, 1, z); l.setOrientation(fx, 0, fz, 0, 1, 0); } }
  passo(piso, pos, corre) { const t = piso === 'grama' || piso === 'chao' ? 'grama' : piso === 'tabua' || piso === 'parquet' ? 'madeira' : 'pedra'; this.toca(`passo_${t}${1 + Math.floor(Math.random() * 5)}`, { pos, v: corre ? .8 : .38, tom: .92 + Math.random() * .16, alcance: corre ? 15 : 7, eco: .3 }); }
}
