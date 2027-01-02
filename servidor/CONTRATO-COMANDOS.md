# Contrato dos comandos de dinheiro (opcional)

O online do Rua do Lucro funciona hoje sem nada disto: cada jogador grava só a própria linha no Realtime Database. O preço disso é que um jogador com conhecimento técnico pode mexer no próprio saldo. Para o servidor ter a última palavra, crie uma Firebase Function (exige o plano Blaze) e ponha o endereço dela em `RDL.config.comandos`, no arquivo `js/diagnostics.js`. Enquanto estiver `null`, o jogo confere tudo no aparelho.

## Pedido
`POST` com `authorization: Bearer <token do Firebase Auth>` e corpo JSON:

| Campo | O que é |
| --- | --- |
| `id` | Número único do pedido. O servidor guarda e, se chegar repetido, devolve a mesma resposta sem cobrar de novo |
| `tipo` | `abrirEmpresa`, `comprarCarro`, `comprarCasa` ou `pix` |
| `dados` | `{lote}`, `{i}` (número do carro ou da casa) ou `{para, valor}` |
| `mundo` | Código do mundo, igual à sala no banco |
| `esquema` | Versão do save (`ESQUEMA`, em `js/state.js`) |

## Resposta
`{"ok": true}` ou `{"ok": false, "motivo": "texto para o jogador"}`. Com erro de rede ou espera acima de 10 segundos, o jogo avisa e não cobra.

## O que a função confere
1. O token é válido, e o `uid` dele é quem paga.
2. O `id` não foi usado (guarde por 24 horas em `comandos/<uid>/<id>`).
3. O preço vem da tabela do servidor, nunca do pedido. Valor de pix: inteiro, maior que zero, até o saldo.
4. No máximo 30 pedidos por minuto por jogador.
5. Lote, casa ou carro ainda está livre, lido e gravado numa transação (`runTransaction`).

## Regras do banco
Nenhuma regra nova é necessária para o modo atual. Todos os campos usam o formato que as regras já aceitam: nome com 1 a 10 letras minúsculas e texto de até 12.000 caracteres. Se um dia a função for ligada, inclua um nó `comandos` com leitura e escrita `false` (só a função escreve).
