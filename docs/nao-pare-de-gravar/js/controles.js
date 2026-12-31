// Lê o jogador: giro do celular, dedo, teclado e mouse. Devolve sempre a mesma coisa: { x, y, giro, incl, corre }.
import * as T from 'three';
const Q = new T.Quaternion(), E = new T.Euler(), MEIO = new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), F = new T.Vector3(), EZ = new T.Vector3(0, 0, 1), QA = new T.Quaternion();
const rad = Math.PI / 180, volta = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Controles {
  constructor(area) {
    this.area = area; this.x = this.y = 0; this.giro = 0; this.incl = 0; this.rola = 0; this.sensor = 'nada'; this.usaSensor = true; this.tecla = {}; this.dedos = new Map(); this.sens = 1; this.ouvir();
  }
  // A tela pode estar virada por CSS (o monstro joga deitado mesmo com a rotação do celular travada).
  ponto(e) { const r = this.area.getBoundingClientRect(); return this.virada ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top]; }
  ouvir() {
    const a = this.area; a.addEventListener('pointerdown', (e) => { if (!this.ligado || e.target.closest('button,[data-ui]')) return; const [x, y] = this.ponto(e); a.setPointerCapture?.(e.pointerId); const w = this.virada ? a.clientHeight || innerHeight : a.clientWidth; const pad = this.pad && x < this.padZona.x && y > this.padZona.y; this.dedos.set(e.pointerId, { x, y, ox: x, oy: y, pad }); if (pad) { this.padDedo = e.pointerId; this.pad.mostra(x, y); } });
    a.addEventListener('pointermove', (e) => { const d = this.dedos.get(e.pointerId); if (!d) return; const [x, y] = this.ponto(e); if (d.pad) { let dx = (x - d.ox) / 46, dy = (y - d.oy) / 46; const n = Math.hypot(dx, dy); if (n > 1) { dx /= n; dy /= n; if (n > 1.5) { d.ox = x - dx * 46 * 1.5; d.oy = y - dy * 46 * 1.5; } } this.x = dx; this.y = dy; this.pad.mexe(d.ox, d.oy, dx, dy); } else { const k = .0062 * this.sens; this.giro = volta(this.giro - (x - d.x) * k); this.incl = Math.max(-1.25, Math.min(1.25, this.incl - (y - d.y) * k * .8)); } d.x = x; d.y = y; });
    const sai = (e) => { const d = this.dedos.get(e.pointerId); if (!d) return; this.dedos.delete(e.pointerId); if (d.pad) { this.x = this.y = 0; this.pad.some(); } }; for (const n of ['pointerup', 'pointercancel']) addEventListener(n, sai);
    addEventListener('keydown', (e) => { if (e.target.matches?.('input')) return; if (!e.repeat) this.aoTeclar?.(e.code, true); this.tecla[e.code] = true; if (this.ligado && /Arrow|Space/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', (e) => { this.tecla[e.code] = false; this.aoTeclar?.(e.code, false); }); addEventListener('blur', () => { this.tecla = {}; });
    this.aoGirar = (e) => { if (e.alpha == null && e.beta == null) return; this.sensor = 'vivo'; this.dado = e; };
  }
  async pedeSensor() { // o iPhone só pergunta depois de um toque
    try { if (window.claude?.use) { const p = await Promise.race([window.claude.use('permissions'), new Promise((r) => setTimeout(r, 2500))]); await p?.request?.(['motion']); } } catch { /* segue no dedo */ }
    try { const D = window.DeviceOrientationEvent; if (D?.requestPermission) { const r = await D.requestPermission(); if (r !== 'granted') { this.sensor = 'negado'; return false; } } } catch { this.sensor = 'negado'; return false; }
    addEventListener('deviceorientation', this.aoGirar); await new Promise((r) => { const t0 = performance.now(), f = () => this.sensor === 'vivo' || performance.now() - t0 > 1100 ? r() : setTimeout(f, 60); f(); }); if (this.sensor !== 'vivo') this.sensor = 'ausente'; return this.sensor === 'vivo';
  }
  le(dt) {
    const t = this.tecla; let x = this.x, y = this.y; if (t.KeyA || t.ArrowLeft) x = -1; if (t.KeyD || t.ArrowRight) x = 1; if (t.KeyW || t.ArrowUp) y = -1; if (t.KeyS || t.ArrowDown) y = 1; if (t.KeyQ) this.giro += dt * 2; if (t.KeyE) this.giro -= dt * 2;
    const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; }
    let giro = this.giro, incl = this.incl, rola = 0;
    if (this.usaSensor && this.sensor === 'vivo' && this.dado) { const d = this.dado; E.set((d.beta ?? 90) * rad, (d.alpha ?? 0) * rad, -(d.gamma ?? 0) * rad, 'YXZ'); Q.setFromEuler(E).multiply(MEIO); const an = this.anguloTela(); Q.multiply(QA.setFromAxisAngle(EZ, -an * rad)); if (this.an !== an) { if (this.an !== undefined) { this.giro = this.ultG ?? this.giro; this.incl = 0; } this.an = an; this.calib = true; }
      if (this.calib) { this.calib = false; F.set(0, 0, -1).applyQuaternion(Q); const p = Math.asin(Math.max(-1, Math.min(1, F.y))); F.set(1, 0, 0).applyQuaternion(Q); const tomba = Math.abs(p) > .6 || Math.abs(F.y) > .6; this.base = tomba ? Q.clone().invert() : null; this.gs = undefined; this.zero = undefined; }
      if (this.base) Q.premultiply(this.base); F.set(0, 0, -1).applyQuaternion(Q); const g = Math.atan2(-F.x, -F.z), i = Math.asin(Math.max(-1, Math.min(1, F.y))); if (this.gs === undefined || Math.abs(volta(g - this.gs)) > 1.2) { this.gs = g; this.is = i; } const k = Math.min(1, dt * 20); this.gs += volta(g - this.gs) * k; this.is += (i - this.is) * k; if (this.zero === undefined) this.zero = this.gs; giro = this.giro + (this.gs - this.zero); incl = this.is + this.incl; const U = F.set(1, 0, 0).applyQuaternion(Q); rola = Math.max(-.5, Math.min(.5, Math.asin(Math.max(-1, Math.min(1, U.y))))); }
    this.ultG = giro; return { x, y, giro: volta(giro), incl: Math.max(-1.35, Math.min(1.35, incl)), rola: rola * .6, corre: n > .93 && (Math.hypot(this.x, this.y) > .93 || !!t.ShiftLeft) };
  }
  // Para que lado a tela está virada: pelo sistema, ou por nós (virada).
  anguloTela() { return (screen.orientation?.angle ?? window.orientation ?? 0) + (this.virada ? 90 : 0); }
  // Quem joga largado na cama segura o celular apontando para o teto: a posição de agora passa a ser "olhando para a frente".
  calibra() { this.calib = true; this.incl = 0; }
  aponta(giro) { this.zero = this.gs; this.giro = giro; this.incl = 0; }
}
