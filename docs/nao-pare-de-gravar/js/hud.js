// Tudo o que aparece por cima da imagem durante a partida.
const $ = (i) => document.getElementById(i); const dois = (n) => String(Math.floor(n)).padStart(2, '0');
export class Hud {
  constructor(app) {
    this.app = app; this.h = $('hud'); const p = $('pad'); this.pad = { mostra: (x, y) => { p.style.left = x + 'px'; p.style.top = y + 'px'; p.classList.add('on'); p.lastElementChild.style.transform = ''; }, mexe: (x, y, dx, dy) => { p.style.left = x + 'px'; p.style.top = y + 'px'; p.lastElementChild.style.transform = `translate(${dx * 44}px,${dy * 44}px)`; p.classList.toggle('corre', Math.hypot(dx, dy) > .93); }, some: () => p.classList.remove('on', 'corre') };
    this.c = {};
  }
  modo(m) { this.m = m; this.h.hidden = m === 'fim' || m === 'nada'; this.h.className = m; this.mira(null); this.acao(null); $('fuga').hidden = true; $('frestas').classList.remove('on'); $('conversa').hidden = true; $('contagem').innerHTML = ''; $('b-pausa').hidden = false; if (m === 'nada') { $('notas').innerHTML = ''; this.legenda(''); $('aviso').classList.remove('on'); } }
  muda(id, v, f) { if (this.c[id] !== v) { this.c[id] = v; f(v); } }
  provas(n, meta) { const f = $('fitas'); if (f.children.length !== meta) f.innerHTML = '<i></i>'.repeat(meta); [...f.children].forEach((x, i) => x.classList.toggle('ok', i < n)); }
  aviso(t, s = 2.6) { const a = $('aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(this.ta); this.ta = setTimeout(() => a.classList.remove('on'), s * 1000); }
  legenda(t, s) { const a = $('legenda'); clearTimeout(this.tl); if (!t) { a.classList.remove('on'); return; } a.textContent = t; a.classList.add('on'); if (s) this.tl = setTimeout(() => a.classList.remove('on'), s * 1000); }
  mensagem(quem, texto, prova) { const n = document.createElement('div'); n.className = 'nota' + (prova ? ' prova' : ''); const b = document.createElement('b'); b.textContent = quem; n.append(b, texto); const l = $('notas'); l.append(n); while (l.children.length > 2) l.firstChild.remove(); setTimeout(() => n.classList.add('vai'), 3400); setTimeout(() => n.remove(), 3900); }
  mira(r, k = 0, ela = false, d = 0, longe = false) { const m = $('mira'); if (!r) { if (!m.hidden) m.hidden = true; return; } m.hidden = false; m.style.left = (r.x * .5 + .5) * 100 + '%'; m.style.top = (-r.y * .5 + .5) * 100 + '%'; m.style.setProperty('--k', Math.min(1, k)); this.muda('miracl', `mira${ela ? ' ela' : ''}${longe ? ' longe' : ''}`, (v) => { m.className = v; }); m.lastElementChild.textContent = longe ? 'chega mais perto' : k > 0 ? 'gravando' : ela ? '' : 'segura o botão'; }
  acao(t) { this.muda('acao', t, (v) => { const b = $('acao'); b.hidden = !v; if (v) b.textContent = v; }); }
  espera(s) { this.muda('esp', Math.ceil(s), (v) => { $('contagem').innerHTML = v > 0 ? `Eles estão se escondendo<b>${v}</b>` : ''; }); }
  abriu(monstro) { this.aviso(monstro ? 'A saída abriu. Não deixa ninguém passar.' : 'Uma porta abriu. Corre!', 4); this.saida = true; }
  cheia() { $('bat').classList.add('cheia'); setTimeout(() => $('bat').classList.remove('cheia'), 900); }
  garra() { const r = document.createElement('div'); r.className = 'risco'; this.h.append(r); setTimeout(() => r.remove(), 340); }
  poder(k) { this.muda('pod', Math.round(k * 40), (v) => $('b-poder').style.setProperty('--o', 126 * (1 - v / 40))); }
  golpe(k) { this.muda('gol', k >= 1, (v) => $('b-golpe').classList.toggle('gasta', !v)); }
  fantasma(e, perto, seg) { this.muda('en', Math.round(e), (v) => { $('energia').style.width = v + '%'; }); this.muda('gd', e >= 34, (v) => { $('g-derruba').disabled = !v; }); this.muda('gs', e >= 48 && perto, (v) => { $('g-susto').disabled = !v; }); this.muda('gp', seg, (v) => { $('g-puxa').disabled = !v; }); }
  passo(P) { // chamado a cada quadro
    const e = P.mim, r = Math.max(0, P.tempo - P.t); this.muda('rel', P.historia ? Math.floor(P.t) : Math.ceil(r), () => { const t = P.historia ? P.relogio() : r; $('relogio').textContent = P.historia ? t : `${dois(t / 60)}:${dois(t % 60)}`; });
    if (e.papel !== 'm') { this.muda('bat', Math.round(e.bat), (v) => { const b = $('bat'); b.firstElementChild.textContent = v; b.querySelector('i b').style.width = v + '%'; b.classList.toggle('baixa', v < 15); }); this.muda('gra', !!e.grav, (v) => this.h.classList.toggle('gravando', v)); this.muda('lan', e.bat >= 98.5, (v) => $('b-lanterna').classList.toggle('pronta', v)); this.muda('esc', e.esc >= 0, (v) => $('frestas').classList.toggle('on', v)); }
    if (P.saidaAberta && !P.historia && e.est < 2) { const f = $('fuga'), s = P.saida.s, dx = s[0] - e.x, dz = s[1] - e.z, d = Math.hypot(dx, dz); f.hidden = false; const a = Math.atan2(-dx, -dz) - e.giro; f.firstElementChild.style.transform = `rotate(${-a}rad)`; this.muda('dis', Math.round(d), (v) => { f.lastElementChild.textContent = `Saída a ${v} m`; }); }
  }
}
