// Liga dois jogadores. Cada um só publica o PRÓPRIO estado e lê o do outro.
//
// Três caminhos com a mesma cara: { enviar(estado), aoMudar(fn), sair() }
//   Claude  - quando o jogo abre como artefato do Claude (os dois na mesma página)
//   Firebase - no site próprio: um banco de dados ao vivo passa o estado de um para o outro
//   Abas    - duas abas do mesmo navegador, para testar (abrir com #teste)
import { FIREBASE, VERSAO_SDK } from './config.js';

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

// Pela internet, usando o Firebase. Cada um escreve só na própria linha da sala e lê a do outro.
// A pessoa não precisa de conta: o login é anônimo. A linha some sozinha se o celular sumir.
const CDN = `https://www.gstatic.com/firebasejs/${VERSAO_SDK}/firebase-`;
const prazo = (p, ms) => Promise.race([p, dormir(ms).then(() => { throw erro('sem-conexao'); })]);
let banco = null;
async function ligarBanco() {
  if (banco) return banco;
  const [A, U, D] = await prazo(Promise.all(['app.js', 'auth.js', 'database.js'].map((m) => import(CDN + m))), 20000);
  const app = A.initializeApp(FIREBASE, 'lavou-ta-novo'), { user } = await prazo(U.signInAnonymously(U.getAuth(app)), 15000);
  return (banco = { D, db: D.getDatabase(app), uid: user.uid });
}
async function peloFirebase(codigo) {
  const { D, db, uid } = await ligarBanco(), c = caixa();
  // "lv" separa estas salas das do Cadê?, que moram no mesmo banco
  const sala = D.ref(db, `salas/duelo-lv${codigo}`), minha = D.push(sala); let ultimo = null, dele = null, negou = false;
  const escrever = () => D.set(minha, { u: uid, p: { jogo: JSON.stringify(ultimo) } });
  const parar = [
    D.onValue(sala, (s) => {
      const gente = {}; s.forEach((f) => { if (f.key !== minha.key) { try { gente[f.key] = JSON.parse(f.child('p/jogo').val()); } catch { /* linha estranha: ignora */ } } });
      if (!gente[dele]) dele = Object.keys(gente).find((k) => gente[k]) ?? null;      // sala é de dois: fica com o primeiro que chegou
      c.chegou(dele ? gente[dele] : null);
    }, () => { negou = true; }),
    // toda vez que a internet volta, refaz a própria linha
    D.onValue(D.ref(db, '.info/connected'), (s) => { if (s.val() === true) { D.onDisconnect(minha).remove().catch(() => {}); if (ultimo) escrever().catch(() => {}); } }),
  ];
  await prazo(D.get(sala), 12000).catch((e) => { parar.forEach((f) => f()); throw negou ? erro('sala-negada') : e; });
  return { enviar: (jogo) => { ultimo = jogo; escrever().catch(() => {}); }, aoMudar: c.aoMudar, sair: () => { parar.forEach((f) => f()); ultimo = null; D.remove(minha).catch(() => {}); } };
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
  return (await pelaClaude(codigo)) ?? peloFirebase(codigo);
}
