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

/* ---------- ROUPAS ---------- */
const ACC = ['', 'Óculos aviador', 'Chapéu', 'Coroa de ouro', 'Capacete', 'Fone de DJ'];
const CORES = ['#f4f5f6','#1d1f23','#c0392b','#2f74d0','#2f9e58','#e2a100','#7a4bd6','#d94f8a','#e2762b','#1f3a5f','#7d5a3c','#159a8c'];
const ROUPAS = []; /* itens da loja: [id, nome, preço, mudança no visual] */
[[1,120],[4,60],[2,260],[5,400],[3,250000]].forEach(a => ROUPAS.push({id:'ac'+a[0], n:ACC[a[0]], pr:a[1], g:'Acessórios', c:{ac:a[0]}}));
[['ct','Parte de cima',40],['cp','Parte de baixo',40],['cs','Calçado',30]].forEach(a => CORES.forEach((c, i) => ROUPAS.push({id:a[0]+i, n:'', pr:a[2] + i * 15, g:a[1], c:{[a[0]]:c}, cor:c})));
[['ct','#ffcf33','Camisa dourada',50000],['ct','#22e0ff','Camisa neon',80000],['cs','#ffcf33','Tênis de ouro',60000],['cp','#22e0ff','Calça neon',80000]].forEach((a, i) => ROUPAS.push({id:'lux'+i, n:a[2], pr:a[3], g:'Luxo', c:{[a[0]]:a[1]}, cor:a[1]}));
[['Sports_Male_04','Atleta',300],['Sports_Female_02','Corredora',300],['Gardener_Male_01','Jardineiro',350],['Delivery_Male_01','Lenhador',500],['Chef_Female_01','Chef',900],['Construction_Male_03','Eletricista',1200],['Construction_Female_01','Engenheira',1500],['Security_Male_01','Segurança',2500],['Medical_Male_04','Cirurgião',6000],['Medical_Female_02','Médica',6000],['Business_Female_02','Executiva',15000],['Business_Male_05','Investidor',20000],['Business_Female_01','Diretora',40000],['Business_Male_01','Magnata',60000],['Fire_Male_06','Bombeiro',90000],['Pilot_Male_03','Comandante',250000],['Pilot_Female_02','Comandante de voo',250000]].forEach(a => ROUPAS.push({id:'v'+a[0], n:a[1], pr:a[2], g:'Visual completo', c:{p:a[0]}, foto:a[0]}));

const CARROS = [
  {n:'Scooter', f:'modern_commuter_scooter', v:15, tq:25, pr:1200, moto:1}, {n:'Hatch 1.0', f:'hatchback_car', v:18, tq:50, pr:6000}, {n:'Táxi antigo', f:'vintage_yellow_taxi', v:19, tq:60, pr:22000}, {n:'Furgão de entregas', f:'compact_cargo_van', v:19, tq:80, pr:70000, carga:2},
  {n:'Jipe 4x4', f:'off_road_4x4_vehicle', v:23, tq:90, pr:400000}, {n:'Moto café racer', f:'cafe_racer_motorcycle', v:32, tq:40, pr:2.5e6, moto:1}, {n:'SUV', f:'blue_suv', v:27, tq:90, pr:1.5e7}, {n:'Picape elétrica', f:'electric_pickup_truck', v:31, tq:140, pr:2e8, carga:2}, {n:'Sedã executivo', f:'black_sedan_car', v:37, tq:110, pr:4e9}, {n:'Sedã de ouro', f:'black_sedan_car', v:44, tq:200, pr:2e11, cor:'#ffb21a'},
  /* novos sempre no fim: o número de cada um fica guardado no save. e = tamanho, alt = altura do banco (motos) */
  {n:'Tuk-tuk', f:'auto_rickshaw', v:13, tq:30, pr:3500, ab:[.42,.18]}, {n:'Moto custom', f:'cruiser_motorcycle', v:28, tq:45, pr:9e5, moto:1, alt:.66}, {n:'Ambulância', f:'box_ambulance_truck', v:24, tq:120, pr:1.5e6, carga:2}, {n:'Viatura antiga', f:'police_patrol_car', v:30, tq:90, pr:6e6},
  {n:'Caminhão monstro', f:'monster_truck', v:27, tq:160, pr:6e7}, {n:'Esportivo', f:'sports_sedan', v:36, tq:90, pr:9e8}, {n:'Carro de arrancada', f:'racing_car', v:41, tq:70, pr:3e10}, {n:'Fórmula da ilha', f:'futuristic_race_car', v:50, tq:110, pr:1.5e12}];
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
