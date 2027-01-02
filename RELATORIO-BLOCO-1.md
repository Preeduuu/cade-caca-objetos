# Rua do Lucro: relatório do Bloco 1 (versão 25)

34 erros de código e 16 erros de lógica corrigidos. O online continua no mesmo Firebase, com o mesmo formato de dados: **não é preciso mudar nenhuma regra**.

## BUG_TECNICO
| Nº | Problema | Arquivo e função | Causa | Correção |
| --- | --- | --- | --- | --- |
| B1 | Botão do carro em cima do nitro | `css/hud-mobile.css` | Os dois botões tinham a mesma posição fixa quando o nitro aparecia | Cada botão tem sua coluna; medido no navegador em 844 × 390, sem sobreposição |
| B2 | Jogo sem internet abria quebrado | `sw.js` | Cinco arquivos faltavam na lista guardada no aparelho | Lista completa, e cada arquivo novo entra nela |
| B3 | Progresso grande se perdia na nuvem | `js/net-sync.js, guardado e salvar` | O save era cortado em 33 mil letras | Save partido em pedaços, com conferência antes de abrir |
| B4 | Dados de empresa e do mundo chegavam quebrados | `js/net-sync.js, cabeEmp e cabeW` | O JSON era cortado no meio ao passar do limite do banco | O conteúdo diminui por partes, sem quebrar |
| B5 | Tela preta ao entrar num lugar | `js/interior.js, entrar` | Um erro no meio da montagem deixava a porta travada | Erro tratado: o jogador volta para a porta, com aviso |
| B6 | Vender o móvel errado | `js/itens.js, decoVende` | Número do móvel sem conferência depois de a lista mudar | Número conferido, e a tela se refaz |
| B7 | Plantação trocava de lugar | `js/lar.js` | A horta era guardada pela posição na lista | Cada horta tem a própria marca |
| B8 | Dormir valia sem cama | `js/vida.js` | O sono contava pelo relógio, sem olhar o lugar | Conta só na cama |
| B9 | Atualização pedia confirmação de saída | `js/tempo.js, Atualiza.ja` | O aviso do navegador não era desligado | Saída marcada antes de recarregar |
| B10 | Relógio do aparelho adiantado dava vantagem | `js/state.js, Relogio` | O jogo confiava na hora do celular | Hora acertada pelo servidor; adiantar o celular não rende nada |
| B11 | Tempo lento em celular fraco | `js/main.js, quadro` | Quadros longos eram cortados, e a vida andava devagar | Vida e renda usam o tempo real; só a física tem limite por quadro |
| B12 | Moto e motorista dos outros apareciam errados | `js/net-sync.js e js/direcao.js` | Faltavam cor e tipo do veículo na mensagem | Mensagem completa; carro sem motorista não aparece |
| B13 | Cair desmaiado dentro de uma loja travava | `js/risco.js, caiu` | A saída do lugar não era feita | Sai do lugar e do carro antes |
| B14 | Chuva estragava a contagem da horta | `js/tempo.js` | A rega pela chuva mexia na hora da planta | Conta refeita a partir do momento da chuva |
| B15 | Código de convite e falta de espaço | `js/net-sync.js e js/state.js` | Limites diferentes em cada tela, e erro de armazenamento calado | Um limite só, e aviso na tela |
| B16 | Símbolos de texto como ícones, zoom bloqueado | `js/ui.js, ICO` | Ícones desenhados com letras especiais | SVG próprio; tamanho da letra nos Ajustes |
| B17 | Botão de sair sem carro | `js/main.js, Acao.sair` | Usava um carro que já não existia | Conferência antes de usar |
| B18 | Zumbis pela cidade toda | `js/noite.js` | A área do surto era o mapa inteiro | Surto preso à vila do Conde |
| B19 | Presença sumia ao reconectar | `js/net-sync.js` | Ouvintes trocados sem religar | Religação e limpeza das linhas antigas |
| B20 | Itens sem ícone | `itens/, js/produtos.js, js/itens.js` | 19 produtos, 5 acessórios, todos os móveis e pratos não tinham imagem | Fotos tiradas dos modelos 3D; se uma falhar, entra um desenho |
| B21 | Vassoura e ferramentas ausentes | `js/animations.js, Ferramentas` | O gesto não dizia qual objeto segurar | Cada ação tem a sua ferramenta, com uma ou duas mãos |
| B22 | Censura do banho pequena | `js/animations.js, Mosaico` | O mosaico cobria só um pedaço | Roupa de banho e mosaico no corpo todo; criança fica vestida |
| B23 | Carro atravessava e prendia | `js/direcao.js, js/fisica.js` | Batida com um círculo só; carro chamado dentro de parede | Forma com vários pontos, lugar livre, e o trânsito desvia do carro parado |
| B24 | Texto das teclas sobre a barra de itens | `css/hud-desktop.css` | Posição fixa | Reposicionado |
| B25 | Todo mundo sem rosto depois de fechar o criador | `js/corpo.js, refaz` | Montagem continuava depois de fechar e deixava gente sem textura | Montagem interrompida, com textura reserva |
| B26 | Cores dos olhos viravam barras | `css/base.css, .pix .cores` | Uma regra da tela de pix valia para todas as cores | Regra só no pix |
| B27 | Ações com corpo torto, pés voando e mãos longe | `gente/*.bin` | 29 movimentos montados só com ângulos | Refeitos com mãos e pés presos ao alvo; supino com barra, rosca com halteres |
| B28 | Andar comendo deslizava parado | `js/gente.js, desenharGente` | O gesto tomava o corpo todo | As pernas andam, e a comida continua na mão |
| B29 | Chuva dentro das lojas | `js/tempo.js, Clima.tetos` | A chuva não conhecia os telhados | Nenhum pingo é desenhado debaixo de teto, e quem está lá não se molha |
| B30 | Carro chamado aparecia na câmera | `js/main.js, chamaCarro` | Lugar escolhido sem olhar a câmera | Lugar do outro lado |
| B31 | Etiqueta do mapa sobre o relógio | `js/main.js` | Sem área reservada | Etiqueta empurrada para baixo |
| B32 | Avisos cobrindo botões das janelas | `css/base.css` | Aviso e janela na mesma área | Aviso vai para o canto enquanto há janela aberta |
| B33 | Estrelas da polícia sobre o cartão de evento | `css/base.css` | Os dois no topo | O cartão desce |
| B34 | Teste do online parado | `teste-online.html` | Chamava arquivos que mudaram de nome | Usa o próprio jogo, e confere também as regras do Firebase |

## ERRO_DE_LOGICA
| Nº | Problema | Arquivo e função | Causa | Correção |
| --- | --- | --- | --- | --- |
| L1 | Pix sem conferência | `js/net-sync.js, Comando e pix` | Dois toques cobravam duas vezes, e quem recebia podia não receber | Número único, trava contra repetição, confirmação e limite de pedidos |
| L2 | Conta recuperada pelo nome | `js/state.js, Conta` | Quem soubesse o nome podia abrir o mundo de outro | Recuperação só com usuário e senha |
| L3 | Herança apagava dívida | `js/vida.js, herda` | A dívida sumia, e o patrimônio ignorava poupança | Dívida descontada da herança |
| L4 | Filho podia agredir pai e mãe | `js/conversa.js, Raiva` | Não havia conferência de família | Bloqueado; só liga com RDL.config.agressaoFamiliar, que vem desligado |
| L5 | Comprar casa vendia todos os móveis | `js/casa.js, mudanca` | A mudança vendia tudo sem avisar | Os móveis vão junto; só volta dinheiro do que não cabe |
| L6 | Piscina dentro de casa e chuveiro na sala | `js/itens.js, Deco.regra` | Qualquer móvel ia em qualquer cômodo | Regra por cômodo e por colisão, com o motivo na tela; piscina antiga devolvida em dinheiro |
| L7 | Mover consertava o móvel | `js/itens.js, decoMove` | O móvel era recriado novo | O desgaste continua |
| L8 | Dinheiro perdido ao recarregar no meio da compra | `js/vivo.js, js/grupo.js e js/ui.js, sorteiaDados` | O dinheiro saía antes de o sorteio da empresa terminar | O resultado é gravado antes da animação dos dados |
| L9 | Arma emprestada valia para sempre | `js/viagem.js` e `js/state.js` | O empréstimo ficava só na memória da página | Empréstimo guardado no save; a arma volta ao dono ao recarregar |
| L10 | Um tanque para todos os carros | `js/state.js, tanques` | Combustível único | Cada carro tem o seu |
| L11 | Festa envelhecia a criança | `js/vivo.js` | O aniversário somava idade de novo | A festa só dá alegria |
| L12 | Pedir namoro sem parar | `js/vida.js` | Sem espera depois do não | Espera de um dia do jogo |
| L13 | Sem bloquear, silenciar e denunciar | `js/net-sync.js, Moderacao, e js/ui.js, pessoa` | Não existia | Opções em cada jogador |
| L14 | Recarregar apagava a polícia | `js/risco.js` | As estrelas não eram guardadas | Ficam no save |
| L15 | Vaga vazia não aceitava funcionário | `js/state.js e js/ui.js, cargo` | O jogo só escalava sozinho, começando pelo último setor; gente repetida ocupava duas vagas | Toque em qualquer setor para colocar, trazer ou tirar; uma pessoa, uma vaga |
| L16 | Rosto trocado nos funcionários | `js/world-data.js` | O rosto era sorteado sem olhar o nome | Rosto combina com o nome |

## Novo neste bloco
- **Detran**: três radares, com limite de 60 ou 80 por hora, aviso na tela, flash e multa; pontos na carteira, suspensão e prova de reciclagem; batida com conversa, conserto do outro carro, conserto do seu e seguro por veículo. Atendimento na prefeitura e no celular do jogo.
- **Equipe**: 77 funcionários novos (197 no total), agência com candidatos escolhidos pelo jeito de trabalhar, e escolha de quem fica em cada setor.
- **Submundo**: cinco profissões em tom de desenho, só para personagem adulto, sem droga, arma ou crime real explicado. Estrelas de procurado e cadeia são o preço.
- **Ajustes**: letra maior, contraste, botões maiores, créditos e diagnóstico.

## Pacotes de arte e som
Licenças conferidas nas páginas dos autores em 2 de janeiro de 2027. Todas aceitam uso comercial.

| Pacote | Licença | Situação |
| --- | --- | --- |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), pessoas | MIT | No jogo |
| [MakeHuman](https://static.makehumancommunity.org/about/license.html), corpo e roupas | CC0 | No jogo |
| [real-3d-models](https://github.com/ChrisWu132/real-3d-models), carros, móveis e comida | CC0 nos modelos, MIT no código | No jogo |
| [free-low-poly-models](https://github.com/mintdotgg/free-low-poly-models), viagens | CC0 | No jogo |
| [Poly Haven](https://polyhaven.com/license), texturas e plantas | CC0 | No jogo |
| [Meta Open Sound](https://github.com/facebookincubator/Meta-open-sound), sons | CC0; a parte Oculus Audio Pack é CC BY 4.0 | No jogo, com crédito |
| [sfx-kit](https://github.com/wyzowl/sfx-kit), cliques e caixa | CC0 | No jogo |
| [Kenney Car Kit](https://www.kenney.nl/assets/car-kit), 45 peças | CC0 | Para os próximos blocos |
| [KayKit Restaurant Bits](https://kaylousberg.itch.io/restaurant-bits), mais de 140 peças | CC0 | Para os próximos blocos |
| [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), movimentos | CC0 | Para os próximos blocos |
| [Melodic EDM Loops](https://opengameart.org/content/melodic-edm-loops), de Fupi | CC0 | Para a balada |

Nenhum pacote com proibição de uso comercial foi usado. Os textos de crédito estão em `CREDITS.md` e dentro do jogo.

## Para onde vai cada arquivo
O pedido lista 20 arquivos. Oito já existem com o nome pedido. Os outros serão formados nos próximos blocos a partir dos arquivos de hoje, que continuam funcionando; nada aponta para arquivo que não existe.

| Nome pedido | Vem de | Situação |
| --- | --- | --- |
| `state.js` | state.js | pronto |
| `net-sync.js` | net-sync.js | pronto |
| `world-data.js` | world-data.js | pronto |
| `procedural-assets.js` | procedural-assets.js | pronto |
| `animations.js` | animations.js | pronto |
| `ui.js` | ui.js | pronto |
| `diagnostics.js` | diagnostics.js | pronto |
| `main.js` | main.js | pronto |
| `city-editor.js` | (novo) | próximos blocos |
| `streaming.js` | obj.js, lotes.js, paises.js | próximos blocos |
| `renderer.js` | mundo.js, arquitetura.js, cidade.js, tempo.js, fx.js | próximos blocos |
| `clothing-system.js` | corpo.js, criador.js | próximos blocos |
| `vehicles.js` | direcao.js, corrida.js, detran.js | próximos blocos |
| `entities.js` | gente.js, bichos.js | próximos blocos |
| `bot-dialogues.js` | conversa.js, papo.js | próximos blocos |
| `interactions.js` | vida.js, lar.js, moveis.js | próximos blocos |
| `events-engine.js` | vivo.js, noite.js, servicos.js | próximos blocos |
| `minigames.js` | minijogos.js, cozinha.js, pizza.js, oficios.js | próximos blocos |
| `economy.js` | empresa.js, grupo.js, vagas.js, trabalho.js | próximos blocos |
| `university.js` | parte de vida.js e salas.js | próximos blocos |

## O que eu li e o que eu só testei
- **Lidos por inteiro**: os arquivos do Bloco 1 e os de vida, casa, itens, risco, noite, conversa, grupo, lotes, tempo, interior, direção e empresa.
- **Lidos em parte**: mundo, gente, corpo, salas, hotel, tarefas, becos, mar, trabalho, países, norte, criador, produtos, viagem, serviços e corrida.
- **Passados no verificador e abertos no jogo, sem leitura linha por linha**: som, papo, arquitetura, cidade, minijogos, filmes, pizza, cozinha, ofícios, bichos e fx. Pode haver erro pequeno ali.

## Limites que continuam
- O saldo de cada jogador é conferido no aparelho dele. Para o servidor dar a última palavra é preciso uma Firebase Function, do plano pago; o contrato está em `servidor/CONTRATO-COMANDOS.md`, e o jogo já está pronto para ela.
- Os testes foram feitos em navegador de computador, inclusive no tamanho de celular. Falta conferir num celular de verdade.
- A faculdade difícil, o editor de cidade e as regiões são dos próximos blocos.
