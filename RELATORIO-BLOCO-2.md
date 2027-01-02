# Rua do Lucro: relatório do Bloco 2 (versão 27)

O online continua no mesmo Firebase, com o mesmo formato de dados. **Não é preciso mudar nenhuma regra**, e quem já joga continua com o progresso.

## O que mudou no jogo
| Pedido | Como ficou |
| --- | --- |
| Cidade original feia e com o morro | Morro retirado. No lugar há um bairro com sobrados, bulevar e prédios ao fundo. Ruas com arbustos, bancos, toldos, varais e capim |
| Mar parecendo uma linha | Água com fundo que escurece aos poucos, ondas, espuma que sobe na areia e areia molhada |
| Planetas sem nada para fazer | Lua, Marte, Vênus, Titã e Zargon têm cidade sob uma cúpula, com supermercado, outras lojas, trabalhos e moradores |
| Países feios | 13 países com ruas, prédios, árvores e cores de cada lugar, lojas para entrar e ponto turístico. Fotos novas na agência |
| Carros abertos sem ninguém | Motos, jipes, triciclos e conversíveis têm motorista |
| Rodar liso em qualquer celular | O jogo mede a velocidade e ajusta o gráfico sozinho. Em Ajustes dá para escolher o nível |
| Celular poluído | O aparelho ficou com poucos aplicativos. O resto se resolve no lugar certo: banco, prefeitura, clínica, Detran e imobiliária. O aplicativo Onde fica mostra o caminho |
| Pedir comida | Aplicativo Já Vai, com entregador que vem até o personagem |
| Funcionário na sorte | A contratação voltou a ser só pela roleta |
| Mais coisas para fazer | Próximo objetivo na tela, conquistas, álbum, metas da cidade e trabalhos de 1 minuto com nota e recorde |

## O que as simulações acharam e foi corrigido
| Problema | Correção |
| --- | --- |
| Uma parede invisível fechava a entrada da balada | Portão aberto, com jardim cercado |
| O pé afundava ou flutuava em becos, gramados e terrenos | O chão do jogo agora é o mesmo chão desenhado, medido na cidade inteira |
| Dava para atravessar máquinas da roleta, turbinas do avião, banco do ponto de ônibus e a parede de trás do palco | Todos ficaram sólidos |
| Carros abriam demais na curva e invadiam a outra mão | O carro freia antes da esquina e segue a própria faixa |
| Telhado, prateleira, ônibus ou parede tampavam o personagem | A câmera passa por baixo do telhado, chega mais perto ou olha por cima |
| Árvore dentro de um ponto de ônibus, móveis e enfeites um dentro do outro | Lugares reservados antes de decorar |
| Banheiro do posto sem acesso | Passagem liberada |
| Pedestres passavam por dentro de postes e do castelo de areia quando estavam longe | Eles agora contornam |
| Avisos no meio da tela tampavam o personagem | Avisos no alto |
| Achado de viagem podia nascer num canto fechado | O jogo confere o caminho e muda o lugar |
| Gráfico automático baixava e nunca mais subia | Ele volta a subir quando o celular aguenta |

## Como foi conferido
- 54 mil passos sorteados, a pé e de carro, sem atravessar parede.
- Mais de 2 mil pontos da cidade e dos interiores com a câmera em ângulos sorteados. Em menos de 1% deles algo ainda fica na frente do personagem, como um poste ou um arbusto, e basta girar a câmera.
- 12 minutos de trânsito sem carro travado.
- 30 interiores, 13 países e 5 planetas, com todos os pontos de uso alcançáveis.
- Progresso antigo aberto na versão nova, jogo sem internet e dois jogadores ao mesmo tempo.
- Tudo foi testado em navegador de computador imitando telas de celular. Falta testar em aparelhos de verdade, principalmente a velocidade nos mais fracos.

## Como enviar ao GitHub
O GitHub aceita até 100 arquivos por vez no site. Os arquivos `envio-1.zip`, `envio-2.zip` e os demais já estão separados assim: descompacte um, arraste o conteúdo dele para a página do repositório, confirme, e passe para o próximo. `APAGAR-NO-GITHUB.txt` lista os arquivos antigos que podem ser apagados.
