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
