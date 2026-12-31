// Robôs: completam a partida quando faltam amigos. Usam as mesmas regras e a mesma velocidade de gente.
import { VITIMA, MONSTRO } from './config.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), R = Math.random;
function anda(P, e, dt, vel, raio) { // segue o caminho; devolve true quando chega
  const m = P.mapa; if (!e.rota?.length) return true; const [x, z] = e.rota[0], d = Math.hypot(x - e.x, z - e.z); if (d < .28) { e.rota.shift(); return !e.rota.length; }
  const g = Math.atan2(-(x - e.x), -(z - e.z)); let dg = Math.atan2(Math.sin(g - e.giro), Math.cos(g - e.giro)); e.giro += Math.max(-dt * 6.5, Math.min(dt * 6.5, dg)); const k = Math.abs(dg) > 1.3 ? .3 : 1; const ox = e.x, oz = e.z; e.x += (x - e.x) / d * vel * k * dt; e.z += (z - e.z) / d * vel * k * dt; m.empurra(e, raio); e.preso = Math.hypot(e.x - ox, e.z - oz) < vel * dt * .15 ? (e.preso ?? 0) + dt : 0; if (e.preso > .8) { e.preso = 0; e.rota = null; e.pensa = 0; } return false;
}
const vai = (P, e, x, z) => { e.rota = P.mapa.caminho(e.x, e.z, x, z); };

export function pensaMonstro(P, e, dt) {
  const c = e.c ??= { modo: 'ronda', lem: 0, revistou: -1, esp: 6 }; const nivel = P.cfg.nivel ?? 1; // 0 leve, 1 normal, 2 pesadelo
  if (P.t < P.vantagem) return; e.poderEsp = Math.max(0, (e.poderEsp ?? 14) - dt); e.lento = Math.max(0, (e.lento ?? 0) - dt); e.golpeEsp = Math.max(0, (e.golpeEsp ?? 0) - dt); if (e.sumida > 0) e.sumida -= dt;
  c.farta = Math.max(0, (c.farta ?? 0) - dt); let alvo = null, md = 99; if (!c.farta) for (const v of P.vivas()) { if (v.esc >= 0) continue; const d = dist(e, v), a = Math.atan2(-(v.x - e.x), -(v.z - e.z)) - e.giro, frente = Math.cos(a) > (c.modo === 'caca' ? -.5 : .35), vis = (v.lant > 0 ? 22 : v.corre ? 11 : 6.5) + nivel * 2; if (d < md && d < vis && (frente || d < 1.8) && P.mapa.ve(e.x, e.z, v.x, v.z)) { alvo = v; md = d; } }
  if (alvo) { if (c.modo !== 'caca') P.sustoVisto(e, alvo); c.modo = 'caca'; c.alvo = alvo; c.lem = 1.8 + nivel; c.x = alvo.x; c.z = alvo.z; c.quando = (c.quando ?? 0) - dt; if (c.quando <= 0 || !e.rota?.length) { c.quando = .35; vai(P, e, alvo.x, alvo.z); } }
  else if (c.modo === 'caca') { c.lem -= dt; if (!e.rota?.length) { // perdeu de vista: às vezes confere o armário mais próximo
      const i = P.armarios.findIndex((a, i) => Math.hypot(a.x - e.x, a.z - e.z) < 5 && i !== c.revistou); if (i >= 0 && R() < .3 + .2 * nivel) { c.modo = 'revista'; c.arm = i; c.revistou = i; vai(P, e, ...P.frente(P.armarios[i])); } else if (c.lem < 0) c.modo = 'ronda'; else vai(P, e, ...P.mapa.sorteiaPerto(e.x, e.z, 5)); } }
  const b = P.barulhoNovo; if (b && b.t > (c.ouviu ?? 0) && c.modo !== 'caca' && dist(e, b) < b.r) { c.ouviu = b.t; c.modo = 'investiga'; c.lem = 9; vai(P, e, b.x + (R() - .5) * 2, b.z + (R() - .5) * 2); }
  if (c.modo === 'revista' && !e.rota?.length) { P.emite('revista', { a: c.arm, por: e.k }); c.modo = 'ronda'; c.esp = 1.5; }
  if (c.modo === 'investiga' && !e.rota?.length) { c.lem -= dt * 3; e.giro += dt * 1.6; if (c.lem < 4) c.modo = 'ronda'; }
  if (c.modo === 'ronda' && !e.rota?.length) { c.esp -= dt; e.giro += Math.sin(P.t * 1.3) * dt; if (c.esp < 0) { c.esp = .6 + R() * 1.8; const l = P.provas.filter((p) => !p.feita), p = l[Math.floor(R() * l.length)]; const saida = P.saidaAberta && R() < .6 ? P.saida.s : null; if (saida) vai(P, e, saida[0], saida[1]); else if (p && R() < [.35, .5, .75][nivel]) vai(P, e, p.x, p.z); else vai(P, e, ...P.mapa.sorteiaLivre(R)); } }
  if (e.poderEsp <= 0 && ((c.modo === 'caca' && md > 5 && md < 13) || (c.modo === 'ronda' && R() < dt * .05))) P.poder(e);
  const vel = (c.modo === 'caca' ? MONSTRO.correr * [.72, .88, .98][nivel] : c.modo === 'investiga' ? MONSTRO.andar * 1.2 : MONSTRO.andar * .82) * (e.lento > 0 ? .3 : 1) * (e.sumida > 0 ? 1.4 : 1); anda(P, e, dt, vel, MONSTRO.raio); e.caca = c.modo === 'caca';
  if (alvo && md < MONSTRO.alcance * .92 && e.golpeEsp <= 0 && !(e.sumida > 0)) { P.golpeia(e, alvo); c.farta = [8, 3.2, 2][nivel]; c.modo = 'ronda'; e.rota = null; c.esp = 1.5; }
}

export function pensaVitima(P, e, dt) {
  const c = e.c ??= { modo: 'procura', esp: R() * 2, medo: 0 }, M = P.monstro; e.lant = Math.max(0, (e.lant ?? 0) - dt); e.boost = Math.max(0, (e.boost ?? 0) - dt); e.folego = Math.min(VITIMA.folego, (e.folego ?? VITIMA.folego) + (e.corre ? -dt : dt * VITIMA.recupera)); e.grav = false; e.bat = Math.max(0, e.bat - dt * VITIMA.bateriaParada);
  const d = dist(e, M), ve = d < 11 && !(M.sumida > 0) && P.mapa.ve(e.x, e.z, M.x, M.z);
  if (e.esc >= 0) { c.esp -= dt; if (c.esp < 0 && d > 6) { P.emite('esconde', { k: e.k, a: -1 }); } return; }
  if (ve && d < (M.caca ? 11 : 9)) { if (c.modo !== 'foge') { e.rota = null; if (R() < .35) P.emite('msg', { k: e.k, i: R() < .5 ? 1 : 2 }); if (e.bat >= VITIMA.lanternaMinima && d < 5) P.lanterna(e); } c.modo = 'foge'; c.medo = 4.5; }
  if (c.modo === 'foge') { c.medo -= dt; if (!e.rota?.length) { const i = d > 7 && !ve ? P.armarioLivre(e) : -1; if (i >= 0 && c.vai !== i) { c.vai = i; vai(P, e, ...P.frente(P.armarios[i])); } else if (i >= 0) { c.vai = -1; c.modo = 'procura'; c.esp = 7 + R() * 9; P.emite('esconde', { k: e.k, a: i }); return; } else { let m = null, q = -1; for (let k = 0; k < 10; k++) { const p = P.mapa.sorteiaLivre(R), f = Math.hypot(p[0] - M.x, p[1] - M.z) - Math.hypot(p[0] - e.x, p[1] - e.z) * .45; if (f > q) { q = f; m = p; } } if (m) vai(P, e, ...m); } } e.corre = e.folego > .2 && c.medo > 0; anda(P, e, dt, e.boost > 0 ? VITIMA.correr * 1.18 : e.corre ? VITIMA.correr * .96 : VITIMA.andar, VITIMA.raio); if (c.medo <= 0) { c.modo = 'procura'; e.rota = null; } return; }
  e.corre = false; if (P.saidaAberta) { if (!e.rota?.length || c.alvo !== 'saida') { c.alvo = 'saida'; const s = P.saida.s; vai(P, e, s[0], s[1]); e.rota.push(P.foraDaSaida()); } e.corre = e.folego > 1.2; anda(P, e, dt, e.corre ? VITIMA.correr * .95 : VITIMA.andar, VITIMA.raio); return; }
  if (e.bat < 25 && c.alvo !== 'pilha') { let q = null, m = 99; for (const p of P.pilhas) if (p.tem) { const k = dist(e, p); if (k < m) { m = k; q = p; } } if (q) { c.alvo = 'pilha'; c.p = null; vai(P, e, q.x, q.z); } }
  if (c.alvo === 'pilha') { if (anda(P, e, dt, VITIMA.andar, VITIMA.raio)) c.alvo = null; return; }
  if (!c.p || c.p.feita) { c.esp -= dt; if (c.esp > 0) { if (!e.rota?.length) vai(P, e, ...P.mapa.sorteiaPerto(e.x, e.z, 6)); anda(P, e, dt, VITIMA.andar * .8, VITIMA.raio); return; } c.esp = 5 + R() * 9; const l = P.provas.filter((p) => !p.feita).sort((a, b) => dist(e, a) + ((a.i * 7 + e.k.length * 3 + (e.av ?? 0) * 5) % 9) - dist(e, b) - ((b.i * 7 + e.k.length * 3 + (e.av ?? 0) * 5) % 9)); c.p = l[0]; c.film = 0; if (!c.p) return; const a = c.p.giro * Math.PI / 180, r = 1.9; const q = P.mapa.perto(c.p.x + Math.sin(a) * r, c.p.z + Math.cos(a) * r); vai(P, e, ...P.mapa.centro(q)); }
  if (anda(P, e, dt, VITIMA.andar * .92, VITIMA.raio)) { const p = c.p, g = Math.atan2(-(p.x - e.x), -(p.z - e.z)); e.giro += Math.atan2(Math.sin(g - e.giro), Math.cos(g - e.giro)) * Math.min(1, dt * 5); e.incl = -.1; if (dist(e, p) < 5.5 && e.bat > 1) { e.grav = true; e.bat = Math.max(0, e.bat - dt * VITIMA.bateriaFilmando); c.film += dt * .55; if (c.film > P.segFilma) { P.emite('prova', { i: p.i, por: e.k }); c.p = null; } } else c.p = null; }
}
