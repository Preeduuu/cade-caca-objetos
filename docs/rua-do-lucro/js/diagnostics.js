/* DIAGNOSTICS.JS — o primeiro arquivo do jogo a rodar.
   1) cria window.RDL, o único espaço global documentado (versão, configuração, lista de módulos);
   2) guarda os últimos erros, para aparecerem em Ajustes em vez de sumirem;
   3) confere, antes de começar, se todos os arquivos carregaram. Se faltar algum, o jogo avisa qual foi em vez de travar.

   COMO O CÓDIGO CONVERSA: os arquivos são scripts comuns, carregados em ordem fixa pelo index.html, e dividem o mesmo
   escopo (Jogo, S, Rede, UI, Acao...). Um arquivo só usa na hora de carregar o que veio antes dele; o resto é chamado
   depois que o jogo começa. Por isso não há dependência circular na abertura. RDL.modulos diz o que cada arquivo entrega. */
const Diagnostico = {
  MAX:30, l:[], inicio:Date.now(),
  /* anota um problema sem interromper o jogo; repetido só soma */
  anota(texto, erro) { const t = String(texto||'erro').slice(0,160), d = erro ? String(erro.stack || erro.message || erro).slice(0,400) : '', u = this.l.find(e => e.t === t && e.d === d); if (u) { u.n++; u.em = Date.now(); return; } this.l.push({t, d, n:1, em:Date.now()}); if (this.l.length > this.MAX) this.l.shift(); if (erro) console.warn('[RDL]', t, erro); },
  resumo() { return this.l.length ? this.l.slice(-5).reverse().map(e => `${e.t}${e.n > 1 ? ` (${e.n} vezes)` : ''}`) : []; },
  /* texto pronto para copiar e mandar: sem senha, sem código do mundo e sem nome */
  texto() { return [`Rua do Lucro ${RDL.versao}`, navigator.userAgent, `Tela ${innerWidth}x${innerHeight}, ${devicePixelRatio}x`, ...this.l.map(e => `${e.n}x ${e.t}${e.d ? '\n   '+e.d.split('\n').slice(0,3).join('\n   ') : ''}`)].join('\n'); },
  /* o que precisa existir para o jogo abrir */
  confere() { const faltam = []; for (const [arquivo, nomes] of Object.entries(RDL.modulos)) for (const n of nomes) { let tem = false; try { tem = (0, eval)(`typeof ${n}`) !== 'undefined'; } catch {} if (!tem) { faltam.push(arquivo); break; } } return faltam; },
  /* cada id usado pelo código tem de existir uma vez só na página */
  confereTela() { const ids = ['tela','hud','din','renda','hora','fich','gente','obj','bVida','bEu','bCel','bAcao','bFala','bPaz','bCarro','bCorre','bPulo','bUsar','bAgacha','bSenta','bGesto','botoes','pedais','joy','barraI','decoB','sono','papo','turno','painel','mini','criar','inicio','avisos','marcas','faixaT','evento','capt','fila','festaH','fazendo','sacola','tanque','vidaR','procR','vampR','surtoR','servR','radarR','flash','novaV']; return ids.filter(i => document.querySelectorAll('#'+i).length !== 1); },
  trava(faltam) { const i = document.getElementById('inicio'); if (!i) return; i.className = 'aberto'; const d = document.createElement('div'); d.className = 'lado'; const h = document.createElement('h2'), p = document.createElement('p'), b = document.createElement('button'); h.textContent = 'O jogo não carregou inteiro'; p.textContent = `Faltou: ${faltam.join(', ')}. Confira a internet e tente de novo. Seu progresso está guardado.`; b.textContent = 'Tentar de novo'; b.className = 'grande forte'; b.onclick = () => location.reload(); d.append(h,p,b); i.replaceChildren(d); }
};
window.RDL = {
  versao:'27',
  config:{
    /* true = nada vai para a internet, tudo fica neste navegador (o mesmo que abrir com #teste no fim do endereço) */
    teste:false,
    /* endereço das Firebase Functions, quando existirem (ver servidor/CONTRATO-COMANDOS.md). null = cada aparelho confere e aplica */
    comandos:null,
    /* briga com filhos, cônjuge e família: desligada. Com true, só vale para adultos; criança nunca, em nenhum caso */
    agressaoFamiliar:false,
    /* mosaico no corpo inteiro no banho e no banheiro */
    mosaico:true
  },
  modulos:{
    'libs/three.min.js':['THREE'], 'js/diagnostics.js':['Diagnostico'], 'js/procedural-assets.js':['Reserva'], 'js/world-data.js':['TIPOS','OBRAS','ATRIB'], 'js/state.js':['S','Relogio','novoSave'], 'js/som.js':['Som'], 'js/mundo.js':['Malha'], 'js/fisica.js':['colidir'], 'js/papo.js':['Papo'], 'js/obj.js':['Obj'], 'js/gente.js':['desenharGente'], 'js/corpo.js':['Corpo'],
    'js/net-sync.js':['Rede','Conta','Comando','Moderacao'], 'js/lotes.js':['Lotes'], 'js/minijogos.js':['Mini'], 'js/ui.js':['UI','ICO'], 'js/itens.js':['ITENS','Mochila','Deco'], 'js/produtos.js':['ROTULOS'], 'js/filmes.js':['Filmes'], 'js/interior.js':['Interior','USOS'], 'js/empresa.js':['completar'], 'js/grupo.js':['Grupo'], 'js/trabalho.js':['Compras','Turno','Cozinha'], 'js/vida.js':['Vida'], 'js/planta.js':['Planta','Banheiro'], 'js/casa.js':['Casa','Negocio'], 'js/eu.js':['Eu'], 'js/lar.js':['Lar','Fila'], 'js/achados.js':['Achados'], 'js/entrega.js':['Entrega'], 'js/lugares.js':['Lugares'], 'js/onibus.js':['Onibus'], 'js/criador.js':['Criador'], 'js/pizza.js':['Pizza'], 'js/cozinha.js':['Chef'], 'js/oficios.js':['Oficio'], 'js/tarefas.js':['TAREFAS'], 'js/bichos.js':['Bichos'], 'js/mar.js':['Mar'], 'js/agua.js':['Agua'], 'js/combate.js':['Combate'], 'js/risco.js':['Risco'], 'js/viagem.js':['Viagem'], 'js/paises2.js':['Saturno'], 'js/cidades-mundo.js':['CidadeMundo','CULTURA'], 'js/terra.js':['TERRA'], 'js/presidente.js':['Presidente'], 'js/city-editor.js':['Nova','Editor','Obras'], 'js/balada.js':['Batida','Show','Ritmo'], 'js/metas.js':['Objetivo','Conquista','Colecao','MetaCid','Festival'], 'js/bicos.js':['BICOS','Bico','Banca'], 'js/colonias.js':['COLONIA','Colonia','Comodo','Lote'], 'js/globo.js':['Globo'], 'js/noite.js':['Noite'], 'js/vivo.js':['Vivo'], 'js/servicos.js':['Servico'], 'js/tempo.js':['Clima','Taxi','Atualiza'], 'js/direcao.js':['Direcao'], 'js/conversa.js':['Conversa','Raiva'], 'js/fx.js':['FX'], 'js/corrida.js':['Corrida'], 'js/detran.js':['Detran'], 'js/celular.js':['Cel','JogoCel','APPS'], 'js/paisagem.js':['Paisagem'], 'js/postos.js':['Postos','POSTO_MOVEL'], 'js/interiores.js':['Ambientes','ESTILOS'], 'js/submundo.js':['Submundo'], 'js/animations.js':['Ferramentas','Mosaico']
  }
};
addEventListener('error', e => { if (e.target && e.target !== window) { const u = e.target.src || e.target.href; if (u) Diagnostico.anota('não abriu: '+String(u).replace(location.origin,'').split('?')[0]); } else Diagnostico.anota(e.message || 'erro', e.error); }, true);
addEventListener('unhandledrejection', e => Diagnostico.anota('promessa: '+(e.reason?.message || e.reason || 'sem motivo'), e.reason));
