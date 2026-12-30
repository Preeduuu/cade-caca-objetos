// Um desafio por dia, igual para todo mundo. Perdeu o dia? Não perde nada: amanhã tem outro.
const LISTA = [
  { texto: 'Espante o pombo antes dele sujar o carro', feito: (r) => r.espantou },
  { texto: 'Ache os 3 objetos perdidos na lama', feito: (r) => r.achados >= 3 },
  { texto: 'Ganhe 3 estrelas num carro', feito: (r) => r.estrelas === 3 },
  { texto: 'Use o turbo 3 vezes no mesmo carro', feito: (r) => r.turbos >= 3 },
  { texto: 'Limpe embaixo antes de qualquer outra parte', feito: (r) => r.primeira === 5 },
];
export const PREMIO = 60;
export const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const desafioDoDia = () => { const d = new Date(); return LISTA[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % LISTA.length]; };
