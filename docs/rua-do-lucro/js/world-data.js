/* WORLD-DATA.JS — todos os dados do mundo em um lugar só: preços, obras, funcionários, lotes, pontos do mapa, vida, cursos e provas.
   Aqui só há tabelas e funções puras de consulta. Nenhum outro módulo precisa existir para este arquivo carregar. */
/* DADOS.JS — todo o conteúdo do jogo: negócios, funcionários, roupas, carros, casas, missões.
   Quer mudar preço, nome ou chance? É aqui. */
const Acao = {}; /* ações dos botões: cada arquivo coloca as suas aqui */
const $ = id => document.getElementById(id);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const mist = (a, b, t) => a + (b - a) * t;
const sorteio = n => Math.floor(Math.random() * n);
/* gerador de números "aleatórios" que dá sempre o mesmo resultado para a mesma semente */
const semente = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const UNI = ['', ' mil', ' mi', ' bi', ' tri', ' qua', ' qui', ' sex', ' sep'];
const grana = v => { v = +v || 0; const s = v < 0 ? '-' : ''; v = Math.abs(v); if (v < 1000) return s + 'R$ ' + (v < 10 && v % 1 ? v.toFixed(1).replace('.', ',') : Math.floor(v));
  let i = 0; while (v >= 1000 && i < UNI.length - 1) { v /= 1000; i++; } return s + 'R$ ' + (v < 100 ? v.toFixed(1).replace('.', ',').replace(',0', '') : Math.floor(v)) + UNI[i]; };

/* ---------- NEGÓCIOS: a soma dos dois dados (2 a 12) escolhe o tipo ---------- */
const TIPOS = {
  estudio:   {dado:2,  nome:'Estúdio de Jogos', cor:0x7a4bd6, bonus:1.6, mini:'ritmo', ics:'jogo', vende:'Diversão', preco:30, da:{diversao:100}, buff:'propaganda',
    est:[['Mesa do Dev','pc'],['Ilha de Arte','pc'],['Fliperama','arcade'],['Estúdio de Som','painel'],['Servidores','rack'],['Sala de Testes','arcade'],['Palco de Lives','painel'],['Captura de Movimento','esteira'],['Render Farm','rack'],['Laboratório de VR','capsula']]},
  clinica:   {dado:3,  nome:'Clínica', cor:0x2aa6b8, bonus:1.35, mini:'pedido', ics:'saude', vende:'Check-up', preco:60, da:{energia:35,higiene:50}, buff:'saude',
    est:[['Triagem','pc'],['Consultório','maca'],['Vacinação','geladeira'],['Raio-X','painel'],['Laboratório','bancada'],['Odonto','maca'],['Fisioterapia','esteira'],['Ultrassom','painel'],['UTI','capsula'],['Centro Cirúrgico','capsula']]},
  concessionaria:{dado:4, nome:'Concessionária', cor:0xd2412f, bonus:1.2, mini:'ritmo', ics:'carro', vende:'Carros', preco:0, da:{}, buff:null,
    est:[['Mesa de Vendas','pc'],['Vitrine Popular','carro'],['Oficina','oficina'],['Lava-rápido','bomba'],['Vitrine SUV','carro'],['Alinhamento','esteira'],['Pintura','capsula'],['Peças','estoque'],['Vitrine Esportiva','carro'],['Tuning','painel']]},
  academia:  {dado:5,  nome:'Academia', cor:0xe2762b, bonus:1.1, mini:'ritmo', ics:'halter', vende:'Treino e banho', preco:15, da:{higiene:100,diversao:25}, buff:'folego',
    est:[['Recepção','pc'],['Halteres','halteres'],['Esteiras','esteira'],['Supino','banco'],['Bikes','esteira'],['Ringue de Luta','ringue'],['Crossfit','halteres'],['Bar Fit','geladeira'],['Piscina','piscina'],['Sala de Yoga','capsula']]},
  restaurante:{dado:6, nome:'Restaurante', cor:0xc23b4e, bonus:1, mini:'pedido', ics:'garfo', vende:'Prato feito', preco:18, da:{fome:100,sede:40}, buff:null,
    est:[['Chapa','fogao'],['Mesas','mesa'],['Fritadeira','fogao'],['Bebidas','geladeira'],['Salão','mesa'],['Forno a Lenha','forno'],['Sushi Bar','bancada'],['Confeitaria','cafe'],['Adega','prateleira'],['Cozinha do Chef','fogao']]},
  mercado:   {dado:7,  nome:'Supermercado', cor:0x2f9e58, bonus:1, mini:'troco', ics:'cesta', vende:'Lanche e água', preco:12, da:{fome:60,sede:100}, buff:null,
    est:[['Caixa','pc'],['Mercearia','prateleira'],['Bebidas','geladeira'],['Hortifruti','bancada'],['Padaria','forno'],['Açougue','bancada'],['Congelados','geladeira'],['Limpeza','prateleira'],['Importados','prateleira'],['Autoatendimento','painel']]},
  posto:     {dado:8,  nome:'Posto de Gasolina', cor:0xf0b429, bonus:1, mini:'bomba', ics:'bomba', vende:'Gasolina', preco:25, da:{sede:50}, buff:'tanque',
    est:[['Bomba Comum','bomba'],['Conveniência','prateleira'],['Bomba Aditivada','bomba'],['Troca de Óleo','oficina'],['Calibragem','oficina'],['Bomba Diesel','bomba'],['Lava-jato','piscina'],['Café','cafe'],['Recarga Elétrica','rack'],['Bomba Premium','bomba']]},
  roupas:    {dado:9,  nome:'Loja de Roupas', cor:0xd94f8a, bonus:1.1, mini:'troco', ics:'camisa', vende:'Roupas', preco:0, da:{}, buff:null,
    est:[['Caixa','pc'],['Araras','arara'],['Calçados','prateleira'],['Provadores','manequim'],['Jeans','arara'],['Acessórios','prateleira'],['Costura','bancada'],['Moda Praia','arara'],['Grife','arara'],['Passarela','manequim']]},
  hotel:     {dado:10, nome:'Hotel', cor:0x3467c9, bonus:1.2, mini:'pedido', ics:'cama', vende:'Diária', preco:40, da:{energia:100,higiene:60}, buff:null,
    est:[['Recepção','pc'],['Quarto Simples','cama'],['Café da Manhã','mesa'],['Lavanderia','lavar'],['Quarto Duplo','cama'],['Bar','geladeira'],['Piscina','piscina'],['Spa','capsula'],['Suíte Master','cama'],['Salão de Eventos','mesa']]},
  usina:     {dado:11, nome:'Usina de Energia', cor:0x159a8c, bonus:1.35, mini:'fios', ics:'raio', vende:'Plano de energia', preco:50, da:{}, buff:'energia',
    est:[['Sala de Controle','painel'],['Gerador a Diesel','gerador'],['Painéis Solares','solar'],['Transformador','trafo'],['Banco de Baterias','rack'],['Turbina a Vapor','gerador'],['Subestação','trafo'],['Quadro Geral','rack'],['Turbina Eólica','eolica'],['Reator','capsula']]},
  corretora: {dado:12, nome:'Corretora', cor:0x1f3a5f, bonus:1.6, mini:'troco', ics:'grafico', vende:'Ações', preco:0, da:{}, buff:null,
    est:[['Atendimento','pc'],['Mesa de Operações','pc'],['Telão da Bolsa','painel'],['Análise','pc'],['Cofre','cofre'],['Câmbio','cofre'],['Fundos','rack'],['Sala VIP','mesa'],['Robô Trader','rack'],['Alta Frequência','capsula']]},
};
const LISTA_TIPOS = Object.keys(TIPOS);
const TIPO_DO_DADO = Object.fromEntries(LISTA_TIPOS.map(k => [TIPOS[k].dado, k]));
const NOMES_NEC = {fome:'Fome', sede:'Sede', energia:'Energia', higiene:'Higiene', diversao:'Diversão'};
const BUFFS = {propaganda:{n:'Propaganda: +25% de clientes',s:300}, saude:{n:'Plano de saúde: sem desmaio',s:900}, folego:{n:'Fôlego: corre mais',s:300}, energia:{n:'Energia estável: +15% de produção',s:600}, tanque:null};

/* ---------- OBRA: 30 botões de chão que o jogador pisa para construir ---------- */
/* e = número da estação; p = posição [x,z] do botão no lote */
const OBRAS = [
  {n:'Piso e balcão', p:[0,14]}, {e:0}, {e:1}, {n:'Sala da Roleta de Contratação', p:[-15,-13.5], k:'roleta'}, {n:'Paredes', p:[-3.5,12.8], k:'parede'},
  {e:2}, {n:'Letreiro iluminado', p:[8,17], k:'letreiro', d:'+10% de produção', m:1.1}, {n:'Estacionamento', p:[-14,17], k:'vagas', d:'+10% de produção', m:1.1}, {e:3}, {n:'Copa dos funcionários', p:[0,-13.5], k:'copa', d:'Equipe descansa menos'},
  {n:'Telhado', p:[3.5,12.8], k:'teto', d:'+10% de produção', m:1.1}, {e:4}, {n:'Depósito grande', p:[14,14], k:'estoque', d:'Estoque dura o dobro'}, {n:'Escritório do gerente bot', p:[15,-13.5], k:'gerente', d:'Coleta o caixa e repõe estoque sozinho'}, {n:'Jardim da entrada', p:[16,18], k:'jardim', d:'+10% de produção', m:1.1},
  {e:5}, {n:'Segundo andar', p:[-12,-1.2], k:'andar2', d:'+20% de produção', m:1.2}, {n:'Segurança do trabalho (EPI)', p:[-4,-1.2], k:'epi', d:'Passa na fiscalização e segura sabotagem'}, {e:6}, {n:'Outdoor', p:[-17,20], k:'outdoor', d:'+15% de produção', m:1.15},
  {n:'Energia solar', p:[12,-1.2], k:'solar', d:'+10% de produção', m:1.1}, {e:7}, {n:'Fachada de vidro', p:[0,17], k:'fachada', d:'+20% de produção', m:1.2}, {n:'Terceiro andar', p:[4,-1.2], k:'andar3', d:'+20% de produção', m:1.2}, {e:8},
  {n:'Fonte luminosa', p:[-8,20], k:'fonte', d:'+15% de produção', m:1.15}, {n:'Heliponto', p:[12,-9.6], k:'heli', d:'+20% de produção', m:1.2}, {e:9}, {n:'Estátua do dono', p:[4,20], k:'estatua', d:'+25% de produção', m:1.25}, {n:'Torre da sede', p:[-12,-9.6], k:'torre', d:'Libera abrir filial', m:1.5},
];
const ESCADA = 4.5; /* cada filial custa 4,5x mais e rende 3x mais */
const POS_EST = i => [[-16,-8,0,8,16][i % 5], i < 5 ? 2 : -7];
OBRAS.forEach((o, i) => { if (o.e != null) { const [x, z] = POS_EST(o.e); o.p = [x, z + 3.2]; } o.custo = i ? Math.round(60 * Math.pow(1.66, i - 1)) : 0; });
const OBRA_EST = [...Array(10)].map((_, e) => OBRAS.findIndex(o => o.e === e));
const OBRA_K = Object.fromEntries(OBRAS.map((o, i) => [o.k, i]).filter(a => a[0]));
const BASE_EST = [...Array(10)].map((_, e) => 1.3 * Math.pow(2.55, e));

/* ---------- PESSOAS (arquivos da pasta gente) ---------- */
const CIVIS = ['Male_Adult_06','Female_Adult_08','Male_Adult_04','Female_Party_02','Male_Adult_12','Female_Adult_03','Male_Adult_17','Female_Adult_01','Male_Adult_10','Female_Adult_12','Male_Adult_16','Female_Adult_17','Male_Adult_08','Female_Adult_05','Male_Adult_01','Female_Adult_09','Male_Adult_09','Female_Adult_13','Male_Adult_07','Female_Adult_07','Male_Adult_13','Female_Adult_11','Female_Adult_15','Male_Adult_20'];
const UNIFORMES = ['Construction_Male_03','Construction_Female_01','Chef_Female_01','Medical_Female_02','Medical_Male_04','Security_Male_01','Sports_Male_04','Sports_Female_02','Delivery_Male_01','Gardener_Male_01','Business_Female_02'];
const lookCriado = () => { const c = Corpo.sorteia(), m = Corpo.le(c).sexo > 0, l = CIVIS.filter(p => /Female/.test(p) !== m); return {...lookNovo(), p:l[sorteio(l.length)], c}; }; /* o jogador nasce com um corpo criado; bots usam pessoas prontas */
const lookNovo = () => ({p:CIVIS[sorteio(CIVIS.length)], ct:null, cp:null, cs:null, ac:0});
/* ---------- FUNCIONÁRIOS ---------- */
const RAR = [
  {k:'Comum', cor:'#8b95a1', ch:54, m:[.5,.9], sal:.08}, {k:'Incomum', cor:'#2f9e58', ch:26, m:[1.2,1.7], sal:.10}, {k:'Raro', cor:'#2f74d0', ch:13, m:[2.2,3.2], sal:.12},
  {k:'Épico', cor:'#8a3fd1', ch:5.3, m:[4.8,6.5], sal:.15}, {k:'Lendário', cor:'#d98a00', ch:1.45, m:[13,18], sal:.18}, {k:'Mítico', cor:'#d12f4b', ch:.23, m:[38,48], sal:.20}, {k:'Secreto', cor:'#101418', ch:.02, m:[110,110], sal:.10}];
const TRACOS = {
  pontual:['Pontual','Produz 10% a mais'], preguica:['Preguiçoso','Descansa mais, produz 20% a menos'], economico:['Econômico','Não cobra salário'], noturno:['Coruja','+50% à noite'], diurno:['Madrugador','+25% de dia'],
  lider:['Líder','A equipe toda produz +2%'], veloz:['Veloz','Produz 20% a mais'], sortudo:['Pé-quente','+3% de sorte na roleta'], carisma:['Carismático','+3% de clientes'], cuidadoso:['Cuidadoso','Gasta menos estoque'], bagunca:['Estabanado','Gasta mais estoque'], normal:['Na dele','Sem efeito especial']};
const NOMES_FUNC = [
 'Zé Cochilo,Dona Neide,Tonho Atraso,Biu do Ônibus,Jurema,Cleitinho,Seu Waldir,Paulinha,Gil Preguiça,Rosângela,Nando,Marlene,Chico Bento Lima,Tatá,Edmilson,Vanda,Juninho,Seu Osvaldo,Lurdinha,Beto Rede,Keila,Raimundinho,Sônia,Dudu Soneca,Ivonete,Marquinhos,Cida,Tião,Jéssica,Adailton,Neuza,Robson,Fátima,Xande,Dalva,Wesley,Socorro,Geraldo,Pâmela,Hélio',
 'Bruna Agiliza,Caio Planilha,Denise Turno,Everton Força,Flávia Sorriso,Gustavo Prazo,Helena Meta,Igor Ferramenta,Janaína Café,Kléber Rampa,Larissa Foco,Mateus Carga,Nívea Detalhe,Otávio Régua,Priscila Vende,Quitéria,Renan Dobra,Sabrina Check,Tales Motor,Úrsula,Vitor Rota,Yasmin Caixa,Zeca Solda,Amanda Escala,Bruno Bota,Carol Estoque,Diego Crachá,Elisa Nota',
 'Dra. Mirtes,Mestre Damião,Léo Turbina,Nina Cálculo,Seu Firmino Fio,Aline Estratégia,Hugo Relâmpago,Inês Projeto,Jonas Torque,Karina Cliente,Lúcio Trinca,Morgana,Nícolas Zero Erro,Olívia Lucro,Pablo Pauta,Rebeca Rede,Samuel Safo,Talita Trader,Vinícius Volt,Wanda Wi-Fi,Ícaro Alto,Berenice Bolso',
 'Capitã Aurora,Professor Faísca,Madame Contrato,Ciro Cem Mãos,Dandara Diretora,Otto Autômato,Valquíria Venda,Barão da Logística,Iara Correnteza,Maestro Prazo,Zuri Diamante,Thor da Oficina,Lola Marketing,Sensei Kaizen,Doutora Kilowatt,Baltazar Bônus',
 'Imperatriz do Caixa,Rei do Turno,Dona Fortuna,Mestre Alta Tensão,O Homem Planilha,Aurélio de Ouro,Serena Mil Vendas,Comandante Lucro,A Arquiteta,Titã do Balcão',
 'Fênix da Falência,Oráculo da Bolsa,Dragão do Estoque', 'O Estagiário'];
const FUNC = [];
NOMES_FUNC.forEach((l, r) => l.split(',').forEach(n => { const g = semente(n), tr = Object.keys(TRACOS);
  let t = tr[Math.floor(g() * tr.length)]; if (r >= 3 && (t === 'preguica' || t === 'bagunca' || t === 'normal')) t = 'lider';
  FUNC.push({id:FUNC.length, n, r, t, m:+(RAR[r].m[0] + (RAR[r].m[1] - RAR[r].m[0]) * g()).toFixed(2),
    look:{p: r === 0 ? CIVIS[Math.floor(g()*19)] /* os 19 primeiros: a cara de cada funcionário não muda quando entra gente nova */ : r === 6 ? 'Female_Adult_12' : (r >= 4 ? ['Business_Male_01','Business_Female_01','Pilot_Male_03','Pilot_Female_02','Business_Male_05','Fire_Male_06'] : UNIFORMES)[Math.floor(g()*(r >= 4 ? 6 : UNIFORMES.length))], ac: r === 5 ? 3 : r === 6 ? 1 : 0}}); }));

/* mais gente para contratar: entra sempre no fim, porque o número de cada um fica guardado no save. Um grupo por raridade, de Comum a Mítico */
const CORES_FUNC = ['#2f74d0','#2f9e58','#e2762b','#c0392b','#7a4bd6','#159a8c',null];
const NOMES_FUNC2 = [
 'Zefa da Feira,Naldo Chinelo,Chiquinha,Dedé do Gás,Lindalva,Toinho Cuscuz,Graça do Mocotó,Pedrita,Bené Bicicleta,Seu Nonato,Rayssa,Cabo Lira,Tereza do Bolo,Josué,Mundica,Wellington,Dona Zuleide,Kauã,Ritinha,Fabão,Jaque,Zequinha Troco,Nazaré,Alan Madrugada',
 'Adriele Agenda,Breno Entrega,Cíntia Vitrine,Davi Parafuso,Estela Caixa,Fabrício Frete,Gabi Balcão,Heitor Etiqueta,Ivana Recibo,João Cabo,Kátia Pedido,Leandro Palete,Milena Nota Fiscal,Nathan Wi-Fi,Paloma Brinde,Rafa Cardápio,Sueli Limpeza,Tarcísio Ronda,Vera Bordado,William Tinta',
 'Chef Anastácia,Engenheira Lívia,Mestre Cazuza,Piloto Renata,Doutor Alcides,Joca Marceneiro,Kelly Campanha,Lorena Logística,Marcão Guindaste,Nara Nutrição,Oscar Orçamento,Padeiro Silvano,Ruth Rotina,Sérgio Sinal,Tainara Tendência,Ubiratan Usina',
 'Almirante Estoque,Baronesa do Café,Capitão Correria,Duquesa da Vitrine,Embaixador Sorriso,Gênio da Lâmpada LED,Mestra Cabaça,Príncipe do Atacado,Sabiá da Orla,Xerife do Caixa',
 'Dona Abundância,Mago das Metas,Rainha do Bumba,Sultão do Atacado,Tia Milhão',
 'Boto Negociante,Sereia da Orla'];
const ESTILO2 = ['Chef_Female_01','Construction_Female_01','Construction_Male_03','Delivery_Male_01','Business_Male_01','Business_Female_01','Business_Male_05','Business_Female_02'];
NOMES_FUNC2.forEach((l, r) => l.split(',').forEach(n => { const g = semente('b'+n), tr = Object.keys(TRACOS); let t = tr[Math.floor(g()*tr.length)]; if (r >= 3 && (t === 'preguica' || t === 'bagunca' || t === 'normal')) t = 'carisma';
  FUNC.push({id:FUNC.length, n, r, t, m:+(RAR[r].m[0]+(RAR[r].m[1]-RAR[r].m[0])*g()).toFixed(2), look:{p:r < 2 ? CIVIS[Math.floor(g()*CIVIS.length)] : ESTILO2[Math.floor(g()*ESTILO2.length)], ct:r < 2 ? CORES_FUNC[Math.floor(g()*CORES_FUNC.length)] : null, ac:r === 5 ? 3 : 0}}); }));

/* o rosto combina com o nome: quem tem nome de mulher recebe um modelo de mulher, e o contrário */
{ const ELAS = new Set('Dona,Jurema,Paulinha,Rosângela,Marlene,Vanda,Lurdinha,Keila,Sônia,Ivonete,Cida,Jéssica,Neuza,Fátima,Dalva,Socorro,Pâmela,Bruna,Denise,Flávia,Helena,Janaína,Larissa,Nívea,Priscila,Quitéria,Sabrina,Úrsula,Yasmin,Amanda,Carol,Elisa,Dra.,Nina,Aline,Inês,Karina,Morgana,Olívia,Rebeca,Talita,Wanda,Berenice,Capitã,Madame,Dandara,Valquíria,Iara,Zuri,Lola,Doutora,Imperatriz,Serena,A,Fênix,Zefa,Chiquinha,Lindalva,Graça,Pedrita,Rayssa,Tereza,Mundica,Ritinha,Jaque,Nazaré,Adriele,Cíntia,Estela,Gabi,Ivana,Kátia,Milena,Paloma,Sueli,Vera,Chef,Engenheira,Piloto,Kelly,Lorena,Nara,Ruth,Tainara,Baronesa,Duquesa,Mestra,Rainha,Tia,Sereia'.split(','));
  const todos = [CIVIS, ESTILO2, UNIFORMES, ['Business_Male_01','Business_Female_01','Pilot_Male_03','Pilot_Female_02','Business_Male_05','Fire_Male_06','Male_Adult_12','Female_Adult_12']];
  for (const f of FUNC) { const ela = ELAS.has(f.n.split(' ')[0]), e = p => p.includes('Female'); if (e(f.look.p) === ela) continue; const l = todos.find(q => q.includes(f.look.p)).filter(p => e(p) === ela); if (l.length) f.look.p = l[Math.floor(semente('rosto'+f.n)()*l.length)]; } }

/* ---------- ROUPAS ---------- */
const ACC = ['', 'Óculos aviador', 'Chapéu', 'Coroa de ouro', 'Capacete', 'Fone de DJ', 'Boné', 'Chapéu de palha', 'Gorro de lã', 'Coroa de flores', 'Chapéu de couro'];
const CORES = ['#f4f5f6','#1d1f23','#c0392b','#2f74d0','#2f9e58','#e2a100','#7a4bd6','#d94f8a','#e2762b','#1f3a5f','#7d5a3c','#159a8c'];
const ROUPAS = []; /* itens da loja: [id, nome, preço, mudança no visual] */
[[6,45],[4,60],[7,80],[1,120],[8,90],[9,150],[2,260],[10,320],[5,400],[3,250000]].forEach(a => ROUPAS.push({id:'ac'+a[0], n:ACC[a[0]], pr:a[1], g:'Acessórios', c:{ac:a[0]}, img:`itens/ac/ac${a[0]}.webp`}));
[['ct','Parte de cima',40],['cp','Parte de baixo',40],['cs','Calçado',30]].forEach(a => CORES.forEach((c, i) => ROUPAS.push({id:a[0]+i, n:'', pr:a[2] + i * 15, g:a[1], c:{[a[0]]:c}, cor:c})));
[['ct','#ffcf33','Camisa dourada',50000],['ct','#22e0ff','Camisa neon',80000],['cs','#ffcf33','Tênis de ouro',60000],['cp','#22e0ff','Calça neon',80000]].forEach((a, i) => ROUPAS.push({id:'lux'+i, n:a[2], pr:a[3], g:'Luxo', c:{[a[0]]:a[1]}, cor:a[1]}));
[['Sports_Male_04','Atleta',300],['Sports_Female_02','Corredora',300],['Gardener_Male_01','Jardineiro',350],['Delivery_Male_01','Lenhador',500],['Chef_Female_01','Chef',900],['Construction_Male_03','Eletricista',1200],['Construction_Female_01','Engenheira',1500],['Security_Male_01','Segurança',2500],['Medical_Male_04','Cirurgião',6000],['Medical_Female_02','Médica',6000],['Business_Female_02','Executiva',15000],['Business_Male_05','Investidor',20000],['Business_Female_01','Diretora',40000],['Business_Male_01','Magnata',60000],['Fire_Male_06','Bombeiro',90000],['Pilot_Male_03','Comandante',250000],['Pilot_Female_02','Comandante de voo',250000]].forEach(a => ROUPAS.push({id:'v'+a[0], n:a[1], pr:a[2], g:'Visual completo', c:{p:a[0]}, foto:a[0]}));

const CARROS = [
  {n:'Scooter', f:'modern_commuter_scooter', v:15, tq:25, pr:1200, moto:1}, {n:'Hatch 1.0', f:'hatchback_car', v:18, tq:50, pr:6000}, {n:'Táxi antigo', f:'vintage_yellow_taxi', v:19, tq:60, pr:22000}, {n:'Furgão de entregas', f:'compact_cargo_van', v:19, tq:80, pr:70000, carga:2},
  {n:'Jipe 4x4', f:'off_road_4x4_vehicle', v:23, tq:90, pr:400000}, {n:'Moto café racer', f:'cafe_racer_motorcycle', v:32, tq:40, pr:2.5e6, moto:1}, {n:'SUV', f:'blue_suv', v:27, tq:90, pr:1.5e7}, {n:'Picape elétrica', f:'electric_pickup_truck', v:31, tq:140, pr:2e8, carga:2}, {n:'Sedã executivo', f:'black_sedan_car', v:37, tq:110, pr:4e9}, {n:'Sedã de ouro', f:'gold_sedan_car', v:44, tq:200, pr:2e11},
  /* novos sempre no fim: o número de cada um fica guardado no save. e = tamanho, alt = altura do banco (motos) */
  {n:'Tuk-tuk', f:'auto_rickshaw', v:13, tq:30, pr:3500, ab:[.42,.18]}, {n:'Moto custom', f:'cruiser_motorcycle', v:28, tq:45, pr:9e5, moto:1, alt:.66}, {n:'Ambulância', f:'box_ambulance_truck', v:24, tq:120, pr:1.5e6, carga:2}, {n:'Viatura antiga', f:'police_patrol_car', v:30, tq:90, pr:6e6},
  {n:'Caminhão monstro', f:'monster_truck', v:27, tq:160, pr:6e7}, {n:'Esportivo', f:'sports_sedan', v:36, tq:90, pr:9e8}, {n:'Carro de arrancada', f:'racing_car', v:41, tq:70, pr:3e10}, {n:'Fórmula da ilha', f:'futuristic_race_car', v:50, tq:110, pr:1.5e12},
  /* meio = metade do comprimento que bate na parede, larg = metade da largura */
  {n:'Minivan da família', f:'blue_minivan', v:22, tq:75, pr:38000}, {n:'Trator', f:'red_farm_tractor', v:11, tq:120, pr:18000, carga:2, e:.95, meio:1.1, larg:1.2}, {n:'Ônibus de excursão', f:'city_bus', v:20, tq:260, pr:9e5, carga:3, e:.82, meio:3.7, larg:1.35}, {n:'Jipe lunar', f:'q_jipe1', v:26, tq:100, pr:4e7, e:.56, meio:.6, larg:1.45}];
const PINTURA = [null,'#d8392f','#2f6fd0','#f0c020','#2f9e58','#f4f5f6','#2a2d33','#e26ab0','#7a4bd6','#ff7a1f'];
const CASAS = [{n:'Banco da praça', pr:0, r:4, t:'Dorme mal: energia até 45'}, {n:'Quitinete', pr:600, r:8, t:'Energia até 80'}, {n:'Apartamento', pr:25000, r:14, t:'Energia cheia, +3% de renda'}, {n:'Casa com piscina', pr:9e5, r:20, t:'+8% de renda'}, {n:'Mansão', pr:8e7, r:30, t:'+15% de renda'}, {n:'Cobertura na Orla', pr:2e10, r:50, t:'+25% de renda'}];
const CASA_BON = [0, 0, .03, .08, .15, .25], CASA_MAX = [45, 80, 100, 100, 100, 100];

/* ---------- BOLSA ---------- */
const PAPEIS = [['PTRO','Petro Ribamar',38,.25],['BNCO','Banco do Cais',24,.16],['VOLT','Volt Energia',61,.3],['LOJA','Lojas Aurora',12,.42],['AGRO','Agro Mearim',45,.22],['TECH','Tech Jaguar',130,.55],['AERO','Aero Guará',88,.38],['MEME','Moeda do Meme',1.5,1.1]];

/* ---------- CIDADE: eventos que valem para todo mundo ---------- */
const EVENTOS = [{n:'Hora do rush', d:'Clientes em dobro', m:2}, {n:'Black Friday', d:'Produção triplicada', m:3}, {n:'Greve dos entregadores', d:'Estoque custa o dobro', m:1, est:2}, {n:'Fiscalização do trabalho', d:'Quem tem EPI ganha bônus, quem não tem leva multa', m:1, fisc:1}, {n:'Feira na Orla', d:'Produção +50%', m:1.5}, {n:'Queda de energia', d:'Produção pela metade, menos em quem tem energia solar', m:.5, luz:1}, {n:'Turistas na cidade', d:'Clientes em dobro', m:2}, {n:'Roleta da sorte', d:'Chance de raros em dobro na contratação', m:1, sorte:2}];
const BAIRROS = [['Avenida Oeste',-138,-74],['Avenida Leste',138,-74],['Centro',0,14],['Orla',-70,84],['Porto',182,-40]];
const RIVAIS = ['Dona Zuleide','Seu Agenor','Mirela Capital','Barão Peixoto','Irmãos Carneiro','Tia Naná','Doutor Fausto','Kátia Import','Rede Boa Praça','Seu Dico'];
/* lotes que já nascem com empresa de bot: os essenciais se repetem para nunca faltar comida nem gasolina */
const LOTES_BOT = [[8,'mercado'],[1,'posto'],[5,'restaurante'],[3,'clinica'],[11,'restaurante'],[13,'posto'],[16,'mercado'],[18,'hotel'],[14,'academia'],[15,'roupas']];

/* ---------- OBJETIVOS PRINCIPAIS: começo, meio e fim ---------- */
const FEZ = (o, n) => S => (S.st[o] || 0) >= n;
const HIST = [
  {f:'Começo', t:'Entre no supermercado e faça um turno no caixa', ok:FEZ('bicos',1), pr:40, onde:'mercado'},
  {f:'Começo', t:'Coma algo: compre no supermercado ou sente no restaurante', ok:FEZ('comeu',1), pr:30, onde:'restaurante'},
  {f:'Começo', t:'Faça 5 turnos. Combo alto e promoção pagam mais', ok:FEZ('bicos',5), pr:100, onde:'posto'},
  {f:'Começo', t:'Junte R$ 800 e role os dados na Prefeitura', ok:S => !!S.tipo, pr:100, onde:'prefeitura'},
  {f:'Meio', t:'Pise no botão do seu lote e comece a obra', ok:S => S.b[0] > 0, pr:80, onde:'lote'},
  {f:'Meio', t:'Construa a Sala da Roleta', ok:S => S.b[3] > 0, pr:200, onde:'lote'},
  {f:'Meio', t:'Contrate 5 funcionários', ok:S => Object.keys(S.crew).length >= 5, pr:300, fi:2, onde:'lote'},
  {f:'Meio', t:'Busque uma carga no Porto, sai pela metade do preço', ok:FEZ('cargas',1), pr:500, onde:'porto'},
  {f:'Meio', t:'Faça amizade 35 com um morador', ok:S => Object.values(S.vida?.rel||{}).some(r => r.a >= 35), pr:300},
  {f:'Meio', t:'Compre uma casa na Casa & Negócio Imóveis', ok:S => S.casa > 0, pr:300, onde:'imobiliaria'},
  {f:'Meio', t:'Forme-se em qualquer curso da faculdade', ok:S => S.vida?.dipl.length > 0, pr:1000, fi:3, onde:'faculdade'},
  {f:'Meio', t:'Compre seu primeiro carro', ok:S => S.carros.length > 0, pr:500, onde:'concessionaria'},
  {f:'Meio', t:'Tenha o Escritório do gerente bot', ok:S => S.b[13] > 0, pr:4000, fi:3, onde:'lote'},
  {f:'Meio', t:'Compre ações na Corretora', ok:FEZ('ordens',1), pr:5000, onde:'corretora'},
  {f:'Meio', t:'Entre em uma gangue e domine um bairro', ok:FEZ('bairros',1), pr:10000, fi:3, onde:'centro'},
  {f:'Meio', t:'Tenha um funcionário Lendário', ok:S => Object.keys(S.crew).some(i => FUNC[i].r >= 4), pr:50000, fi:5},
  {f:'Meio', t:'Termine as 30 obras da empresa', ok:S => S.b.every(x => x), pr:1e6, fi:10, onde:'lote'},
  {f:'Fim', t:'Abra sua primeira filial', ok:S => S.estrelas >= 1, pr:5000, fi:10, onde:'lote'},
  {f:'Fim', t:'Chegue a 3 filiais', ok:S => S.estrelas >= 3, pr:1e6, fi:20},
  {f:'Fim', t:'Colecione 80 funcionários diferentes', ok:S => Object.keys(S.crew).length >= 80, pr:1e8, fi:30},
  {f:'Fim', t:'Chegue a 10 filiais e vire o Magnata da Rua', ok:S => S.estrelas >= 10, pr:1e12, fi:100},
];
const DIARIAS = [['bicos','Faça {} turnos',[3,5,8]],['giros','Contrate {} vezes na roleta',[5,10,20]],['obras','Compre {} obras ou melhorias',[8,15,30]],['cargas','Traga {} cargas do Porto',[1,2,3]],['vip','Compre {} serviços de outras empresas',[3,5,8]],['compras','Faça {} compras no supermercado',[1,2,3]],['conversas','Converse {} vezes com moradores',[4,6,10]],['corres','Faça {} corres de gangue',[1,2,3]],['ordens','Faça {} operações na bolsa',[2,4,6]]];


/* DADOS-VIDA.JS — conteúdo do simulador de vida: moradores, cursos, carreiras e acontecimentos.
   Quer inventar um acontecimento novo? Copie uma linha de VIDA_EV e mude o texto. */

/* ---------- MORADORES: [nome, personagem, jeito, onde trabalha, onde mora] ---------- */
const JEITOS = {alegre:{n:'Alegre', gosta:'piada'}, serio:{n:'Sério', gosta:'conversa'}, vaidoso:{n:'Vaidoso', gosta:'elogio'}, romantico:{n:'Romântico', gosta:'elogio'}, nerd:{n:'Curioso', gosta:'conversa'}, zoeiro:{n:'Zoeiro', gosta:'piada'}};
const MORADORES = [
  ['Rita Azevedo','Female_Adult_01','alegre','mercado','ap0'], ['Wellington Dias','Male_Adult_04','zoeiro','mercado','ap0'], ['Camila Serra','Female_Adult_03','romantico','restaurante','ap0'], ['Seu Jorge Pinto','Male_Adult_16','serio','restaurante','cs0'],
  ['Letícia Moura','Female_Adult_05','vaidoso','roupas','ap1'], ['Bruno Cutrim','Male_Adult_06','alegre','academia','ap1'], ['Tainá Rocha','Female_Party_02','zoeiro','estudio','ap2'], ['Rafael Lobato','Male_Adult_07','nerd','estudio','ap2'],
  ['Dona Célia Ramos','Female_Adult_08','serio','clinica','cs1'], ['André Barros','Male_Adult_08','romantico','clinica','ap3'], ['Marina Lopes','Female_Adult_09','nerd','faculdade','ap3'], ['Professor Elias','Male_Adult_12','nerd','faculdade','cs2'],
  ['Joana Freitas','Female_Adult_12','alegre','hotel','ap4'], ['Diego Sampaio','Male_Adult_09','vaidoso','concessionaria','ap4'], ['Patrícia Nunes','Female_Adult_13','serio','banco','mirante'], ['Otávio Leal','Male_Adult_01','serio','corretora','mirante'],
  ['Bia Carvalho','Female_Adult_17','zoeiro','posto','ap5'], ['Nonato Silva','Male_Adult_17','alegre','posto','ap5'], ['Igor Viana','Male_Adult_10','nerd','usina','ap6'], ['Sara Mendes','Female_Adult_03','romantico','prefeitura','ap6'],
  ['Padre Anselmo','Male_Adult_16','serio','igreja','igreja'], ['Luana Castro','Female_Adult_05','alegre','cinema','aurora'], ['Caio Furtado','Male_Adult_06','zoeiro','porto','aurora'], ['Helena Brito','Female_Adult_09','vaidoso','imobiliaria','cs4'],
].map((a, i) => ({id:i, n:a[0], jeito:a[2], trab:a[3], casa:a[4], look:{p:a[1], ct:[null,'#2f74d0','#d94f8a','#2f9e58','#e2762b','#159a8c'][i*7%6], cp:null, cs:null, ac:0}, mulher:/Female/.test(a[1])}));

/* ---------- ESTUDO ---------- */
const CURSOS = {
  tecnico:{n:'Técnico em Eletrotécnica', aulas:4, pr:300, min:0, d:'Abre cargo alto na usina e no posto'},
  gastronomia:{n:'Gastronomia', aulas:4, pr:350, min:0, d:'Abre cargo alto no restaurante e no hotel'},
  administracao:{n:'Administração', aulas:6, pr:900, min:45, d:'Lucro da empresa +10% e cargo alto no mercado, na loja e na concessionária'},
  engenharia:{n:'Engenharia Elétrica', aulas:8, pr:2500, min:60, d:'Obras 15% mais baratas e topo da carreira na usina'},
  educacao:{n:'Educação Física', aulas:6, pr:900, min:35, d:'Abre cargo alto na academia'},
  computacao:{n:'Computação', aulas:7, pr:1800, min:55, d:'Abre cargo alto no estúdio'},
  economia:{n:'Economia', aulas:7, pr:2000, min:55, d:'Taxa da bolsa cai pela metade e cargo alto na corretora'},
  medicina:{n:'Medicina', aulas:12, pr:9000, min:75, d:'Abre cargo alto na clínica, o que mais paga'}};
/* ---------- CARREIRA: cada lugar tem 4 cargos. O 3º e o 4º pedem estudo ---------- */
const CARREIRAS = {
  mercado:{c:['Empacotador','Operador de caixa','Fiscal de loja','Gerente'], est:'administracao'}, restaurante:{c:['Ajudante','Garçom','Maître','Gerente'], est:'gastronomia'}, pizzaria:{c:['Ajudante de cozinha','Forneiro','Pizzaiolo','Mestre pizzaiolo'], est:'gastronomia', m:1.15}, cozinha:{c:['Auxiliar de cozinha','Cozinheiro','Subchefe','Chef'], est:'gastronomia', m:1.25}, posto:{c:['Lavador','Frentista','Chefe de pista','Gerente'], est:'tecnico'}, roupas:{c:['Estoquista','Vendedor','Estilista','Gerente'], est:'administracao'},
  hotel:{c:['Mensageiro','Recepcionista','Governança','Gerente'], est:'gastronomia'}, clinica:{c:['Maqueiro','Recepção','Enfermagem','Médico'], est:'medicina', m:1.7}, academia:{c:['Limpeza','Instrutor','Personal','Coordenador'], est:'educacao'}, concessionaria:{c:['Lavador','Vendedor','Consultor','Gerente'], est:'administracao', m:1.15},
  estudio:{c:['Testador','Artista','Programador','Diretor de jogo'], est:'computacao', m:1.35}, usina:{c:['Ajudante','Eletricista','Técnico','Engenheiro'], est:'engenharia', est3:'tecnico', m:1.4}, corretora:{c:['Office boy','Atendente','Analista','Gestor de fundos'], est:'economia', m:1.4}, porto:{c:['Carregador','Conferente','Operador','Encarregado'], est:'tecnico'}};
/* empregos que ficam dentro de outro lugar */ const ONDE_VAGA = {pizzaria:'restaurante', cozinha:'restaurante'}, NOME_VAGA = {pizzaria:'Pizzaria', cozinha:'Cozinha do restaurante', porto:'Porto'};
const CARGO_MULT = [1, 1.35, 2, 3], CARGO_TURNOS = [0, 3, 8, 16];

/* ---------- ACONTECIMENTOS: um por aniversário e outros durante o ano ----------
   i=[idade mínima, máxima]; se = condição; o = opções: [texto, resultado, efeitos, chance de dar certo, resultado ruim, efeitos ruins]
   efeitos: saude, feliz, intel, forma, apar, rep, fichas e din (din é multiplicado pelo tamanho do seu bolso) */
const VIDA_EV = [
  {i:[18,24], t:'Festa na casa de um conhecido', q:'O som está alto e a semana foi puxada. Vai?', o:[['Ir e dançar até tarde','Você riu a noite toda e fez amizade.',{feliz:12,saude:-3}],['Ficar e estudar','Rendeu. Amanhã tem gente de ressaca, você não.',{intel:6,feliz:-3}]]},
  {i:[18,30], t:'Curso grátis no sábado', q:'Abriu vaga num curso de finanças pessoais.', o:[['Fazer o curso','Você aprendeu a montar uma planilha que presta.',{intel:8}],['Dormir até meio-dia','Acordou novo.',{saude:4,feliz:4}]]},
  {i:[18,70], t:'Carteira no chão', q:'Tem uma carteira cheia na calçada, com documento dentro.', o:[['Devolver','A dona chorou de alívio e espalhou a história. Seu nome subiu.',{feliz:10,rep:6}],['Ficar com o dinheiro','Ninguém viu. Você viu.',{din:3,feliz:-10}]]},
  {i:[18,60], t:'Amigo pede dinheiro emprestado', q:'Ele jura que paga no fim do mês.', o:[['Emprestar','Pagou no dia e trouxe bolo.',{feliz:8,rep:3},.55,'Sumiu, bloqueou e postou foto na praia.',{din:-3,feliz:-6}],['Dizer que não dá','Ele ficou chateado, mas entendeu.',{feliz:-2}]]},
  {i:[18,45], t:'Tatuagem', q:'Tem um estúdio novo com promoção.', o:[['Fazer','Ficou linda. Todo mundo pergunta onde foi.',{apar:7,feliz:5,din:-1},.75,'Era para ser um leão. Parece um cachorro.',{apar:-5,feliz:-4,din:-1}],['Pensar melhor','Você guardou o dinheiro.',{intel:2}]]},
  {i:[18,80], t:'Gripe forte', q:'Febre, corpo mole e o trabalho chamando.', o:[['Descansar de verdade','Dois dias de cama e pronto.',{saude:5,feliz:-2}],['Trabalhar assim mesmo','Você aguentou, mas pagou no corpo.',{din:1,saude:-12}]]},
  {i:[20,65], t:'Proposta de sociedade', q:'Um primo quer abrir uma barraca de açaí com você.', o:[['Entrar na sociedade','Verão lotado. Deu lucro.',{din:7,feliz:6},.5,'Choveu o mês inteiro. Prejuízo dividido por dois.',{din:-4,feliz:-5}],['Recusar','Seu primo achou outro sócio.',{}]]},
  {i:[18,75], t:'Domingo de sol', q:'Praia cheia e nenhum compromisso.', o:[['Correr na areia','Você voltou acabado e feliz.',{forma:8,saude:4,feliz:4}],['Peixe frito e rede','Um dia perfeito.',{feliz:10,forma:-3}]]},
  {i:[18,60], t:'Multa injusta', q:'Chegou uma multa de um lugar onde você nunca passou.', o:[['Recorrer com provas','Você juntou foto e horário. Cancelada.',{intel:5,feliz:4},.65,'Recurso negado. Pagou e ainda perdeu a tarde.',{din:-2,feliz:-5}],['Pagar logo','Menos dor de cabeça.',{din:-2}]]},
  {i:[25,55], t:'Vaga de liderança', q:'Pediram um voluntário para tocar um projeto difícil no bairro.', o:[['Assumir','Deu trabalho e deu certo. Agora te chamam pelo nome.',{rep:12,intel:5,saude:-3},.6,'Você bancou o herói sozinho e cansou.',{saude:-8,feliz:-5,intel:3}],['Ajudar sem liderar','Você somou sem se matar.',{rep:3,feliz:3}]]},
  {i:[18,80], t:'Cachorro perdido', q:'Um caramelo te segue há três quadras.', o:[['Adotar','Agora ele dorme no pé da cama.',{feliz:15,din:-1}],['Achar o dono','O dono era uma criança. Você ganhou um desenho.',{feliz:9,rep:4}]]},
  {i:[30,80], t:'Exame de rotina', q:'Faz tempo que você não vai ao médico.', o:[['Fazer todos','Pegou uma coisinha no começo. Tratou e sumiu.',{saude:12,din:-1}],['Deixar para depois','O depois chegou com juros.',{saude:-9}]]},
  {i:[18,60], t:'Vídeo viral', q:'Gravaram você escorregando na feira. Um milhão de visualizações.', o:[['Entrar na brincadeira','Virou figurinha e rendeu publicidade.',{din:5,feliz:8,apar:3}],['Pedir para tirar do ar','Tiraram. Sobraram só três mil cópias.',{feliz:-5}]]},
  {i:[18,70], t:'Rifa do bairro', q:'Prêmio: uma moto. Número custa pouco.', o:[['Comprar dez números','Deu o seu! Você vendeu a moto na hora.',{din:12,feliz:12},.12,'Deu o número do vizinho. De novo.',{din:-1,feliz:-1}],['Passar','Você sabe fazer conta.',{intel:3}]]},
  {i:[22,60], t:'Vizinho barulhento', q:'Pagode de segunda a segunda às 2h.', o:[['Conversar numa boa','Ele baixou o som e te chamou para o churrasco.',{feliz:7,rep:3},.7,'Ele aumentou o som.',{feliz:-8,saude:-3}],['Comprar protetor de ouvido','Silêncio por poucos reais.',{saude:3}]]},
  {i:[18,50], t:'Corrida de rua', q:'10 km na Avenida Litorânea.', o:[['Correr','Medalha no peito e bolha no pé.',{forma:10,saude:5,feliz:6}],['Assistir com um coco na mão','Torcer também cansa.',{feliz:4}]]},
  {i:[25,65], t:'Pirâmide disfarçada', q:'"Renda extra, seja seu próprio chefe, é só trazer cinco pessoas."', o:[['Fazer as contas e sair fora','No terceiro nível já faltava gente no planeta.',{intel:8}],['Entrar','Você é a base da pirâmide.',{din:-6,feliz:-8}]]},
  {i:[35,70], t:'Dor nas costas', q:'Anos de cadeira ruim cobraram a conta.', o:[['Fisioterapia e alongamento','Três semanas e você voltou a amarrar o tênis sem gemer.',{saude:8,forma:4,din:-1}],['Remédio e segue','Passou. Por enquanto.',{saude:-6}]]},
  {i:[18,40], t:'Banda de garagem', q:'Falta alguém para tocar no bar da Orla.', o:[['Subir no palco','A plateia cantou junto.',{feliz:12,apar:4,din:1},.7,'O som falhou no refrão. Mesmo assim, aplaudiram.',{feliz:3}],['Ficar na mesa','Você bateu palma no contratempo.',{feliz:4}]]},
  {i:[40,60], t:'Crise da meia-idade', q:'Você se pegou olhando moto e jaqueta de couro.', o:[['Comprar a jaqueta','Ficou estiloso, sim.',{apar:6,feliz:8,din:-3}],['Começar a caminhar todo dia','A melhor ideia da década.',{saude:9,forma:6,feliz:5}]]},
  {i:[20,75], t:'Herança inesperada', q:'Uma tia distante deixou uma caixa para você.', o:[['Abrir','Relógio antigo. O colecionador pagou bem.',{din:8,feliz:5},.6,'Cartas de amor e uma receita de bolo. Valeu mais.',{feliz:12}],['Dar para a família','Todos ficaram em paz.',{feliz:7,rep:4}]]},
  {i:[18,70], t:'Debate na mesa do bar', q:'Dois amigos quase brigam por uma conta errada.', o:[['Mostrar o cálculo no guardanapo','Eles se abraçaram e você não pagou a conta.',{intel:4,feliz:5,rep:2}],['Pedir mais uma porção','A comida resolveu.',{feliz:4,forma:-2}]]},
  {i:[18,65], t:'Golpe no celular', q:'"Aqui é do seu banco, confirme a senha."', o:[['Desligar e ligar para o banco','Era golpe. Você ainda avisou a rua toda.',{intel:6,rep:4}],['Confirmar','O saldo sumiu em dois minutos.',{din:-7,feliz:-10}]]},
  {i:[55,90], t:'Aprender algo novo', q:'Abriram uma turma de violão para a terceira idade.', o:[['Entrar','Três acordes e um público fiel.',{feliz:12,intel:6}],['Ficar no dominó','Você é imbatível.',{feliz:7}]]},
  {i:[60,95], t:'Escada de casa', q:'O corrimão está bambo faz meses.', o:[['Consertar hoje','Cinco minutos que valeram por cinco anos.',{saude:6}],['Semana que vem','Você achou o degrau solto com o pé.',{saude:-14}]]},
  {i:[18,60], se:v => v.par, t:'Aniversário de namoro', q:'A data chegou e você quase esqueceu.', o:[['Jantar na Orla','Noite linda, com direito a brisa.',{feliz:12,din:-2,amor:10}],['Mandar mensagem','Respondeu com um joinha.',{feliz:-4,amor:-8}]]},
  {i:[20,80], se:v => v.filhos.length, t:'Apresentação na escola', q:'Seu filho vai ser uma árvore na peça, no meio do seu turno.', o:[['Ir assistir','A melhor árvore do Maranhão.',{feliz:14,din:-1}],['Pedir para gravarem','O vídeo saiu tremido. O olhar dele também.',{feliz:-9,din:1}]]},
  {i:[22,70], se:() => S.tipo, t:'Funcionário pede aumento', q:'Ele é bom e recebeu proposta de fora.', o:[['Dar o aumento','Ficou e puxou a equipe junto.',{din:-3,rep:6,fichas:2}],['Negar','Ele saiu na sexta. O serviço dele ficou para você.',{feliz:-4,rep:-3}]]},
  {i:[22,70], se:() => S.tipo, t:'Fiscal na porta', q:'Visita surpresa da segurança do trabalho.', o:[['Abrir tudo e mostrar os papéis','PGR em dia. Ele elogiou.',{rep:8,feliz:5,intel:3}],['Pedir para voltar outro dia','Ele voltou. Com mais dois.',{din:-5,feliz:-6}]]},
  {i:[18,80], t:'Enchente na rua', q:'A água subiu e o vizinho está ilhado.', o:[['Ajudar com o barco de um amigo','Tirou três famílias. Saiu no jornal.',{rep:12,feliz:8,saude:-4}],['Ligar para os bombeiros','Chegaram em vinte minutos.',{rep:3,feliz:3}]]},
  {i:[18,55], t:'Convite para jogar bola', q:'Falta um no time e o campo já está pago.', o:[['Jogar no ataque','Dois gols e nenhum deles contra.',{feliz:9,forma:6},.7,'Torceu o tornozelo comemorando o gol dos outros.',{saude:-9,feliz:2}],['Ir de goleiro','Fechou o gol. Ou quase.',{feliz:7,forma:4}]]},
  {i:[30,65], t:'Terreno barato demais', q:'Metade do preço, só hoje, sem escritura.', o:[['Pedir a matrícula no cartório','O terreno era de outra pessoa. Você escapou.',{intel:8}],['Fechar negócio','Você é dono de um lote que não existe.',{din:-9,feliz:-10}]]},
];
const EPITAFIO = v => v.at.feliz > 75 ? 'Viveu do jeito que quis.' : v.at.intel > 80 ? 'Sempre tinha uma resposta, quase sempre certa.' : S.rep > 60 ? 'A rua inteira parou para se despedir.' : v.filhos.length > 2 ? 'Deixou a casa cheia.' : 'Trabalhou muito e descansou pouco.';
const NOMES_F = ['Alice','Miguel','Laura','Heitor','Cecília','Davi','Maria Clara','Gael','Lívia','Bento','Isis','João Pedro'];

/* ---------- ÔNIBUS: paradas e linhas ----------
   parada: [nome, x, z do abrigo, giro]; linha: volta completa em mão direita, na ordem em que o ônibus anda */
const PARADAS = [['Residencial Aurora',-128,79,Math.PI],['Orla dos Quiosques',-28,79,Math.PI],['Orla do Farol',96,79,Math.PI],['Porto',170.2,-34,-Math.PI/2],['Supermercado e Roupas',55,-9.6,0],['Clínica e Restaurante',-54,-9.6,0],['Igreja e Museu',-170.2,34,Math.PI/2],
  ['Prefeitura e Concessionária',-54,9.6,Math.PI],['Estúdio e Usina',104,9.6,Math.PI],['Avenida Norte',-84,-98.6,0],['Casas do Oeste',-170.2,-44,Math.PI/2],['Avenida Norte Leste',84,-81.4,Math.PI],['Avenida Nova Leste',84,-218.6,0],['Avenida Nova Oeste',-84,-218.6,0]];
const LINHAS = [{n:'Orla', cor:'#1746a8', v:[[-164.5,73.5],[164.5,73.5],[164.5,-3.5],[-164.5,-3.5]], p:[0,1,2,4,5,6]}, {n:'Centro', cor:'#e3262e', v:[[-164.5,3.5],[164.5,3.5],[164.5,-93.5],[-164.5,-93.5]], p:[7,8,3,9,10]}, {n:'Avenida Nova', cor:'#0b7d3f', v:[[-164.5,-86.5],[164.5,-86.5],[164.5,-213.5],[-164.5,-213.5]], p:[11,12,13]}];


/* PERGUNTAS.JS — banco de perguntas da faculdade. Formato: [pergunta, certa, errada, errada].
   São perguntas de primeira aula: dá para responder com o dia a dia ou com um pouco de lógica. */
const PERGUNTAS = {
  geral:[['Uma camisa de R$ 80 está com 25% de desconto. Quanto sai?','R$ 60','R$ 75','R$ 55'],['Quanto é 10% de 200?','20','10','2'],['Qual palavra está escrita certa?','Exceção','Excessão','Esceção'],['Se 1 pão custa R$ 1, quanto custam 6?','R$ 6','R$ 5','R$ 7'],['Quantos minutos tem uma hora e meia?','90','60','120'],['A que temperatura a água ferve ao nível do mar?','100 °C','50 °C','200 °C'],['Qual é a capital do Maranhão?','São Luís','Teresina','Belém'],['Qual é a metade de 50?','25','20','30'],['Quantos dias tem uma semana?','7','5','10'],['Qual é o maior planeta do Sistema Solar?','Júpiter','Terra','Marte'],['Quanto é 7 × 8?','56','54','64'],['O oposto de "antigo" é...','novo','velho','grande'],['Qual destes é um estado do Nordeste?','Ceará','Paraná','Goiás'],['Quantos lados tem um triângulo?','3','4','5'],['Você pagou R$ 12 com uma nota de R$ 20. Qual o troco?','R$ 8','R$ 7','R$ 12'],['Qual é a língua mais falada no Brasil?','Português','Espanhol','Inglês'],['O Sol nasce em qual direção?','Leste','Oeste','Sul'],['Quantos meses tem um ano?','12','10','11'],['Qual é o plural de "pão"?','Pães','Pãos','Pões'],['Um carro a 60 km/h anda quanto em 1 hora?','60 km','30 km','120 km'],['Qual destes é um mamífero?','Golfinho','Tubarão','Sardinha'],['Qual é o resultado de 100 − 37?','63','73','67'],['Gelo é água em qual estado?','Sólido','Líquido','Gasoso'],['Quantas vogais tem o alfabeto?','5','7','3']],
  tecnico:[['Qual é a unidade de corrente elétrica?','Ampère','Litro','Metro'],['O que desarma quando há um curto-circuito?','Disjuntor','Lâmpada','Tomada'],['Antes de mexer na fiação, o certo é...','desligar o disjuntor','molhar as mãos','aumentar a luz'],['Qual material conduz bem a eletricidade?','Cobre','Borracha','Madeira'],['Qual material isola?','Borracha','Alumínio','Cobre'],['A tensão da tomada se mede em...','volts','quilos','graus'],['Qual ferramenta mede tensão?','Multímetro','Trena','Martelo'],['Qual lâmpada gasta menos energia?','LED','Incandescente','As duas gastam igual'],['O fio terra serve para...','proteger de choque','deixar a luz mais forte','economizar fio'],['Fio fino demais para o chuveiro pode...','esquentar e derreter','esfriar a água','desligar a rua'],['Luva de borracha protege de...','choque elétrico','barulho','poeira'],['Uma pilha fornece corrente...','contínua','alternada','nenhuma'],['O interruptor serve para...','ligar e desligar','medir a conta','guardar energia']],
  engenharia:[['Lei de Ohm: corrente = tensão ÷ resistência. Com 12 V e 4 Ω, dá...','3 A','8 A','16 A'],['Qual aparelho aumenta ou abaixa a tensão da rua?','Transformador','Ventilador','Lâmpada'],['Potência se mede em...','watts','litros','segundos'],['Potência = tensão × corrente. 10 V × 2 A dá...','20 W','12 W','5 W'],['Placa solar transforma luz em...','eletricidade','vento','água quente'],['O motor elétrico transforma eletricidade em...','movimento','luz','som'],['A conta de luz cobra o consumo em...','kWh','km/h','kg'],['Energia do vento se chama...','eólica','solar','nuclear'],['Se a resistência aumenta e a tensão é a mesma, a corrente...','diminui','aumenta','dobra'],['Uma usina hidrelétrica usa a força da...','água','gasolina','areia'],['Duas lâmpadas em paralelo: se uma queima, a outra...','continua acesa','apaga','explode'],['O símbolo Ω representa...','resistência','tempo','peso'],['O capacitor serve para...','guardar carga','esquentar água','medir distância']],
  gastronomia:[['Al dente é o ponto de quê?','Massa','Carne','Bolo'],['Para não contaminar a salada com frango cru, use...','tábuas separadas','a mesma faca sem lavar','mais sal'],['Arroz de cuxá leva qual folha?','Vinagreira','Couve','Alface'],['Antes de cozinhar, a primeira coisa é...','lavar as mãos','provar o prato','ligar a TV'],['O que faz o pão crescer?','Fermento','Sal','Açúcar mascavo'],['Carne que sobrou deve ir para...','a geladeira','o armário','a janela'],['Qual destes é um tempero?','Cominho','Macarrão','Feijão'],['Assar é cozinhar no...','forno','congelador','liquidificador'],['Guacamole é feito de...','abacate','tomate seco','batata'],['Clara em neve é feita com...','ovo','leite','farinha'],['Peixe fresco tem olho...','brilhante','branco e fundo','sem cor'],['Juçara é parecida com qual fruta?','Açaí','Abacaxi','Melancia'],['Óleo pegando fogo na panela: o certo é...','tampar a panela','jogar água','abanar']],
  administracao:[['Entrou R$ 900 e saiu R$ 650. Qual o lucro?','R$ 250','R$ 350','R$ 1.550'],['Anotar o que entra e sai de dinheiro é controlar o...','caixa','estoque','crachá'],['O que atrai cliente de volta?','Bom atendimento','Fila grande','Preço escondido'],['Quem guarda a mercadoria cuida do...','estoque','marketing','telhado'],['Lucro de R$ 20 numa venda de R$ 100 é...','20%','80%','5%'],['Gastar mais do que ganha todo mês gera...','dívida','lucro','estoque'],['Divulgar a loja é trabalho do...','marketing','almoxarifado','porteiro'],['Uma meta boa precisa de...','prazo','segredo','sorte'],['Aluguel da loja é um custo...','fixo','de sorte','zero'],['Dividir tarefas com a equipe é...','delegar','demitir','atrasar'],['Comprar por R$ 5 e vender por R$ 8 dá quanto por peça?','R$ 3','R$ 13','R$ 5'],['O produto acabou e tem cliente querendo. Faltou...','repor o estoque','pintar a parede','trocar o nome'],['Nota fiscal serve para...','registrar a venda','enfeitar a sacola','dar desconto']],
  educacao:[['Qual parte do corpo mais trabalha no agachamento?','Pernas','Braços','Pescoço'],['Antes do treino pesado vem o...','aquecimento','jejum','sono'],['Beber água no treino serve para...','repor o suor','ganhar músculo','ficar mais pesado'],['Flexão de braço trabalha mais o...','peito','joelho','tornozelo'],['Depois do treino, o músculo cresce com...','descanso e comida','mais três treinos seguidos','ficar sem dormir'],['Corrida melhora principalmente o...','fôlego','cabelo','ouvido'],['Alongar ajuda na...','flexibilidade','visão','audição'],['Barra fixa trabalha mais as...','costas','canelas','orelhas'],['Dor forte durante o exercício: o certo é...','parar','acelerar','prender o ar'],['Quantos jogadores um time de futebol tem em campo?','11','9','15'],['O coração acelera no exercício porque o corpo pede mais...','oxigênio','açúcar no café','sombra'],['Qual destes é exercício aeróbico?','Caminhada','Dormir','Jogar xadrez'],['Abdominal trabalha a região da...','barriga','mão','nuca']],
  computacao:[['Quantos bits tem um byte?','8','10','2'],['Um laço de repetição serve para...','repetir uma tarefa','apagar a tela','mudar a fonte'],['Verdadeiro E falso dá...','falso','verdadeiro','talvez'],['O erro num programa se chama...','bug','chip','pixel'],['Qual destas é uma senha mais forte?','Mar7!coco#22','123456','senha'],['O que guarda os arquivos quando o computador desliga?','SSD','Monitor','Teclado'],['Uma variável serve para...','guardar um valor','imprimir papel','ligar o wi-fi'],['"SE chover, leve guarda-chuva" é uma...','condição','repetição','imagem'],['A tela é formada por pontinhos chamados...','pixels','bits','cabos'],['Fazer backup é...','guardar uma cópia','apagar tudo','formatar'],['Qual destes é um navegador?','Chrome','Excel','Teclado'],['O cérebro do computador é o...','processador','mouse','gabinete'],['E-mail pedindo sua senha do banco é...','golpe','promoção','atualização']],
  economia:[['Muita gente quer e tem pouco para vender. O preço...','sobe','cai','não muda'],['Inflação é quando os preços...','sobem no geral','caem no geral','ficam parados'],['Não pôr todo o dinheiro num lugar só é...','diversificar','apostar','gastar'],['10% de R$ 1.000 são...','R$ 100','R$ 10','R$ 110'],['Dinheiro guardado para emergência se chama...','reserva','multa','dívida'],['Ação é um pedacinho de uma...','empresa','casa','lei'],['Ação comprada a R$ 10 e vendida a R$ 12. Ganho?','R$ 2','R$ 22','R$ 10'],['Pagar só o mínimo do cartão gera...','juros','desconto','lucro'],['Qual é a moeda do Brasil?','Real','Peso','Dólar'],['Investimento que promete dobrar em uma semana é provavelmente...','golpe','poupança','imposto'],['Renda é o dinheiro que você...','recebe','perde','deve'],['Imposto vai para o...','governo','vizinho','síndico'],['Se a safra foi ótima e sobra tomate, o preço...','cai','sobe','dobra']],
  medicina:[['Qual órgão bombeia o sangue?','Coração','Fígado','Estômago'],['Qual órgão filtra o sangue e forma a urina?','Rim','Pulmão','Coração'],['Quantos pulmões tem uma pessoa?','2','1','4'],['Por onde o ar entra no corpo?','Nariz','Ouvido','Umbigo'],['Qual a temperatura normal do corpo?','Perto de 36,5 °C','Perto de 30 °C','Perto de 42 °C'],['A vacina serve para...','prevenir doença','tirar mancha','dar sono'],['Lavar bem um corte pequeno ajuda a evitar...','infecção','fome','gripe'],['O osso da perna que é o maior do corpo é o...','fêmur','dedo','queixo'],['Quem protege o corpo contra micróbios?','Glóbulos brancos','Cabelos','Unhas'],['A dengue é passada por um...','mosquito','gato','pombo'],['O cálcio fortalece os...','ossos','cabelos','óculos'],['O estetoscópio serve para...','ouvir o coração','medir a altura','ver os dentes'],['Onde os alimentos são digeridos primeiro?','Na boca','No pé','No pulmão'],['SAMU atende em qual número?','192','100','181']]
};

/* ---------- créditos mostrados dentro do jogo (o texto completo está em CREDITS.md): [o quê, de quem, licença, endereço] ---------- */
const CREDITOS = [
  ['Pessoas e animações','Microsoft Rocketbox, convertidas por ch-bas. Poses adaptadas','MIT','https://github.com/microsoft/Microsoft-Rocketbox'],
  ['Corpo, rosto, roupas e cabelos do criador','MakeHuman e MPFB2, com peças de MargaretToigo, Cortu, RehmanPolanski, culturalibre e sonntag78','CC0','https://www.makehumancommunity.org'],
  ['Doze cabelos do criador','Elvaerwyn, comunidade MakeHuman. Malha reduzida e cor trocada','CC BY 4.0','https://www.makehumancommunity.org'],
  ['Montagem do corpo','HumanForge','MIT','https://github.com/abdulrehman043/humanforge'],
  ['Carros, móveis, comidas, animais e objetos','Mint e Poly Haven, pelo acervo ChrisWu132/real-3d-models','CC0','https://github.com/ChrisWu132/real-3d-models'],
  ['Monstros, barcos e objetos de viagem','Mint, pelo acervo free-low-poly-models','CC0','https://github.com/mintdotgg/free-low-poly-models'],
  ['Bases e planetas do espaço','Quaternius, Ultimate Space Kit','CC0','https://quaternius.com'],
  ['Texturas','ambientCG','CC0','https://ambientcg.com'],
  ['Texturas, plantas e móveis','Poly Haven','CC0','https://polyhaven.com'],
  ['Sons de rua, mar, motor e passos','Meta Open Sound','CC0','https://github.com/facebookincubator/Meta-open-sound'],
  ['Caixa, moedas, cliques e avisos','wyzowl, sfx-kit','CC0','https://github.com/wyzowl/sfx-kit'],
  ['Música Bossa Shop Theme','SpringySpringo','CC0','https://opengameart.org/content/bossa-shop-theme-in-low-fi-and-hd'],
  ['Música Bossa Town','KarateStudios','CC0','https://opengameart.org/content/bossa-town'],
  ['Música Chill Jazz','Pro Sensory','CC0','https://opengameart.org/content/chill-jazz'],
  ['Filmes da TV e do cinema','Blender Foundation, Blender Studio. Reduzidos para abrir rápido','CC BY','https://studio.blender.org'],
  ['Letras Lilita One e Rubik','Juan Montoreano; Hubert e Fischer','OFL 1.1','https://fonts.google.com'],
  ['Contorno dos países no globo','Natural Earth, pelo pacote world-atlas de Mike Bostock','Domínio público e ISC','https://www.naturalearthdata.com'],
  ['Músicas da balada e do show','Geradas pelo próprio jogo','Original','https://preeduuu.github.io/cade-caca-objetos/rua-do-lucro/'],
  ['Motor 3D','three.js','MIT','https://threejs.org']
];
