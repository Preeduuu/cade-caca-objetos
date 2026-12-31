// TODOS os números que mudam a sensação do jogo ficam aqui. Medidas em metros e segundos.
export const VERSAO = 'nptg-1';

export const PARTIDA = {
  tempo: 360,            // duração da noite
  provasNoMapa: 8,       // quantas aparecem, sorteadas
  provasParaSair: 5,     // quantas o grupo precisa filmar
  segundosFilmando: 2.6, // tempo com a prova no quadro
  distanciaProva: 5.5,
  armarios: 7,           // esconderijos por partida, sorteados
  pilhas: 7,
  pilhaVolta: 28,        // a pilha reaparece (em outro lugar) depois disto
  vantagem: 12,          // o monstro fica parado no começo
  maxJogadores: 5,
};
export const VITIMA = {
  andar: 1.75, correr: 3.25, folego: 4.2, recupera: 0.55, raio: 0.24, olhos: 1.58,
  fov: 74, fovFilmando: 58,
  bateriaParada: 0.32,   // % por segundo só de estar ligada
  bateriaFilmando: 3.6,  // % por segundo gravando
  lanternaDura: 3, lanternaMinima: 99, lanternaDeixa: 12,
  ferido: 4.5,           // depois do primeiro golpe, corre mais por este tempo
};
export const MONSTRO = {
  andar: 2.05, correr: 3.5, raio: 0.28, olhos: 1.72, fov: 70,
  alcance: 1.65, golpeEspera: 1.5, depoisDoGolpe: 2.6, ofuscado: 1.6,
  poderEspera: 24, ouvir: { andar: 4.5, correr: 13, armario: 9, celular: 30, derrubar: 26 },
};
export const FANTASMA = { andar: 2.7, energia: 100, recupera: 5.5, derrubar: 34, susto: 48, puxarDura: 1.5 };
export const QUIETO = 26;  // segundos parado até o celular da vítima vibrar e entregar o lugar

export const MONSTROS = {
  ana: { nome: 'Ana Jansen', mapa: 'rua', arquivo: 'ana', poder: 'Carruagem',
    frase: 'Sexta-feira, meia-noite. Quem ouve os cascos fecha a janela. Vocês estão na rua.', dica: 'Carruagem: 9 segundos voando pelas ruas largas. Não cabe nos becos.' },
  manguda: { nome: 'A Manguda', mapa: 'casarao', arquivo: 'manguda', poder: 'Vulto',
    frase: 'No tempo dos lampiões, diziam que ela esvaziava as ruas de São Luís.', dica: 'Vulto: some no ar e anda mais rápido por 4 segundos. Não ataca enquanto está sumida.' },
  loira: { nome: 'A Loira do Banheiro', mapa: 'escola', arquivo: 'loira', poder: 'Espelho',
    frase: 'Três descargas, três chutes na porta. Ninguém devia ter feito a quarta.', dica: 'Espelho: entra num reflexo e sai perto de quem fez barulho por último.' },
};
export const VELA = { quantas: 4, dura: 28, volta: 45 }; // ilumina muito, mas vira osso e entrega onde você está
export const MAPAS = {
  rua: { nome: 'Rua Grande', lugar: 'Centro Histórico, sexta-feira', monstro: 'ana', ano: '1889', chuva: false, tempo: 480, provas: 10, meta: 7, pilhas: 12, armarios: 13, neblina: .021 },
  casarao: { nome: 'O Casarão', lugar: 'Centro Histórico, São Luís', monstro: 'manguda', ano: '1987', chuva: true },
  escola: { nome: 'O Colégio', lugar: 'Unidade fechada em 1994', monstro: 'loira', ano: '1994', chuva: false },
};
export const PESSOAS = [
  { arq: 'Female_Adult_09', sexo: 'female', nome: 'Bia' }, { arq: 'Male_Adult_12', sexo: 'male', nome: 'Léo' },
  { arq: 'Female_Adult_01', sexo: 'female', nome: 'Carol' }, { arq: 'Male_Adult_13', sexo: 'male', nome: 'Davi' },
  { arq: 'Male_Adult_08', sexo: 'male', nome: 'Ruan' },
];
export const PROVAS = {   // o que o celular escreve quando a prova é filmada
  cadeira: 'Cadeira balançando sozinha', tv: 'TV ligada sem tomada', manequim: 'O manequim virou', urso: 'O urso mudou de lugar',
  radio: 'Voz no rádio', relogio: 'Relógio andando para trás', escrita: 'Recado na parede', globo: 'Globo girando',
  telefone: 'Telefone fora do gancho', camera: 'Filmadora de outra vítima', livros: 'Livros no ar', vela: 'Velas acesas em roda', cadeirarodas: 'Cadeira de rodas andando',
};
export const RECADOS = ['ELA TÁ ATRÁS DE TI', 'NÃO APAGA A LUZ', 'EU AINDA TÔ AQUI', 'PARA DE GRAVAR', 'CONTA QUANTOS VOCÊS SÃO', 'ELA OUVE', 'NÃO ABRE O ARMÁRIO'];
export const MENSAGENS = ['Achei uma!', 'Ela tá aqui!', 'Corre!', 'Vem pra cá', 'Preciso de pilha', 'Cadê vocês?'];

// Banco ao vivo do Firebase: o mesmo projeto do Cadê? e do Lavou Tá Novo.
export const VERSAO_SDK = '13.5.1';
export const FIREBASE = {
  apiKey: 'AIzaSyBtHAbXVdU35-RhNBekHtnhHa5oHCiigUM',
  authDomain: 'cade-caca-objetos.firebaseapp.com',
  databaseURL: 'https://cade-caca-objetos-default-rtdb.firebaseio.com',
  projectId: 'cade-caca-objetos',
  appId: '1:285662061736:web:b397e08b70e31e6ea3ce9d',
};
