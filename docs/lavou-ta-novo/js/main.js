// O maestro: carrega tudo, troca de tela e roda o laço do jogo. As regras moram nos outros arquivos.
import * as THREE from 'three';
import { CLIENTES, TAMANHOS, POMBO, PAGAMENTO } from './config.js';
import { carregarModelos } from './modelos.js';
import { montarCenario, montarLuz, Transito } from './cenario.js';
import { Carro } from './carro.js';
import { Elevador } from './elevador.js';
import { Mangueira } from './mangueira.js';
import { Turma } from './bonecos.js';
import { Partida } from './partida.js';
import { Duelo, DURACAO } from './duelo.js';
import { Turbo, Pombo, esconder, ACHADOS } from './surpresas.js';
import { CATALOGO, PADRAO, equipamento, tocar } from './loja.js';
import { desafioDoDia, hoje, PREMIO } from './desafio.js';
import { ControleToque } from './toque.js';
import { Sensor } from './sensor.js';
import { ControleAndar, temAndar } from './andar.js';
import { fotografar } from './vitrine.js';
import { Som } from './som.js';
import { abrir, gravar } from './salvar.js';
import { PARTES } from './sujeira.js';
import { tela } from './tela.js';

const { $ } = tela, dados = abrir(), som = new Som(), turbo = new Turbo(), turma = new Turma(), sensor = new Sensor();
const EMBAIXO = 5, PREPARO = 10.2 /* segundos entre os dois prontos e a largada */, TAM = new THREE.Vector2(), V = new THREE.Vector3();
// modo: menu | toque | andar
let modo = 'menu', partida = null, pausado = false, vez = 0, cliente = null, rival = null, ultimaCorrida = null;
let tamanho = 'medio', contaDica = 0, aceso = 0, perdidos = [], fotos = null, fotoAntes = null, contagem = 0, semente = 0, emDuelo = false, espera = 0;
let renderer, cena, camera, mundo, luz, cenario, carro, elevador, mangueira, pombo, transito, toque, andar;
let convite = /^#sala-([a-z]{4})$/.exec(location.hash)?.[1] ?? '';
const duelo = new Duelo(() => aoMudarDuelo());

/* ---------- começo ---------- */
async function iniciar() {
  const botao = document.querySelector('#aviso [data-ir="menu"]'); botao.disabled = true;
  const letras = Promise.all([document.fonts.load('40px Chango'), document.fonts.load('700 40px "Barlow Condensed"')]);
  await Promise.all([carregarModelos(), turma.carregar(), Promise.race([letras, new Promise((r) => setTimeout(r, 2500))])]);
  renderer = new THREE.WebGLRenderer({ canvas: $('jogo'), antialias: true, alpha: true });
  renderer.setPixelRatio(nitidez); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;                 // a sombra só é refeita quando algo grande se mexe
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05; renderer.xr.enabled = true;
  cena = new THREE.Scene(); cena.fog = new THREE.Fog('#ffd2a0', 16, 75); camera = new THREE.PerspectiveCamera(60, 1, 0.05, 150);
  mundo = new THREE.Group(); luz = montarLuz(); carro = new Carro(); cenario = montarCenario(carro.reflexo); elevador = new Elevador(carro); pombo = new Pombo(); transito = new Transito();
  fotos = fotografar(turma); cenario.add(turma.grupo, transito.grupo);
  mundo.add(cenario, carro.grupo, luz, elevador.fixo, pombo.grupo); cena.add(mundo); reflexoNaLata();
  mangueira = new Mangueira(cena, carro, som); mangueira.equipar(equipamento(dados.usa));
  toque = new ControleToque($('jogo'), camera, (mira) => !!mangueira.acerta(mira, camera) || pombo.naMira(mangueira.raio));
  andar = new ControleAndar(renderer, cena, mundo, ajustarEscala);
  proximoCarro(); ajustar(); addEventListener('resize', ajustar); ligarBotoes(); mostrarMenu();
  renderer.setAnimationLoop(quadro); botao.disabled = false; $('carregando').hidden = true;
  if (dados.sensor) sensor.ligar(false).then(mostrarSensor); else mostrarSensor();
  document.body.dataset.andar = (await temAndar()) ? 'sim' : 'nao';
}

// Uma "foto" do cenário vira o reflexo na lataria limpa.
function reflexoNaLata() {
  const gerador = new THREE.PMREMGenerator(renderer), foto = new THREE.Scene(); foto.add(cenario);
  foto.add(new THREE.HemisphereLight('#ffffff', '#c08a63', 2.6)); carro.material.envMap = gerador.fromScene(foto, 0.01, 0.1, 100).texture;
  carro.material.envMapIntensity = 0.75; mundo.add(cenario); gerador.dispose();
}
function ajustarEscala(e) { luz.userData.ajustar(e); cena.fog.near = 16 * e; cena.fog.far = 75 * e; elevador.altura = e < 1 ? 1.95 / e - 0.16 : 2.15; renderer.shadowMap.needsUpdate = true; }
function ajustar() {
  if (renderer.xr.isPresenting) return;
  const w = innerWidth, h = innerHeight; camera.aspect = w / h; camera.fov = w < h ? 60 : 46; camera.updateProjectionMatrix(); renderer.setSize(w, h, false);
}

/* ---------- andar com o celular ---------- */
function mostrarSensor() { tela.sensor(sensor.vivo); }
async function trocarSensor() {
  if (sensor.vivo) { sensor.desligar(); dados.sensor = false; gravar(dados); return mostrarSensor(); }
  dados.sensor = true; gravar(dados);                       // guarda antes: aceitar a permissão recarrega a página
  tela.recado('Ligando o sensor...'); const ok = await sensor.ligar(); mostrarSensor();
  if (ok) return tela.recado('Sensor ligado! Na corrida, anda em volta do carro', 3);
  dados.sensor = false; gravar(dados); tela.painelSensor();
}
// começa a contar o giro deste ponto: você na diagonal da frente do carro
function centralizar() { sensor.zerar(); toque.angulo = toque.anguloVisto = 0.75; }

/* ---------- menu, loja, álbum ---------- */
function mostrarMenu() {
  tela.dinheiro(dados.dinheiro); tela.menu(dados, desafioDoDia().texto, dados.desafio === hoje(), PREMIO);
  // o que dá pra comprar primeiro: mostra a meta sem esconder o preço
  const falta = Object.values(CATALOGO).flatMap((c) => c.itens).filter((i) => i.preco && !dados.tem.includes(i.id)).sort((a, b) => a.preco - b.preco)[0];
  tela.meta(falta, dados.dinheiro);
}
function mostrarLoja() {
  tela.dinheiro(dados.dinheiro);
  tela.loja(CATALOGO, dados, fotos, (tipo, id) => {
    const r = tocar(dados, tipo, id); if (r === 'falta') { som.nota(180, 0.2); return tela.recado('Ainda falta dinheiro'); }
    if (r === 'comprou') { som.moeda(); tela.recado('É seu!'); } else som.nota(660);
    gravar(dados); mangueira.equipar(equipamento(dados.usa)); mostrarLoja();
  });
}

/* ---------- uma lavagem ---------- */
function proximoCarro(sementeFixa) {
  if (sementeFixa) cliente = CLIENTES[sementeFixa % CLIENTES.length]; else cliente = CLIENTES[vez++ % CLIENTES.length];
  carro.trocar(cliente.modelo, sementeFixa); perdidos = esconder(carro.sujeira, sementeFixa);
  elevador.zerar(); elevador.atualizar(0); pombo.zerar(); turbo.zerar(); turma.chamar(cliente.quem); tela.cliente(cliente, vez, fotos[cliente.quem]); renderer.shadowMap.needsUpdate = true;
}
function comecar() {
  const recorde = dados.recordes[modo];
  toque.sensor = emDuelo ? sensor : null;                 // andar com o corpo só vale na disputa; sozinho é no dedo
  partida = new Partida(emDuelo ? { nome: duelo.outro?.nome ?? 'Amigo', vivo: () => duelo.outro?.feito ?? 0 } : rival ?? (recorde && { nome: 'Seu recorde', ...recorde }));
  fotoAntes = emDuelo ? null : retrato(); contaDica = 0; if (modo === 'toque') toque.ligado = true;
  tela.painel(null); tela.jogando(true); tela.placar(partida, emDuelo && duelo.modo === 'tempo' ? DURACAO : 0); tela.duelo(emDuelo ? duelo : null);
}
const outra = () => { proximoCarro(); comecar(); };

// Foto do carro sempre do mesmo ângulo, para o antes e depois. No AR não dá para tirar.
function retrato() {
  if (renderer.xr.isPresenting) return null;
  const guarda = [camera.position.clone(), camera.quaternion.clone(), elevador.sobe * elevador.altura, mangueira.mao.visible], c = document.createElement('canvas'), g = renderer.domElement;
  carro.elevar(0); carro.abrirCapo(0); mangueira.mao.visible = mangueira.agua.grupo.visible = false; carro.sujeira.atualizar(0);
  camera.position.set(4.4, 2.2, 5.6); camera.lookAt(0, 0.55, 0); renderer.render(cena, camera);
  const lado = Math.min(g.width, g.height * 0.6); c.width = 480; c.height = 300; c.getContext('2d').drawImage(g, (g.width - lado) / 2, (g.height - lado * 0.625) / 2, lado, lado * 0.625, 0, 0, 480, 300);
  camera.position.copy(guarda[0]); camera.quaternion.copy(guarda[1]); carro.elevar(guarda[2]); mangueira.mao.visible = guarda[3]; mangueira.agua.grupo.visible = true;
  return c.toDataURL('image/jpeg', 0.85);
}

function terminar() {
  mangueira.festejar(null, mundo.scale.x); som.buzina(); turma.comemorar(3); tremer([40, 60, 40]);
  if (emDuelo) return terminarNoDuelo();
  const r = partida.resultado(turbo.usos), anterior = dados.recordes[modo], recorde = !anterior || r.tempo < anterior.tempo, d = desafioDoDia();
  if (recorde) dados.recordes[modo] = { tempo: r.tempo, marcas: r.marcas };
  if (dados.desafio !== hoje() && d.feito(r)) { dados.desafio = hoje(); r.conta.push(['Desafio do dia', PREMIO]); r.pago += PREMIO; }
  for (const n of partida.achados) if (!dados.album.includes(n)) dados.album.push(n);
  dados.dinheiro += r.pago; dados.lavados++; gravar(dados); ultimaCorrida = r;
  const rivalDaVez = partida.rival, fotoDepois = fotoAntes && retrato();
  parar(); setTimeout(() => { if (modo !== 'menu') { som.moeda(); tela.fim(r, rivalDaVez, recorde, fotoAntes, fotoDepois); } }, 1300);
}
function parar() { tela.jogando(false); tela.dica(''); toque.ligado = false; toque.parar(); andar.apertando = false; }

function jogarNoToque() { modo = 'toque'; toque.ligado = true; centralizar(); tela.modo('toque'); comecar(); }
async function jogarAndando(depois = comecar) {
  try {
    await andar.entrar(tamanho, $('ui'), voltarMenu); andar.depois = depois;
    modo = 'andar'; tela.modo('andar'); $('posicionar-espaco').textContent = TAMANHOS[tamanho].espaco; tela.painel('posicionar');
  } catch (e) { andar.sair(); tela.recado(`O celular não abriu o modo andando (${e.name}). Dá pra jogar no toque.`, 4); }
}
function voltarMenu() {
  if (emDuelo || duelo.linha) { duelo.sair(); tela.codigo(''); emDuelo = false; contagem = 0; mangueira.equipar(equipamento(dados.usa)); proximoCarro(); }
  pausado = false; modo = 'menu'; partida = null; parar(); tela.modo('menu'); tela.painel('menu'); mostrarMenu(); elevador.zerar();
  mundo.position.set(0, 0, 0); mundo.quaternion.identity(); mundo.scale.setScalar(1); mundo.visible = cenario.visible = true; ajustarEscala(1); ajustar();
}

/* ---------- disputa ao vivo ---------- */
function aoMudarDuelo() {
  tela.sala(duelo);
  if (!duelo.outro && emDuelo) { tela.recado('Seu amigo saiu', 3); emDuelo = false; rival = null; voltarMenu(); return; }
  const s = duelo.largada(); if (s === null) return;
  semente = s; emDuelo = true; espera = 0; mangueira.equipar(equipamento(PADRAO));   // na disputa todo mundo usa o básico
  if (modo === 'menu') { modo = 'toque'; tela.modo('toque'); }
  proximoCarro(semente); partida = null; tela.painel(null); contagem = PREPARO; tela.recado('Vai pro teu lugar!', 3);
}
async function abrirSala(criando) {
  const nome = $('duelo-nome').value.trim(), m = document.querySelector('[name=formato]:checked').value; tela.conectando(true, '');
  try {
    const codigo = criando ? await duelo.abrir(nome, m) : await duelo.entrar($('duelo-codigo').value, nome); tela.conectando(false, ''); tela.codigo(codigo); tela.sala(duelo);
  } catch (e) {
    const porque = { codigo: 'O código tem 4 letras.', 'sem-sala': 'Dentro do Claude a disputa não conecta. Joga pelo site: https://preeduuu.github.io/cade-caca-objetos/lavou-ta-novo/', 'sem-conexao': 'A internet não respondeu a tempo. Tenta de novo.', not_granted: 'Dentro do Claude a disputa não conecta. Joga pelo site: https://preeduuu.github.io/cade-caca-objetos/lavou-ta-novo/', revoked: 'O acesso desta conta foi retirado.' };
    tela.conectando(false, porque[e.message] ?? `Não consegui ligar os dois celulares (${e.message}). Tenta de novo.`); duelo.sair();
  }
}
function terminarNoDuelo() {
  if (duelo.modo === 'tempo') { duelo.publicar({ carros: duelo.eu.carros + 1, feito: 0 }); espera = 1.4; tela.recado(`${duelo.eu.carros} na conta! Próximo!`); tela.duelo(duelo); }
  else duelo.publicar({ feito: 1, fim: partida.tempo });
}
function rodarDuelo(dt) {
  if (contagem > 0) {
    const antes = Math.ceil(contagem); contagem -= dt; const n = Math.ceil(contagem);
    tela.contagem(contagem > 0.2 ? String(Math.min(Math.floor(PREPARO), n)) : 'Já!'); if (n !== antes && n <= 3 || contagem <= 0) som.nota(contagem > 0 ? 440 : 880, 0.25);
    if (contagem <= 0) { contagem = 0; setTimeout(() => tela.contagem(''), 500); if (modo === 'toque') centralizar(); comecar(); partida.comecou = true; }
    return;
  }
  if (!emDuelo || !partida) return;
  if (espera > 0 && (espera -= dt) <= 0) { const t = partida.tempo; proximoCarro(semente + duelo.eu.carros); comecar(); partida.tempo = t; partida.comecou = true; }
  if (partida.acabou && duelo.modo === 'tempo') partida.tempo += dt;                   // o relógio da rodada não para entre um carro e outro
  if ((duelo.pausa = (duelo.pausa ?? 0) - dt) <= 0) { duelo.pausa = 0.2; if (!partida.acabou) duelo.publicar({ feito: partida.feito }); tela.duelo(duelo); }
  const q = duelo.placar(partida.tempo); if (q === null) return;
  const premio = q > 0 ? 60 : 25; dados.dinheiro += premio; gravar(dados); parar(); if (q > 0) turma.comemorar(4); som[q > 0 ? 'buzina' : 'moeda']();
  tela.fimDuelo(q, duelo, premio); emDuelo = false; partida = null;
}

/* ---------- botões ---------- */
function ligarBotoes() {
  const clique = (id, f) => { $(id).onclick = f; };
  document.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => {
    som.ligar(); som.tocarMusica(); let p = b.dataset.ir;
    if (p === 'loja') mostrarLoja(); if (p === 'album') tela.album(ACHADOS, dados.album); if (p === 'menu') mostrarMenu();
    // veio pelo convite: pula o menu e já deixa o código escrito
    if (convite && p === 'menu') { $('duelo-codigo').value = convite.toUpperCase(); convite = ''; tela.convidado(); p = 'duelo'; }
    tela.painel(p);
  }));
  document.querySelectorAll('[name=tamanho]').forEach((b) => b.addEventListener('change', () => { tamanho = b.value; }));
  clique('btn-toque', () => { som.ligar(); rival = null; jogarNoToque(); }); clique('btn-andar', () => { som.ligar(); rival = null; jogarAndando(); });
  clique('btn-girar', () => { andar.giro += Math.PI / 4; }); clique('btn-aqui', () => { if (andar.confirmar()) andar.depois(); });
  clique('btn-pausa', () => { if (emDuelo) return tela.recado('Disputa ao vivo não pausa'); pausado = true; toque.parar(); tela.painel('pausa'); }); clique('btn-voltar', () => { pausado = false; tela.painel(null); });
  document.querySelectorAll('.troca-sensor').forEach((b) => b.addEventListener('click', trocarSensor));
  clique('btn-som', () => { som.mudo(!som.calado); $('btn-som').textContent = som.calado ? 'Ligar o som' : 'Desligar o som'; });
  clique('btn-sair', () => { proximoCarro(); andar.ligado ? andar.sair() : voltarMenu(); });
  clique('btn-proximo', () => { rival = null; outra(); }); clique('btn-fim-menu', () => { proximoCarro(); andar.ligado ? andar.sair() : voltarMenu(); });
  clique('btn-passar', () => { rival = { nome: 'Seu amigo', tempo: ultimaCorrida.tempo, marcas: ultimaCorrida.marcas }; vez--; outra(); });
  clique('btn-achar', () => { aceso = 2.2; }); clique('btn-turbo', () => { if (turbo.ligar()) { tremer(60); som.nota(520, 0.3, 0.12, 'sawtooth'); } });
  clique('btn-elevador', () => { elevador.levantar(); som.nota(elevador.querSobe ? 220 : 165, 0.7, 0.07, 'sawtooth'); });
  clique('btn-capo', () => { if (elevador.querSobe) return tela.recado('Baixa o carro primeiro'); elevador.abrirCapo(); som.nota(140, 0.12, 0.2); if (elevador.querCapo) toque.verCapo(); });
  // manda o link que já abre na sala certa
  clique('btn-convite', async () => {
    const url = `${location.origin}${location.pathname}#sala-${$('codigo-grande').textContent.toLowerCase()}`;
    try { await navigator.share({ title: 'Lavou Tá Novo', text: 'Bora ver quem lava o carro mais rápido?', url }); }
    catch (e) { if (e.name !== 'AbortError') try { await navigator.clipboard.writeText(url); tela.recado('Link copiado! Manda pro amigo', 3); } catch { tela.recado('Passa o código de 4 letras pro amigo', 3); } }
  });
  clique('btn-criar', () => abrirSala(true)); clique('btn-entrar', () => abrirSala(false));
  clique('btn-pronto', () => { duelo.publicar({ pronto: !duelo.eu.pronto }); aoMudarDuelo(); });
  clique('btn-pronto-ar', () => jogarAndando(() => { tela.painel('duelo'); duelo.publicar({ pronto: true }); aoMudarDuelo(); }));
  clique('btn-sair-sala', () => { duelo.sair(); tela.codigo(''); tela.sala(duelo); }); clique('btn-revanche', () => { tela.painel('duelo'); tela.sala(duelo); }); clique('btn-duelo-menu', () => (andar.ligado ? andar.sair() : voltarMenu()));
  segurar('btn-esq', (s) => { toque.andar = s ? -1 : 0; }); segurar('btn-dir', (s) => { toque.andar = s ? 1 : 0; }); segurar('btn-espiar', (s) => { andar.espiar = s; }); segurar('btn-usar', (s) => { andar.apertando = s; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { toque.parar(); andar.apertando = false; som.agua(false); som.ctx?.suspend(); } else som.ctx?.resume(); });
}
function segurar(id, mudar) {
  const b = $(id); b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); mudar(true); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => mudar(false)); b.addEventListener('contextmenu', (e) => e.preventDefault());
}
const tremer = (padrao) => { try { navigator.vibrate?.(padrao); } catch { /* nem todo aparelho vibra */ } };

/* ---------- laço ---------- */
let antes = 0, media = 1 / 60, nitidez = Math.min(devicePixelRatio, 2);
// Celular sofrendo para acompanhar? Baixa a nitidez aos poucos em vez de travar.
function aliviar(dt) {
  if (renderer.xr.isPresenting || !partida) return; media += (dt - media) * 0.03;
  if (media > 1 / 38 && nitidez > 1) { nitidez = Math.max(1, nitidez - 0.25); media = 1 / 60; renderer.setPixelRatio(nitidez); ajustar(); }
}

function quadro(agora, xr) {
  const dt = Math.min(0.05, (agora - antes) / 1000 || 0); antes = agora; aliviar(dt); let aviso = {};
  if (modo === 'andar') { aviso = andar.atualizar(xr, camera); if (andar.fase === 'jogar') cenario.visible = !andar.mostrarSala; }
  else { if (modo === 'menu') toque.angulo += dt * 0.12; toque.atualizar(dt, elevador); }
  if (elevador.atualizar(pausado ? 0 : dt)) renderer.shadowMap.needsUpdate = true;
  turma.atualizar(dt); transito.atualizar(dt);

  const andando = modo === 'andar', escala = mundo.scale.x, ativo = !!partida && !partida.acabou && (modo === 'toque' || andar.fase === 'jogar') && !aviso.fora && !aviso.perdido && !pausado;
  const trabalho = mangueira.usar({ camera, mira: toque.mira, apertando: andando ? !!andar.apertando : toque.apertando, andando, escala, dt, ativo, alturaTela: renderer.getDrawingBufferSize(TAM).y, turbo: turbo.ligado, pombo });
  carro.atualizar(dt);
  // "Ver sujeira": acende em laranja e pisca devagar até apagar
  aceso = Math.max(0, aceso - dt); carro.realce.value = Math.min(1, aceso * 2) * (0.75 + 0.25 * Math.sin(agora * 0.012));
  if (ativo) lavar(dt, trabalho, escala);
  rodarDuelo(dt);
  if (partida && !partida.acabou && !pausado) mostrarDica(aviso, dt);
  if (andando && andar.fase === 'posicionar') guiarChao(aviso);
  tela.oficina(elevador, ativo && elevador.tCapo > 0.6 ? cliente.motor : null);
  renderer.render(cena, camera);
}

function lavar(dt, trabalho, escala) {
  turbo.passar(dt, trabalho); tela.turbo(turbo);
  const novas = partida.passar(dt, trabalho, () => carro.sujeira.progresso()) ?? [];
  for (const k of novas) { mangueira.festejar(k, escala); som.sino(partida.partes.filter((v) => v >= 1).length - 1); tela.pronta(); turma.comemorar(); tremer(25); }
  // objetos que estavam na lama
  for (const p of perdidos) if (!p.achado && carro.sujeira.limpo(p.n)) {
    p.achado = true; partida.achados.push(p.nome); som.moeda(); tela.recado(`Achou: ${p.nome}. +R$ ${PAGAMENTO.achado}`);
    const { pos } = carro.sujeira; for (let i = 0; i < 14; i++) mangueira.agua.brilhar(carro.grupo.localToWorld(V.set(pos[p.n * 3], pos[p.n * 3 + 1], pos[p.n * 3 + 2])), escala);
  }
  // o pombo
  if (partida.feito > POMBO.quando && elevador.tSobe === 0 && elevador.tCapo === 0) pombo.chamar(2.35);
  if (mangueira.pegouPombo && pombo.espantar()) { partida.espantou = true; som.nota(900, 0.2, 0.15, 'square'); tela.recado(`Espantou o pombo! +R$ ${PAGAMENTO.pombo}`); }
  if (pombo.atualizar(dt) === 'sujou') { carro.sujeira.manchar({ x: 0, y: 1.5, z: 0.1 }, POMBO.sujeira); som.nota(150, 0.25, 0.2); turma.reclamar(); tela.recado('O pombo sujou o teto!'); }
  tela.placar(partida, emDuelo && duelo.modo === 'tempo' ? DURACAO : 0);
  const l = mundo.worldToLocal(camera.getWorldPosition(V)); tela.onde(l.x, l.z, elevador.sobe > 0.6);
  if (partida.acabou) terminar();
}

function guiarChao(aviso) {
  $('btn-aqui').disabled = !andar.marca.visible || !andar.firme;
  $('posicionar-dica').textContent = aviso.perdido ? 'Move o celular devagar, com a luz acesa.' : andar.alto ? 'Isso aí tá alto. Aponta pro chão.' : !andar.achouChao ? 'Aponta pro chão e mexe devagar.' : !andar.firme ? 'Segura firme, medindo o chão...' : 'Tudo dentro da faixa amarela precisa estar livre.';
}
function mostrarDica(aviso, dt) {
  if (aviso.perdido) return tela.dica('Perdi o chão. Devagar, com mais luz.');
  if (aviso.chegando) return tela.dica('Entra na área e chega perto do carro');
  if (aviso.fora) return tela.dica('Você saiu da área. Volta pra perto do carro.');
  if (mangueira.longe) return tela.dica('Chega mais perto do carro');
  if (mangueira.noMotor) return tela.dica('Calma! Motor não se lava com pressão');
  if (pombo.grupo.visible && !pombo.soltou && !pombo.fugindo) return tela.dica('Olha o pombo! Joga água nele');
  if ((contaDica -= dt) > 0) return; contaDica = 1;
  if (!partida.comecou) return tela.dica(modo === 'andar' ? 'Aponta pro carro e segura o botão' : toque.sensor?.vivo ? 'Anda em volta e lava com o dedo' : 'Segura e arrasta o dedo no carro');
  const faltam = partida.partes.flatMap((v, k) => (v < 1 ? [k] : []));
  if (faltam.length === 1 && faltam[0] === EMBAIXO && !elevador.querSobe) return tela.dica('Só falta embaixo: levanta o carro');
  if (elevador.querSobe && faltam.length && !faltam.includes(EMBAIXO)) return tela.dica('Embaixo tá limpo. Baixa o carro');
  if (faltam.length <= 2) return tela.dica(`Falta ${faltam.map((k) => PARTES[k]).join(' e ')}`);
  if (turbo.carga >= 1 && !turbo.usos) return tela.dica('Turbo cheio! Aperta pra soltar');
  tela.dica(modo === 'andar' && partida.tempo < 25 ? (Math.floor(partida.tempo / 6) % 2 ? 'De perto o jato tira o encardido' : 'De longe o jato abre e pega mais lama') : '');
}

iniciar().catch((e) => { console.error(e); $('carregando').textContent = `Não carregou: ${e.message}`; });
// só para testes
window.jogo = { dados, sensor, duelo, turbo, get carro() { return carro; }, get toque() { return toque; }, get partida() { return partida; }, get andar() { return andar; }, get camera() { return camera; }, get mangueira() { return mangueira; }, get elevador() { return elevador; }, get pombo() { return pombo; } };
