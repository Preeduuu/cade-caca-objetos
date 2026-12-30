// Música, fundo do lugar e efeitos. Cada mapa tem duas trilhas: audio/<mapa>2.mp3 (gravada, do FreePD) e audio/<mapa>.mp3 (a original do jogo).
// O fundo (mar, vento, feira) fica em audio/fundo_<mapa>.mp3 e todos os efeitos moram num arquivo só, audio/efeitos.mp3.
import { guarda } from './util.js';

const DURACAO = { nova: {"vila": 59.0769, "praia": 88.7861, "fazenda": 64.0002, "casarao": 72.0187, "castelo": 63.1579, "assombrado": 69.8182, "marte": 68.5714}, original: {"vila": 51.8919, "praia": 64.0, "fazenda": 60.9524, "casarao": 60.9524, "castelo": 54.3396, "assombrado": 61.9355, "marte": 66.2069} }, FUNDO = 13, MARGEM = .5; // segundos de cada trilha; a margem no começo e no fim deixa a volta sem emenda
const TAB = {"achou1":[0.5,1.0],"achou2":[1.58,1.0],"achou3":[2.66,1.0],"achou4":[3.74,1.0],"achou5":[4.82,1.0],"achou6":[5.9,1.0],"achou7":[6.98,1.0],"achou8":[8.06,1.0],"toque":[9.14,0.04],"erro":[9.2604,0.5],"moeda":[9.8404,0.319],"conta":[10.2396,0.35],"vai":[10.6696,1.0],"pressa":[11.7496,0.153],"dica":[11.9826,1.7],"novo":[13.7626,0.95],"vitoria":[14.7926,3.9],"derrota":[18.7726,2.3],"nivel":[21.1526,2.1],"compra":[23.3326,1.319],"pulo1":[24.732,0.796],"pulo2":[25.6076,0.804],"pulo3":[26.4921,0.616],"queda1":[27.188,0.75],"queda2":[28.018,0.75],"queda3":[28.848,0.75],"splash1":[29.678,0.689],"splash2":[30.4471,0.599],"splash3":[31.1264,1.6],"nada1":[32.8064,0.928],"buzina1":[33.8145,0.44],"buzina2":[34.3347,0.703],"buzina3":[35.1175,1.197],"grito1":[36.3942,0.604],"grito2":[37.0778,0.648],"grito3":[37.8056,1.3],"corre":[39.1856,1.6],"desiste":[40.8656,0.571],"bicho1":[41.5163,0.286],"bicho2":[41.8822,0.271],"bicho3":[42.2329,0.899],"bicho4":[43.2118,1.726],"bicho5":[45.0176,0.25],"bicho6":[45.3478,0.919],"bicho7":[46.3463,2.6],"bicho8":[49.0263,1.324],"bicho9":[50.4301,1.052],"bicho10":[51.5617,2.214],"bicho11":[53.8559,1.916],"bicho12":[55.8515,1.294],"bicho13":[57.2252,0.845],"bicho14":[58.1505,1.346],"bicho15":[59.5767,0.25],"bicho16":[59.907,1.461],"bicho17":[61.4482,1.151],"bicho18":[62.6795,0.821],"bicho19":[63.5807,1.347],"bicho20":[65.0074,2.6],"bicho21":[67.6874,1.389],"bicho22":[69.1563,0.829],"bicho23":[70.0653,0.947],"bicho24":[71.0919,0.186],"bicho25":[71.3579,0.546],"bicho26":[71.9837,0.598],"bicho27":[72.6617,2.6],"bicho28":[75.3417,2.6],"bicho29":[78.0217,1.524],"et1":[79.6253,0.953],"et2":[80.658,0.956],"et3":[81.6939,1.6]}; // efeito: [onde começa, quanto dura]
const BICHOS = {"vila":["bicho1","bicho2","bicho3","bicho4","bicho5","bicho6"],"praia":["bicho7","bicho8","bicho9","bicho10"],"fazenda":["bicho11","bicho12","bicho13","bicho14","bicho15","bicho16","bicho17"],"casarao":["bicho18","bicho19","bicho20","bicho21","bicho22"],"castelo":["bicho16","bicho23","bicho24","bicho25","bicho26"],"assombrado":["bicho27","bicho28","bicho25","bicho18","bicho29"],"marte":["et1","et2","et3"]}; // sons soltos que aparecem de vez em quando em cada mapa
const VARIA = { pulo: 3, queda: 3, splash: 3, buzina: 3, grito: 3 }; // efeitos com mais de uma gravação: sorteia uma a cada vez
export const cfg = { trilha: guarda.le('trilha', 'nova'), som: guarda.le('som', true), musica: guarda.le('musica', true) };
const VOL = .42, prontas = {}; let ac, mestre, mus, amb, fun = null, proxBicho = 0, filtro, fx = null, acerto = 0, tema = null, atual = null, ritmo = 1, abafa = false; const ultimo = {};

const baixa = async n => { const r = await fetch('audio/' + n + '.mp3'); if (!r.ok) throw new Error(n); const b = await r.arrayBuffer(); return new Promise((ok, no) => ac.decodeAudioData(b, ok, no)); }; // com retorno: Safari antigo não devolve promessa

export function acorda() { // o navegador só libera áudio depois do primeiro toque
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    mestre = ac.createGain(); mestre.gain.value = .9; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .18; mestre.connect(lim); lim.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = cfg.musica ? VOL : 0; filtro = ac.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 18000; filtro.Q.value = .4; mus.connect(filtro); amb = ac.createGain(); amb.gain.value = cfg.som ? 1 : 0; amb.connect(filtro); filtro.connect(lim);
    baixa('efeitos').then(b => { const d = b.getChannelData(0); let i = 0; const m = Math.min(d.length, b.sampleRate * .4); while (i < m && Math.abs(d[i]) < .3) i++; acerto = i < m ? i / b.sampleRate - .1 : 0; fx = b; }).catch(() => {}); // acha o estalo do início e corrige o atraso do MP3
    if (tema) { comecaTema(); comecaFundo(); } setInterval(bicho, 1500);
  }
  if (ac.state !== 'running' && !document.hidden) ac.resume().catch?.(() => {});
}
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

/* ---------- Música ---------- */
export function musica(nome, vel = 1) { // troca de trilha com passagem suave; no Caos a mesma música toca mais rápida
  ritmo = vel; if (nome === tema) { if (atual) atual.f.playbackRate.setTargetAtTime(vel, ac.currentTime, .25); return; } tema = nome; if (ac) { comecaTema(); comecaFundo(); }
}
async function comecaTema() {
  const n = tema && tema + (cfg.trilha === 'nova' ? '2' : ''), dur = DURACAO[cfg.trilha]?.[tema]; if (!cfg.musica || !dur) return para(); let b; try { b = await (prontas[n] ||= baixa(n)); } catch { delete prontas[n]; return; }
  for (const k of Object.keys(prontas)) if (k !== n) delete prontas[k]; // só uma trilha na memória
  if (n !== tema + (cfg.trilha === 'nova' ? '2' : '') || !cfg.musica || atual?.n === n) return; para();
  const f = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; f.buffer = b; f.loop = true; f.loopStart = MARGEM; f.loopEnd = MARGEM + dur; f.playbackRate.value = ritmo; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.1); f.connect(g); g.connect(mus); f.start(0, MARGEM); atual = { n, f, g };
}
async function comecaFundo() { // som do lugar: mar, vento, gente falando
  const n = tema; if (fun?.n === n) return; if (fun) { const { f, g } = fun; g.gain.setTargetAtTime(0, ac.currentTime, .3); f.stop(ac.currentTime + 1.6); fun = null; } let b; try { b = await baixa('fundo_' + n); } catch { return; } if (n !== tema || fun) return;
  const f = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; f.buffer = b; f.loop = true; f.loopStart = MARGEM; f.loopEnd = MARGEM + FUNDO; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.5); f.connect(g); g.connect(amb); f.start(0, MARGEM); fun = { n, f, g }; proxBicho = t + 4;
}
function bicho() { if (!ac || ac.state !== 'running' || document.hidden || abafa || !tema || ac.currentTime < proxBicho) return; proxBicho = ac.currentTime + 9 + Math.random() * 13; const L = BICHOS[tema]; if (L?.length) solta(L[(Math.random() * L.length) | 0], .3 + Math.random() * .2, .94 + Math.random() * .12, Math.random() * 1.4 - .7); }
function para() { if (!atual) return; const { f, g } = atual, t = ac.currentTime; atual = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .25); f.stop(t + 1.4); }
export function abafar(sim) { if (abafa === sim) return; abafa = sim; if (ac) filtro.frequency.setTargetAtTime(sim ? 620 : 18000, ac.currentTime, sim ? .12 : .25); } // pausa: a música fica "atrás da parede"
function abaixa(s) { if (!ac || !cfg.musica) return; const g = mus.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(VOL * .25, t, .06); g.setTargetAtTime(VOL, t + s, .5); } // dá espaço para a fanfarra

export function trocaTrilha() { cfg.trilha = cfg.trilha === 'nova' ? 'original' : 'nova'; guarda.grava('trilha', cfg.trilha); if (!cfg.musica) troca('musica'); else if (ac) comecaTema(); }
export function troca(k) { cfg[k] = !cfg[k]; guarda.grava(k, cfg[k]); if (ac && k === 'som') amb.gain.setTargetAtTime(cfg.som ? 1 : 0, ac.currentTime, .1); if (ac && k === 'musica') { mus.gain.cancelScheduledValues(ac.currentTime); mus.gain.setTargetAtTime(cfg.musica ? VOL : 0, ac.currentTime, .15); cfg.musica ? comecaTema() : para(); } }

/* ---------- Efeitos ---------- */
function solta(n, vol = 1, vel = 1, lado = 0) {
  if (VARIA[n]) n += 1 + ((Math.random() * VARIA[n]) | 0);
  if (!ac || !fx || !cfg.som || ac.state !== 'running' || !TAB[n]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = fx; s.playbackRate.value = vel; g.gain.value = vol; s.connect(g);
  if (lado && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, lado)); g.connect(p); p.connect(mestre); } else g.connect(mestre); s.start(0, Math.max(0, TAB[n][0] + acerto), TAB[n][1]);
}
export function som(n, x) {
  if (n === 'achou') return solta('achou' + Math.max(1, Math.min(8, x || 1))); if (n === 'vitoria') abaixa(2.3); if (n === 'derrota') abaixa(1.8); if (n === 'nivel') abaixa(1.5);
  solta(n, 1, n === 'toque' || n === 'erro' ? .96 + Math.random() * .08 : 1);
}
// Som que acontece em algum lugar do mapa: mais baixo longe do centro da tela, e nunca vira metralhadora.
const ESPERA = { pulo: .3, queda: .35, splash: .35, buzina: 2.6, grito: 1.1, desiste: 1.6 };
export function somNoMapa(n, perto, lado) { if (!ac || perto <= .04) return; const t = ac.currentTime; if (t - (ultimo[n] ?? -9) < (ESPERA[n] || .3)) return; ultimo[n] = t; solta(n, perto * .8, .88 + Math.random() * .26, lado); }
export const vibra = p => { if (cfg.som) try { navigator.vibrate?.(p); } catch {} };
export const estadoSom = () => ({ fx: !!fx, acerto, tocando: atual?.n, fundo: fun?.n, vel: atual?.f.playbackRate.value, ac: ac?.state }); // para testes
