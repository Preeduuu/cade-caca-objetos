// A fita da noite: escolhe os melhores momentos e filma tudo de novo pelos olhos de quem estava lá.
export class Fita {
  constructor(P) {
    this.P = P; const peso = [...P.momentos].sort((a, b) => b.peso - a.peso), esc = []; for (const m of peso) { if (esc.length >= 5) break; if (m.quem && P.gente[m.quem] && !esc.some((e) => Math.abs(e.t - m.t) < 5)) esc.push(m); } if (!esc.length && P.log.length > 30) esc.push({ t: P.log[Math.floor(P.log.length / 2)].t, quem: P.eu, tipo: 'nada' });
    this.cenas = esc.sort((a, b) => a.t - b.t).map((m) => ({ ...m, de: Math.max(P.log[0]?.t ?? 0, m.t - 3.4), ate: Math.min(P.log.at(-1)?.t ?? 0, m.t + 1.3) })).filter((c) => c.ate - c.de > 1); this.i = 0; this.t = this.cenas[0]?.de ?? 0; P.replay = true;
  }
  titulo() { const c = this.cenas[this.i]; if (!c) return ['', '']; const n = this.P.gente[c.quem]?.n ?? ''; return [n, { prova: 'achou uma prova', golpe: 'levou o primeiro golpe', pego: 'última gravação', monstro: 'filmou o monstro', susto: 'assombração' }[c.tipo] ?? 'aquela noite']; }
  // com ?volta a fita recomeça sozinha
  passo(dt) {
    const c = this.cenas[this.i], P = this.P, L = P.log; if (!c) return; this.t += dt; if (this.t > c.ate) { this.i = (this.i + 1) % this.cenas.length; this.t = this.cenas[this.i].de; this.nova = true; P.motor.u.falha.value = 1.4; if (this.i === 0) this.deuVolta = true; return this.passo(0); }
    let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m].t <= this.t) a = m; else b = m; } const A = L[a], B = L[b], k = Math.max(0, Math.min(1, (this.t - A.t) / Math.max(.01, B.t - A.t))); P.t += dt;
    for (const q in P.gente) { const g = P.gente[q], x = A.g[q], y = B.g[q]; if (!x || !y) continue; g.x = x[0] + (y[0] - x[0]) * k; g.z = x[1] + (y[1] - x[1]) * k; g.giro = x[2] + Math.atan2(Math.sin(y[2] - x[2]), Math.cos(y[2] - x[2])) * k; g.incl = x[3] + (y[3] - x[3]) * k; g.est = x[4]; g.esc = x[5]; g.grav = !!x[6]; g.caca = !!x[7]; g.lant = x[8]; g.corre = !!x[9]; g.sumida = x[10]; g.bat = 60; g.rola = 0; }
    const antes = P.mim; P.mim = P.gente[c.quem]; if (P.mim.papel !== 'm' && P.mim.est >= 2) P.mim.est = 1; for (const g of Object.values(P.gente)) { P.anima(g, dt); if (g === P.mim) g.boneco.raiz.visible = false; } P.cenario(dt); P.camera(dt); P.mim = antes; const u = P.motor.u; u.fita.value = 1; u.expo.value = Math.max(1.5, u.expo.value); u.grao.value = .13; if (c.tipo === 'golpe' || c.tipo === 'pego') { const d = this.t - c.t; if (d > 0 && d < .5) { u.falha.value = 1; P.motor.tremor = .8; } }
  }
  // Grava a fita inteira num vídeo para postar.
  async video(tela, aviso) {
    if (!tela.captureStream || !window.MediaRecorder) return null; const tipo = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)); if (!tipo) return null; const r = new MediaRecorder(tela.captureStream(30), { mimeType: tipo, videoBitsPerSecond: 5e6 }), p = []; r.ondataavailable = (e) => p.push(e.data); this.i = 0; this.t = this.cenas[0].de; this.deuVolta = false; r.start(500); const tot = this.cenas.reduce((a, c) => a + c.ate - c.de, 0); await new Promise((ok) => { const f = () => { let q = this.t - this.cenas[this.i].de; for (let k = 0; k < this.i; k++) q += this.cenas[k].ate - this.cenas[k].de; aviso(Math.min(1, q / tot)); this.deuVolta ? ok() : setTimeout(f, 200); }; f(); }); await new Promise((ok) => { r.onstop = ok; r.stop(); }); return new Blob(p, { type: tipo.split(';')[0] });
  }
}
