// Tudo que é HTML: painéis, placar, loja e álbum. Não sabe nada de 3D.
import { relogio } from './partida.js';
const $ = (id) => document.getElementById(id);
// cria um elemento com texto puro (nome de jogador nunca vira código)
const el = (tag, classe, texto) => { const e = document.createElement(tag); if (classe) e.className = classe; if (texto !== undefined) e.textContent = texto; return e; };
const mostrar = (id, sim) => $(id).toggleAttribute('hidden', !sim);
let some = 0;

export const tela = {
  $,
  painel(nome) { for (const p of document.querySelectorAll('.painel')) p.hidden = p.id !== nome; document.body.dataset.painel = nome || ''; if (nome) $(nome).scrollTop = 0; },
  jogando(sim) { for (const id of ['placar', 'mapa', 'controles', 'acoes']) mostrar(id, sim); if (!sim) { mostrar('placar-duelo', false); mostrar('laudo', false); } },
  modo(m) { document.body.dataset.modo = m; },
  dica(texto) { if (this.ultima === texto) return; this.ultima = texto; $('dica').textContent = texto; mostrar('dica', !!texto); },
  recado(texto, segundos = 2) { const r = $('recado'); r.textContent = texto; r.hidden = false; r.classList.remove('entra'); void r.offsetWidth; r.classList.add('entra'); clearTimeout(some); some = setTimeout(() => { r.hidden = true; }, segundos * 1000); },
  sensor(ligado) { document.body.dataset.sensor = ligado ? 'sim' : 'nao'; for (const b of document.querySelectorAll('.troca-sensor')) { b.setAttribute('aria-pressed', ligado); b.lastElementChild.textContent = ligado ? 'Ligado' : 'Desligado'; } },
  // o sensor não respondeu: explica onde funciona
  painelSensor() { this.volta = document.body.dataset.painel || 'menu'; this.painel('sem-sensor'); $('btn-sem-sensor').onclick = () => this.painel(this.volta); },
  contagem(texto) { const c = $('contagem'); if (c.textContent !== texto) { c.textContent = texto; c.classList.remove('entra'); void c.offsetWidth; c.classList.add('entra'); } c.hidden = !texto; },

  // limite > 0: relógio de contagem regressiva
  placar(partida, limite) {
    $('tempo').textContent = relogio(limite ? Math.max(0, limite - partida.tempo) : partida.tempo); $('pista').style.setProperty('--voce', partida.feito);
    mostrar('carro-rival', !!partida.rival); $('nome-rival').textContent = partida.rival?.nome ?? ''; if (partida.rival) $('pista').style.setProperty('--rival', partida.progressoRival());
    partida.partes.forEach((v, k) => { const p = $(`parte-${k}`); p.style.setProperty('--limpo', `${v * 100}%`); p.classList.toggle('pronta', v >= 1); });
  },
  pronta() { const m = $('mapa'); m.classList.remove('pulo'); void m.getBoundingClientRect(); m.classList.add('pulo'); },
  // bolinha que mostra de que lado do carro você está
  onde(x, z, embaixo) { const a = Math.atan2(x, z), k = embaixo ? 0.3 : 1; $('voce').setAttribute('transform', `translate(${40 - Math.sin(a) * 32 * k} ${62 - Math.cos(a) * 54 * k})`); },
  turbo(t) { const b = $('btn-turbo'); b.style.setProperty('--carga', t.ligado ? t.resta / 4 : t.carga); b.classList.toggle('cheio', t.carga >= 1); b.classList.toggle('ligado', t.ligado); },
  oficina(e, motor) {
    $('btn-elevador').lastElementChild.textContent = e.querSobe ? 'Baixar' : 'Levantar'; $('btn-capo').lastElementChild.textContent = e.querCapo ? 'Fechar' : 'Capô';
    if (this.motor === motor) return; this.motor = motor; mostrar('laudo', !!motor); if (!motor) return;
    $('laudo').replaceChildren(el('b', '', 'Como tá o motor'), ...[['Óleo', motor.oleo], ['Água', motor.agua], ['Bateria', motor.bateria]].map(([n, v]) => { const l = el('span', v === 'ok' ? 'bom' : 'ruim', n); l.append(el('i', '', v)); return l; }));
  },

  cliente(c, numero, foto) { $('cliente-nome').textContent = c.nome; $('cliente-fala').textContent = c.pedido; $('comanda-numero').textContent = String(Math.max(1, numero)).padStart(3, '0'); $('cliente-foto').src = foto; },
  dinheiro(v) { for (const e of document.querySelectorAll('.dinheiro')) e.textContent = `R$ ${v}`; },
  menu(dados, desafio, feito, premio) { $('desafio-texto').textContent = feito ? 'Feito! Amanhã tem outro.' : desafio; $('desafio-premio').textContent = feito ? '' : `+R$ ${premio}`; $('desafio').classList.toggle('feito', feito); $('lavados').textContent = dados.lavados ? `${dados.lavados} ${dados.lavados === 1 ? 'carro lavado' : 'carros lavados'}` : ''; },
  meta(item, tenho) { $('meta').textContent = !item ? '' : tenho >= item.preco ? `Já dá pra comprar: ${item.nome}` : `Faltam R$ ${item.preco - tenho} pra ${item.nome}`; },

  loja(catalogo, dados, fotos, aoTocar) {
    $('prateleiras').replaceChildren(...Object.entries(catalogo).flatMap(([tipo, { titulo, itens }]) => [el('h3', '', titulo), ...itens.map((i) => {
      const tem = !i.preco || dados.tem.includes(i.id), usa = dados.usa[tipo] === i.id, linha = el('article', 'item' + (usa ? ' usando' : '')), foto = el('img'), meio = el('div'), b = el('button', 'preco', usa ? 'Em uso' : tem ? 'Usar' : `R$ ${i.preco}`);
      foto.src = fotos[i.id]; foto.alt = ''; meio.append(el('b', '', i.nome), el('p', '', i.texto));
      const barras = [['Força', i.forca], ['Largura', i.raio], ['Encardido', i.encardido]].filter(([, v]) => v && v !== 1).map(([n, v]) => { const s = el('span', v > 1 ? 'mais' : 'menos', `${n} ${v > 1 ? '+' : ''}${Math.round((v - 1) * 100)}%`); return s; });
      if (barras.length) { const f = el('div', 'efeitos'); f.append(...barras); meio.append(f); }
      b.disabled = usa; b.classList.toggle('caro', !tem && dados.dinheiro < i.preco); b.setAttribute('aria-label', `${b.textContent}, ${i.nome}`); b.onclick = () => aoTocar(tipo, i.id); linha.append(foto, meio, b); return linha;
    })]));
  },
  album(todos, tenho) { $('album-conta').textContent = `${tenho.length} de ${todos.length}`; $('album-lista').replaceChildren(...todos.map((n) => el('li', tenho.includes(n) ? 'tem' : '', tenho.includes(n) ? n : 'ainda na lama'))); },

  fim(r, rival, recorde, antes, depois) {
    $('fim-titulo').textContent = r.venceu === false ? `${rival.nome} foi mais rápido` : 'Lavou, tá novo!'; $('fim-estrelas').dataset.n = r.estrelas; $('fim-estrelas').setAttribute('aria-label', `${r.estrelas} de 3 estrelas`);
    $('fim-tempo').textContent = relogio(r.tempo); $('fim-pago').textContent = `R$ ${r.pago}`; $('fim-conta').replaceChildren(...r.conta.flatMap(([n, v]) => [el('dt', '', n), el('dd', '', `R$ ${v}`)]));
    $('fim-nota').textContent = recorde ? 'Seu melhor tempo até agora.' : rival ? `Tempo a bater: ${relogio(rival.tempo)}.` : '';
    mostrar('antes-depois', !!(antes && depois)); if (antes && depois) { $('foto-antes').src = antes; $('foto-depois').src = depois; const f = $('faixa'); f.value = 50; f.oninput = () => $('antes-depois').style.setProperty('--corte', f.value + '%'); f.oninput(); }
    this.painel('fim');
  },

  /* disputa ao vivo */
  conectando(sim, erro) { $('btn-criar').disabled = $('btn-entrar').disabled = sim; $('duelo-erro').textContent = sim ? 'Ligando... pode levar uns 20 segundos.' : erro; },
  // quem chega pelo convite só vê nome, sensor e o botão de entrar
  convidado() { $('duelo').classList.add('convidado'); },
  codigo(c) { $('codigo-grande').textContent = c; mostrar('duelo-entrada', !c); mostrar('duelo-sala', !!c); },
  sala(d) {
    if (!d.linha) { this.codigo(''); return; }
    const o = d.outro; $('sala-eu').textContent = d.eu.nome; $('sala-outro').textContent = o ? o.nome : 'Esperando...'; $('sala-eu').classList.toggle('pronto', d.eu.pronto); $('sala-outro').classList.toggle('pronto', !!o?.pronto);
    $('sala-modo').textContent = d.modo === 'tempo' ? 'Quem lava mais carros em 3 minutos' : 'Quem lava o mesmo carro primeiro'; $('sala-aviso').textContent = o ? (d.eu.pronto ? `${o.nome} ainda tá arrumando o espaço` : o.pronto ? `${o.nome} já tá pronto, te esperando` : 'Arruma teu espaço com calma. Só começa quando os dois tocarem no botão.') : d.dono ? 'Passa o código pro seu amigo digitar no jogo dele' : 'Procurando o dono da sala. Confere se o código é igual ao da tela dele.';
    $('btn-pronto').disabled = !o; $('btn-pronto').textContent = d.eu.pronto ? 'Espera, ainda não' : 'Tô no meu espaço';
  },
  duelo(d) { mostrar('placar-duelo', !!d && d.modo === 'tempo'); if (d) $('placar-duelo').textContent = `Você ${d.eu.carros} x ${d.outro?.carros ?? 0} ${d.outro?.nome ?? ''}`; },
  fimDuelo(q, d, premio) {
    const o = d.outro; $('duelo-titulo').textContent = q > 0 ? 'Ganhou!' : q < 0 ? `${o.nome} levou essa` : 'Empatou!';
    $('duelo-placar').textContent = d.modo === 'tempo' ? `Você ${d.eu.carros} x ${o.carros} ${o.nome}` : q > 0 ? `Seu tempo: ${relogio(d.eu.fim)}` : `Tempo de ${o.nome}: ${relogio(o.fim)}`;
    $('duelo-premio').textContent = `+R$ ${premio} no caixa`; this.painel('fim-duelo');
  },
};
