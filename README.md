# Cadê? Caça-objetos

Jogo de achar objetos escondidos em sete mapas 3D: vila, praia, fazenda, casarão, castelo, cemitério assombrado e colônia em Marte.

**Jogar: https://preeduuu.github.io/cade-caca-objetos/**

Funciona no celular e no computador, direto no navegador.

## Modos

- **Solo:** missões com estrelas, Sem fim, Desafio do dia e Caos.
- **1 contra 1 online:** cada um com a sua missão no mesmo mapa. Quem achar tudo primeiro ganha.
- **Galera online:** até 10 pessoas, 3 minutos, todo mundo atrás do mesmo objeto.

Para chamar alguém, abra uma sala e toque em **Convidar pelo link**. Quem abrir o link cai direto na sala.

## Baixar como aplicativo

No jogo, abra **Ajustes > Baixar o app**. No Android e no PC o navegador instala na hora; no iPhone o jogo mostra o caminho pelo Safari. Depois de instalado, os modos solo funcionam sem internet.

## Como o projeto está organizado

```
docs/                  o site (o GitHub Pages publica esta pasta)
  index.html           página do jogo
  estilo.css
  arte/ audio/ dados/ fontes/
  js/
    jogo.js            menus, partidas e telas
    motor.js vida.js   desenho 3D e os moradores
    mapas.js mapas2.js os sete mapas
    progresso.js       moedas, nível, álbum e missões (salvos no aparelho)
    rede.js galera.js  regras do duelo e da Galera
    nuvem.js           conversa com o servidor (Firebase)
    config.js          endereço do servidor
    instala.js         botão Baixar o app
  sw.js                guarda o jogo no aparelho para abrir sem internet
  manifest.webmanifest nome, ícone e cor do aplicativo
servidor/              o lado do servidor (Firebase)
  database.rules.json  quem pode ler e gravar o quê
  firebase.json        login anônimo e regras
```

## Servidor

O online usa o Firebase no plano gratuito: Realtime Database para as salas e o ranking, e login anônimo para identificar cada aparelho. O jogador não precisa criar conta.

- As salas somem sozinhas quando as pessoas saem ou perdem a conexão.
- Os dados de `config.js` são públicos por natureza. Quem protege o banco são as regras.
- O plano gratuito aceita até 100 aparelhos conectados ao mesmo tempo.

Depois de mudar as regras, publique com:

```
cd servidor
npx firebase-tools deploy --only auth,database
```

## Rodar no computador

```
npx serve docs
```

Mudou algo em `docs/` e enviou para o GitHub? O site atualiza sozinho em cerca de um minuto. Se trocar uma música, um mapa ou uma imagem, aumente o número de `GUARDA` em `docs/sw.js`, senão os aparelhos continuam com o arquivo antigo.

## Créditos

- Modelos 3D: Kay Lousberg (KayKit), Isa Lousberg (Tiny Treats), Kenney e Quaternius (CC0).
- Músicas gravadas: FreePD (domínio público). Trilha original tocada com o banco GeneralUser GS, de S. Christian Collins.
- Efeitos: Kenney, OpenGameArt e Freesound (CC0).
- Bibliotecas: three.js e fflate (MIT). Fonte: Baloo (OFL).
