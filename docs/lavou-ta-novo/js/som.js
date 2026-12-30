// Sons feitos na hora, sem arquivo de áudio.
const DURACAO_MUSICA = 68.5714;
export class Som {
  ligar() {
    if (this.ctx) return void this.ctx.resume();
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = (this.ctx = new C()); this.saida = c.createGain(); this.saida.gain.value = this.calado ? 0 : 1; this.saida.connect(c.destination);
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const canal = (tipo, freq) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; f.type = tipo; f.frequency.value = freq; g.gain.value = 0; s.connect(f).connect(g).connect(this.saida); s.start(); return g.gain; };
    this.gAgua = canal('bandpass', 2600);
  }
  #vol(g, v) { g?.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  agua(l) { this.#vol(this.gAgua, l ? 0.16 : 0); }
  // música em laço, sem emenda; toca baixinho para a água aparecer
  async tocarMusica() {
    if (!this.ctx || this.musica) return; this.musica = this.ctx.createGain(); this.musica.gain.value = 0.42; this.musica.connect(this.saida);
    try {
      const b = await this.ctx.decodeAudioData(await (await fetch('som/musica.mp3')).arrayBuffer()), f = this.ctx.createBufferSource();
      f.buffer = b; f.loop = true; f.loopStart = 0.05; f.loopEnd = Math.min(b.duration, 0.05 + DURACAO_MUSICA); f.connect(this.musica); f.start();
    } catch { /* sem música o jogo continua */ }
  }
  nota(freq, dur = 0.12, vol = 0.12, tipo = 'triangle') { if (!this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.value = freq; g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur); o.connect(g).connect(this.saida); o.start(); o.stop(c.currentTime + dur + 0.02); }
  moeda() { this.nota(988, 0.1); setTimeout(() => this.nota(1319, 0.35), 80); }
  // sininho de parte pronta; sobe um tom a cada parte
  sino(vez) {
    if (!this.ctx) return; const c = this.ctx, base = 660 * 2 ** ([0, 2, 4, 7, 9, 12, 14][vez] / 12);
    for (const [f, v, t] of [[base, 0.16, 0], [base * 1.5, 0.1, 0.09], [base * 2, 0.06, 0.18]]) {
      const o = c.createOscillator(), g = c.createGain(), i = c.currentTime + t; o.frequency.value = f;
      g.gain.setValueAtTime(0, i); g.gain.linearRampToValueAtTime(v, i + 0.01); g.gain.exponentialRampToValueAtTime(0.001, i + 0.7);
      o.connect(g).connect(this.saida); o.start(i); o.stop(i + 0.75);
    }
  }
  mudo(sim) { this.calado = sim; if (this.saida) this.saida.gain.value = sim ? 0 : 1; }
  // buzina de agradecimento
  buzina() {
    if (!this.ctx) return; const c = this.ctx;
    for (const t of [0, 0.22]) for (const f of [392, 494]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.13, c.currentTime + t); g.gain.setTargetAtTime(0, c.currentTime + t + 0.12, 0.02); o.connect(g).connect(this.saida); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.3); }
  }
}
