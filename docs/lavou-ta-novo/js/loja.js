// O catálogo e as regras da loja. Tudo se compra com o dinheiro ganho lavando.
// raio, forca e encardido multiplicam o jato; 1 = igual ao básico.
export const CATALOGO = {
  lavadora: { titulo: 'Lavadoras', itens: [
    { id: 'casa', nome: 'Lavadora da casa', texto: 'Velha de guerra. Não deixa na mão.', preco: 0, forca: 1, cor: '#e03a2f' },
    { id: 'azulona', nome: 'Azulona 1600', texto: 'Mais pressão, menos espera.', preco: 180, forca: 1.25, raio: 1.05, cor: '#2459a6' },
    { id: 'pro', nome: 'Profissional 2200', texto: 'A dos lava-jatos grandes.', preco: 480, forca: 1.55, raio: 1.1, cor: '#0b6b60' },
    { id: 'gasolina', nome: 'Bruta a gasolina', texto: 'Arranca lama de um ano.', preco: 980, forca: 1.95, raio: 1.15, cor: '#23302f' } ] },
  bico: { titulo: 'Bicos', itens: [
    { id: 'comum', nome: 'Bico comum', texto: 'Serve pra tudo.', preco: 0, cor: '#ffc23d' },
    { id: 'leque', nome: 'Bico leque', texto: 'Pega uma faixa larga, com menos força.', preco: 130, raio: 1.35, forca: 0.85, cor: '#0e8a78' },
    { id: 'caneta', nome: 'Bico caneta', texto: 'Fininho e forte. Pra quem tem mira.', preco: 130, raio: 0.72, forca: 1.7, encardido: 1.7, cor: '#e03a2f' },
    { id: 'rotativo', nome: 'Bico rotativo', texto: 'O jato gira: largo e forte.', preco: 420, raio: 1.2, forca: 1.3, encardido: 1.2, cor: '#2459a6' } ] },
  produto: { titulo: 'Produto na água', itens: [
    { id: 'agua', nome: 'Só água', texto: 'De graça, da rua mesmo.', preco: 0, cor: '#9ed3e6' },
    { id: 'shampoo', nome: 'Shampoo de coco', texto: 'O encardido sai mais fácil.', preco: 160, encardido: 1.5, cor: '#fff1d6' },
    { id: 'cera', nome: 'Shampoo com cera', texto: 'O encardido nem discute.', preco: 520, encardido: 2.2, cor: '#ffc23d' } ] },
};
export const PADRAO = { lavadora: 'casa', bico: 'comum', produto: 'agua' };
const achar = (tipo, id) => CATALOGO[tipo].itens.find((i) => i.id === id) ?? CATALOGO[tipo].itens[0];

// Soma o efeito de tudo que está em uso
export function equipamento(usa) {
  const itens = Object.keys(CATALOGO).map((t) => achar(t, usa[t])), vezes = (k) => itens.reduce((v, i) => v * (i[k] ?? 1), 1);
  return { raio: vezes('raio'), forca: vezes('forca'), encardido: vezes('encardido'), corLavadora: itens[0].cor, corBico: itens[1].cor };
}
// Compra ou põe em uso. Devolve 'comprou', 'usou' ou 'falta'.
export function tocar(dados, tipo, id) {
  const item = achar(tipo, id), tem = item.preco === 0 || dados.tem.includes(id);
  if (!tem && dados.dinheiro < item.preco) return 'falta';
  if (!tem) { dados.dinheiro -= item.preco; dados.tem.push(id); }
  dados.usa[tipo] = id;
  return tem ? 'usou' : 'comprou';
}
