// Liga dois jogadores. Cada um só publica o PRÓPRIO estado e lê o do outro.
//
// Três caminhos com a mesma cara: { enviar(estado), aoMudar(fn), sair() }
//   Claude  - quando o jogo abre como artefato do Claude (os dois na mesma página)
//   Internet - no site próprio: servidores públicos repassam os recados (mqtt.js)
//   Abas    - duas abas do mesmo navegador, para testar (abrir com #teste)
import { Mqtt } from './mqtt.js';

const letras = 'abcdefghjkmnpqrstuvwxyz';
export const novoCodigo = () => Array.from({ length: 4 }, () => letras[Math.floor(Math.random() * letras.length)]).join('');
const limpar = (c) => c.toLowerCase().replace(/[^a-z]/g, '').slice(0, 4);

// Guarda o último estado do outro: quem começa a ouvir depois recebe na hora, sem perder o primeiro aviso.
function caixa() {
  let ouvir = null, ultimo = null;
  return { chegou: (d) => { ultimo = d; ouvir?.(d); }, aoMudar: (f) => { ouvir = f; if (ultimo) f(ultimo); } };
}
const erro = (codigo) => Object.assign(new Error(codigo), { codigo });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// Dentro do Claude os dois estão na mesma página. Cada um anuncia em que sala (código) está,
// e só dá atenção a quem anunciou o mesmo código.
async function pelaClaude(codigo) {
  if (!window.claude?.use) return null;
  const pagina = await Promise.race([window.claude.use('room'), dormir(25000).then(() => null)]);
  if (!pagina) throw erro('sem-sala');
  const c = caixa(); let falha = null;
  const parar = pagina.onPeers(({ peers }) => { const o = peers.find((p) => !p.sameTab && p.kind === 'viewer' && p.presence.sala === codigo && p.presence.jogo); c.chegou(o ? o.presence.jogo : null); }, (e) => { falha = e.code; c.chegou(null); });
  for (let k = 0; k < 100 && !pagina.connected() && !falha; k++) await dormir(200);
  if (falha || !pagina.connected()) { parar(); throw erro(falha ?? 'sem-conexao'); }
  return { enviar: (jogo) => pagina.presence({ sala: codigo, jogo }).catch(() => {}), aoMudar: c.aoMudar, sair: () => { parar(); pagina.presence({ sala: null, jogo: null }).catch(() => {}); } };
}

// Pela internet: três servidores públicos de recado (MQTT) ao mesmo tempo. Basta um funcionar.
// Ninguém guarda nada: o servidor só repassa o que chega para quem está ouvindo o mesmo código.
export const SERVIDORES = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const SILENCIO = 9000;                 // sem notícia por este tempo (ms) = o outro saiu
async function pelaInternet(codigo) {
  const eu = Math.random().toString(36).slice(2, 12), base = `lavou-ta-novo/v1/${codigo}/`, c = caixa();
  let ultimo = null, vez = 0, visto = 0, dele = null, dona = null, fechado = false;
  // as três cópias do mesmo recado chegam: vale só a mais nova
  const chegou = (topico, texto) => {
    const quem = topico.slice(base.length); if (quem === eu) return;
    let d; try { d = JSON.parse(texto); } catch { return; }
    if (!d || typeof d.v !== 'number' || (dona && dona !== quem && performance.now() - visto < SILENCIO)) return;   // sala é de dois
    if (dona !== quem) { dona = quem; dele = -1; }
    if (d.v <= dele) return; dele = d.v; visto = performance.now(); c.chegou(d.jogo ?? null); if (!d.jogo) dona = null;
  };
  const linhas = (window.SERVIDORES_TESTE ?? SERVIDORES).map((url) => new Mqtt(url, eu, base + '+', chegou));
  const mandar = () => { const t = JSON.stringify({ v: ++vez, jogo: ultimo }); for (const l of linhas) l.publicar(base + eu, t); };
  const sair = () => { if (fechado) return; ultimo = null; mandar(); fechado = true; clearInterval(pulso); setTimeout(() => linhas.forEach((l) => l.fechar()), 300); };
  // um sinal por segundo mantém a ligação viva e avisa quem acabou de entrar
  const pulso = setInterval(() => { if (ultimo) mandar(); if (dona && performance.now() - visto > SILENCIO) { dona = null; c.chegou(null); } }, 1000);
  for (let k = 0; k < 75 && !linhas.some((l) => l.pronto); k++) await dormir(200);
  if (!linhas.some((l) => l.pronto)) { sair(); throw erro('sem-conexao'); }
  return { enviar: (jogo) => { ultimo = jogo; mandar(); }, aoMudar: c.aoMudar, sair };
}

function pelasAbas(codigo) {
  const c = new BroadcastChannel('lavajato-' + codigo), eu = Math.random(); let ouvir = () => {}, ultimo = null;
  c.onmessage = ({ data }) => { if (data.oi) { if (ultimo) c.postMessage({ eu, jogo: ultimo }); return; } if (data.eu !== eu) ouvir(data.jogo); };
  c.postMessage({ oi: 1 });
  return { enviar: (jogo) => { ultimo = jogo; c.postMessage({ eu, jogo }); }, aoMudar: (f) => { ouvir = f; }, sair: () => { c.postMessage({ eu, jogo: null }); c.close(); } };
}

export async function conectar(codigoCru) {
  const codigo = limpar(codigoCru); if (codigo.length !== 4) throw new Error('codigo');
  if (location.hash === '#teste') return pelasAbas(codigo);
  return (await pelaClaude(codigo)) ?? pelaInternet(codigo);
}
