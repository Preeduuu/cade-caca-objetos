// TODOS os números que mudam a sensação do jogo ficam aqui.
// Medidas em metros. O carro tem uns 3,8 m de comprimento na escala 1.

export const ESCALA_PACOTE = 4;          // o pacote KayKit é em miniatura; x4 vira tamanho real
export const PARTE_PRONTA = 0.93;        // fração limpa que dá uma parte do carro por pronta

export const TAMANHOS = {                // tamanho do carro no modo andando
  medio:   { escala: 0.5,  area: [2.5, 3.5], nome: 'Médio',   espaco: '2,5 x 3,5 m' },
  pequeno: { escala: 0.33, area: [2.1, 2.8], nome: 'Pequeno', espaco: '2,1 x 2,8 m' },
};

// O jato. raio = tamanho da mancha de água; forca = rapidez na lama grossa;
// encardido = rapidez na camada fina que sobra depois da lama.
export const JATO_TOQUE = { raio: 0.3, forca: 3.4, encardido: 1.6 };
export const JATO_PERTO = { raio: 0.19, forca: 3.5, encardido: 2.2 };   // modo andando, de perto
export const JATO_LONGE = { raio: 0.42, forca: 1.8, encardido: 0.25 };  // modo andando, de longe
export const DISTANCIA  = { perto: 0.4, longe: 1.4, alcance: 3.5 };     // metros reais, do celular ao carro

// abaixo deste valor a lama grossa vira "encardido"
export const LAMA_SOLTA = 0.35;

// No toque, a mira fica acima do dedo e gruda no carro quando você erra por pouco (em pixels)
export const DEDO = { acima: 46, ima: 90 };

export const PAGAMENTO = { base: 45, achado: 5, pombo: 10, gorjeta: [0, 10, 25] };  // gorjeta com 1, 2 e 3 estrelas
export const ESTRELAS = { tres: 100, duas: 150 };        // segundos
export const TURBO = { paraEncher: 1000, dura: 4, raio: 1.3, forca: 2.2, encardido: 2.2 };
export const POMBO = { quando: 0.4, dura: 4.5, alvo: 0.5, sujeira: 0.3 };   // quando = progresso em que ele aparece

export const CLIENTES = [
  { modelo: 'car_hatchback', quem: 'raimundo',    nome: 'Seu Raimundo',  pedido: 'Peguei a estrada de Raposa. Olha o estado.', motor: { oleo: 'no fim', agua: 'ok', bateria: 'ok' } },
  { modelo: 'car_stationwagon', quem: 'lourdes', nome: 'Dona Lourdes',  pedido: 'Hoje tem batizado. Não me deixa na mão.', motor: { oleo: 'ok', agua: 'baixa', bateria: 'ok' } },
  { modelo: 'car_taxi', quem: 'zeca',         nome: 'Zeca do táxi',  pedido: 'Parado eu não ganho. Bora ligeiro.', motor: { oleo: 'preto', agua: 'ok', bateria: 'fraca' } },
  { modelo: 'car_sedan', quem: 'iara',        nome: 'Professora Iara', pedido: 'Estacionei embaixo da mangueira. Me arrependi.', motor: { oleo: 'ok', agua: 'ok', bateria: 'ok' } },
  { modelo: 'car_police', quem: 'neto',       nome: 'Sargento Neto', pedido: 'Capricha, que tem vistoria.', motor: { oleo: 'ok', agua: 'ok', bateria: 'fraca' } },
];

// Servidor da disputa ao vivo (o mesmo projeto do Cadê?). Estes dados são públicos por natureza:
// quem protege o banco são as regras do Firebase, em servidor/database.rules.json do repositório do Cadê?.
export const FIREBASE = {
  apiKey: 'AIzaSyBtHAbXVdU35-RhNBekHtnhHa5oHCiigUM',
  authDomain: 'cade-caca-objetos.firebaseapp.com',
  databaseURL: 'https://cade-caca-objetos-default-rtdb.firebaseio.com',
  projectId: 'cade-caca-objetos',
  appId: '1:285662061736:web:b397e08b70e31e6ea3ce9d',
};
export const VERSAO_SDK = '13.5.1';
