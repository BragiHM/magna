# Magna

Xadrez para Android. O jogo corre todo no telemóvel, sem contas. A rede só serve para procurar versões novas.

- `app/` é o jogo (HTML, CSS e JavaScript sem empacotador). Para o ver no computador: `node tools/serve.mjs` e abre http://localhost:8123.
- `android/` é a parte nativa e o script de compilação.
- `tools/` tem os scripts que geraram as peças, os retratos, os puzzles e a calibração.

## Arte

Peças, tabuleiros e cenas são modelados e renderizados por código, com o módulo `bpy` do Blender (`pip install bpy numpy scipy pillow`).

- `tools/formas.py` tem a geometria das peças e `tools/mundos.py` os 18 conjuntos em 3D: `mundos.py <saída> <conjuntos> <peças> <lado> <amostras>`.
- `tools/desenhadas.py` faz os conjuntos em pixel, giz e papel. `tools/tabuleiros.py` faz os tabuleiros e `tools/cenas.py` a cena de cada adversário.
- `tools/mundos_app.py app/assets <pastas>` junta tudo na app: uma folha por conjunto, um ficheiro por tabuleiro e dois por cena.

`app/js/mundos.js` diz que mundo tem cada adversário e o que é preciso fazer para ganhar cada coisa. `app/js/efeitos.js` tem as partículas e `app/js/sound.js` os sons, todos sintetizados.

## Puzzles

Vêm da base de dados aberta do Lichess (CC0). `tools/puzzles_lichess.mjs` escolhe por dificuldade e tema, confirma cada solução com o Stockfish e escreve `app/assets/puzzles.json`.

## Música

Põe os ficheiros (mp3, m4a ou ogg) em `app/assets/musica/` e descreve-os em `lista.json`: `[{ "f": "faixa.mp3", "t": "Título", "onde": ["menu", "batalha"] }]`. Com a lista vazia, a música e o botão das definições não aparecem.

## Compilar o APK

Ferramentas (Ubuntu): `apt install aapt apksigner zipalign dalvik-exchange openjdk-21-jdk`.
Precisas também de dois ficheiros `android-all` do Maven Central (org.robolectric), que substituem o SDK: a versão 16 para o código e a 14 para os recursos.

    ANDROID_JAR=android-all-16.jar ANDROID_RES=android-all-14.jar ./android/build.sh

## Publicar uma atualização

1. Muda o que quiseres em `app/`.
2. Sobe `v` e `name` em `versao-atual.json`.
3. Corre `tools/publicar.sh <clone do repositório> <owner/nome>` e faz push.

A app descarrega só os ficheiros que mudaram, confirma a assinatura e usa-os na abertura seguinte. Se uma versão não arrancar duas vezes seguidas, volta à que veio no APK.
Só é preciso um APK novo quando muda a pasta `android/`: nesse caso sobe também `shell` em `versao-atual.json`, `SHELL` em `Updater.java` e `versionCode` no `AndroidManifest.xml`.

A chave (`android/magna.jks`) e a senha (`android/chave.senha`) nunca vão para o repositório. Sem elas não há atualizações, nem automáticas nem por APK.

## Licenças

Stockfish 19 e redes Maia Chess: GPL-3.0. chess.js: BSD-2. Nomes de aberturas e puzzles do Lichess: CC0. Peças "Clássico 2D" de Colin M.L. Burnett: GPL-2.0 ou posterior. Letras Marcellus e Hanken Grotesk: OFL.
Para uso pessoal não há nada a fazer. Se um dia quiseres distribuir a app, a GPL obriga a disponibilizar o código fonte.
