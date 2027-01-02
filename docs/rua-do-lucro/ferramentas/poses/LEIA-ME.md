# Gerador de poses
Só é preciso se você quiser mudar um movimento. O jogo não usa esta pasta.

`python3 poses.py <pasta de saída> <pasta com os .bin originais>` (precisa de Python 3 com numpy).

Cada arquivo de `gente/` guarda 634 quadros de 22 ossos. `esq.py` lê o esqueleto e resolve braços e pernas por cinemática inversa, para a mão alcançar o objeto e o pé não sair do chão. `poses.py` tem uma função por ação.

`python3 ferramentas/poses/assenta.py` (rodado na pasta do jogo, depois de `poses.py`) mede o corpo inteiro em cada pose e levanta o que ficou abaixo do chão.
