// Personagens, campanha, falas, conquistas, finais e aberturas de treino.
export const OPP = {
  to: { name: 'Tó Faísca', epithet: 'O apressado', style: 'apressado', think: .45, kind: 'p',
    bio: 'Joga antes de pensar. A dama dele já está no meio do tabuleiro quando ainda te estás a sentar.',
    tip: 'Desenvolve as peças com calma e ataca-lhe a dama. Ele perde tempo a fugir.',
    say: { intro: ['Bora lá, que tenho o café a arrefecer!', 'Isto é rápido, confia.'], win: ['Eu avisei que era rápido!', 'Toma! Outra?'], lose: ['Eh pá… distraí-me com a televisão.', 'Isso não valeu. Outra vez!'], draw: ['Empate? Isso nem existe na tasca.'], capture: ['Meu!', 'Obrigadinho.', 'Estava ali a jeito.'], check: ['Xeque, xeque, xeque!', 'Foge, foge!'], blunder: ['Isso é a sério ou estás a gozar?', 'Prenda de Natal!'], good: ['Ui. Essa não vi.', 'Olha o artista…'], hurt: ['Epá, a minha peça!', 'Isso era meu.'] } },
  amelia: { name: 'Dona Amélia', epithet: 'A senhora dos cavalos', style: 'cavaleiro', think: 1, kind: 'n',
    bio: 'Ofereceram-lhe um cavalo de azulejo em 1962. Desde então, não confia em mais nenhuma peça.',
    tip: 'Os cavalos dela saltam para garfos. Antes de jogares, vê sempre onde cada cavalo pode cair.',
    say: { intro: ['Senta-te, filho. Queres uma bolachinha?', 'Vamos dar um passeio aos cavalinhos.'], win: ['Não fiques triste. Come qualquer coisa.', 'Os meus meninos nunca falham.'], lose: ['Muito bem! Estás tão crescido.', 'Ai, os meus cavalinhos…'], draw: ['Ficámos amigos, é o que interessa.'], capture: ['Desculpa, filho, tinha de ser.', 'Ele tinha fome.'], check: ['Cuidado com o rei, que apanha frio.', 'Xeque, meu querido.'], blunder: ['Tens a certeza, filho?', 'Olha que assim ficas sem nada…'], good: ['Ora vejam só!', 'Que menino esperto.'], hurt: ['Coitadinho…', 'Isso não se faz a uma senhora.'] } },
  abilio: { name: 'Sr. Abílio', epithet: 'O trocador do jardim', style: 'trocador', think: 1.1, kind: 'r',
    bio: 'Quarenta anos na mesa do jardim. Se lhe deres hipótese de trocar uma peça, troca. Sempre.',
    tip: 'Só aceites trocas quando estás em vantagem. Mantém a tensão e ele fica desconfortável.',
    say: { intro: ['Uma por uma, que isto simplifica-se.', 'No meu tempo jogava-se assim.'], win: ['Trocou-se tudo, sobrou o meu.', 'Contas são contas.'], lose: ['Hoje a conta não bateu certo.', 'O rapaz sabe. Pronto.'], draw: ['Contas certas. Bom negócio.'], capture: ['Ora troque lá.', 'Toma lá, dá cá.'], check: ['Xeque. Com licença.', 'Xeque, mestre.'], blunder: ['Isso é borla?', 'Ó amigo, assim até tenho vergonha.'], good: ['Hum. Bem jogado.', 'Essa aprendeste onde?'], hurt: ['Faz parte.', 'E a troca, onde está?'] } },
  rui: { name: 'Rui Relâmpago', epithet: 'O rei do blitz', style: 'relampago', think: .4, kind: 'b', tc: [300, 3],
    bio: 'Só joga com relógio. Aposta que o teu dedo treme antes do dele.',
    tip: 'Não entres no ritmo dele. Defende a primeira vaga e o ataque desfaz-se sozinho.',
    say: { intro: ['Cinco minutos chegam e sobram.', 'Relógio a contar. Já perdeste dois segundos.'], win: ['Piscaste os olhos, não foi?', 'Próximo!'], lose: ['Foi o relógio. Só pode.', 'Revanche. Agora. Já.'], draw: ['Empate em blitz? Que falta de respeito.'], capture: ['Zás!', 'Obrigado e adeus.'], check: ['Xeque! Tic-tac.', 'Xeque! Depressa!'], blunder: ['Pressão, hã?', 'Foi o relógio que jogou por ti?'], good: ['Ei. Quem te ensinou isso?', 'Boa. Mas gastaste tempo.'], hurt: ['Não interessa, ataco na mesma.', 'Isso era isco!'] } },
  beatriz: { name: 'Beatriz Muralha', epithet: 'A defensora', style: 'muralha', think: 1.3, kind: 'r',
    bio: 'Capitã do clube. Nunca ninguém a viu ter pressa, nem a vir em desvantagem ao lance vinte.',
    tip: 'Ela não te vem buscar. Prepara uma rutura de peões e escolhe bem o momento.',
    say: { intro: ['Podes atacar quando quiseres. Eu espero.', 'Trouxeste paciência?'], win: ['A pressa é tua, o ponto é meu.', 'Bateste na parede.'], lose: ['Abriste uma brecha. Respeito.', 'Vou ter de reconstruir.'], draw: ['A muralha aguentou.'], capture: ['Isso estava do meu lado.', 'Fechado.'], check: ['Xeque. Só para arejar.', 'Olha o teu rei.'], blunder: ['Era só esperar.', 'Agradeço o tijolo.'], good: ['Boa pressão.', 'Hum. Isso incomoda.'], hurt: ['Uma pedra não é a muralha.', 'Já conto com isso.'] } },
  valerio: { name: 'Professor Valério', epithet: 'O teórico', style: 'professor', think: 1.2, kind: 'b',
    bio: 'Sabe de cor vinte lances de cada abertura. O que acontece ao vigésimo primeiro é outra história.',
    tip: 'Sai da teoria cedo com um lance sólido. Fora do livro, ele é humano.',
    say: { intro: ['Espero que tenha estudado para a aula.', 'Comecemos pela página um.'], win: ['Está tudo no capítulo sete.', 'Reveja a matéria e volte.'], lose: ['Isso não vem em livro nenhum. Notável.', 'Terei de atualizar os apontamentos.'], draw: ['Tese e antítese. Muito bem.'], capture: ['Como manda a teoria.', 'Consequência natural.'], check: ['Xeque. Vai sair no exame.', 'Xeque, como em Viena.'], blunder: ['Ó meu caro… a sério?', 'Isso é matéria do primeiro ano.'], good: ['Muito bem visto!', 'Vejo que leu a bibliografia.'], hurt: ['Uma nota de rodapé.', 'Curioso…'] } },
  irina: { name: 'Irina Rubi', epithet: 'A rainha dos gambitos', style: 'gambito', think: .9, kind: 'q',
    bio: 'Oferece-te um peão como quem oferece um copo. O preço vem mais tarde.',
    tip: 'Aceita o material, mas devolve-o se for preciso para acabares o desenvolvimento.',
    say: { intro: ['Aceitas um peão? É por conta da casa.', 'Prometo que vai ser divertido.'], win: ['Foi caro, aquele peão.', 'Ninguém resiste a um presente.'], lose: ['Ficaste com tudo. Que falta de romance.', 'Aceitaste e sobreviveste. Gosto de ti.'], draw: ['Dançamos outra vez?'], capture: ['Agora cobro eu.', 'Juros, querido.'], check: ['Xeque. Sentes o calor?', 'Corre, reizinho.'], blunder: ['Caíste. Caem todos.', 'E eu ainda nem comecei.'], good: ['Oh. Tu sabes dançar.', 'Isso foi elegante.'], hurt: ['Podes ficar com ele.', 'Era mesmo para ti.'] } },
  duque: { name: 'Duque Negro', epithet: 'O cavaleiro da noite', style: 'atacante', think: 1, kind: 'n', tc: [900, 10],
    bio: 'Nunca joga para o ponto. Joga para o rei. Já perdeu torneios só para acabar uma partida bonita.',
    tip: 'Roca cedo e não mexas nos peões à frente do rei. Contra-ataca no centro.',
    say: { intro: ['Protege o teu rei. Já vou a caminho.', 'Esta noite alguém cai.'], win: ['Foi uma bela caçada.', 'O teu rei correu bem. Não o suficiente.'], lose: ['Caí de espada na mão. Serve.', 'Bem defendido. Raro.'], draw: ['O sol nasceu cedo demais.'], capture: ['Mais uma porta aberta.', 'Estou mais perto.'], check: ['Xeque. Ouves os cascos?', 'Está encurralado.'], blunder: ['A guarda baixou.', 'Deixaste a ponte descida.'], good: ['Finalmente, um adversário.', 'Sangue frio. Aprecio.'], hurt: ['Um sacrifício. Já vais ver.', 'Não preciso dele para te apanhar.'] } },
  condessa: { name: 'A Condessa', epithet: 'O abraço da jiboia', style: 'jiboia', think: 1.4, kind: 'q',
    bio: 'Não ameaça nada. Vai só ocupando casas, uma a uma, até deixares de conseguir respirar.',
    tip: 'Troca peças menores para ganhares espaço e não fiques à espera. Contra ela, passividade é derrota lenta.',
    say: { intro: ['Não tenha pressa. Eu também não tenho.', 'Sente-se. Isto vai demorar.'], win: ['Reparou em que momento perdeu? Pois.', 'Foi um serão agradável.'], lose: ['Que inconveniente.', 'Escapou-me por entre os dedos.'], draw: ['Continuamos noutro dia.'], capture: ['Isto já não lhe fazia falta.', 'Permita-me.'], check: ['Xeque. Só por delicadeza.', 'O seu rei parece inquieto.'], blunder: ['Obrigada. Estava à espera disso.', 'Já faltava pouco espaço, não era?'], good: ['Ora, ora.', 'Tem modos à mesa.'], hurt: ['Um detalhe.', 'Hei de recuperar com juros.'] } },
  carrasco: { name: 'O Carrasco', epithet: 'Nunca falha um golpe', style: 'carrasco', think: .9, kind: 'r',
    bio: 'Fala pouco. Cada peça sem defesa é uma sentença, e ele lê todas em voz baixa.',
    tip: 'Antes de cada lance pergunta: o que é que fica sem defesa? Ele vai vê-lo. Garantido.',
    say: { intro: ['…', 'Senta-te.'], win: ['Cumprido.', 'Próximo.'], lose: ['Hum.', 'O machado parte-se uma vez.'], draw: ['Adiado.'], capture: ['Uma.', 'Mais uma.', 'Conta feita.'], check: ['Xeque.', 'Baixa a cabeça.'], blunder: ['Erro.', 'Vi.'], good: ['…bom.', 'Hum. Interessante.'], hurt: ['Anotado.', 'Isso vai custar-te.'] } },
  cristal: { name: 'A Rainha de Cristal', epithet: 'Sem uma única falha', style: 'cristal', think: 1.2, kind: 'q',
    bio: 'Joga como quem vê através do tabuleiro. Dizem que nunca se irritou. Dizem que nunca precisou.',
    tip: 'Não procures truques: ela vê-os. Procura posições em que os teus lances são mais fáceis do que os dela.',
    say: { intro: ['Já vi como isto acaba. Queres jogar na mesma?', 'Mostra-me algo que eu não saiba.'], win: ['Era assim que acabava.', 'Transparente do princípio ao fim.'], lose: ['Uma fissura. Que estranho.', 'Isto… eu não tinha visto.'], draw: ['Um reflexo perfeito.'], capture: ['Previsto.', 'Claro como água.'], check: ['Xeque. Já sabias.', 'Há uma casa. Encontra-a.'], blunder: ['Vi isso há cinco lances.', 'Turvou-se-te a visão.'], good: ['Nítido.', 'Sim. Esse era o lance.'], hurt: ['Aceite.', 'Está nos meus cálculos.'] } },
  rei: { name: 'O Primeiro Rei', epithet: 'Sic parvis magna', style: 'finalista', think: 1.3, kind: 'k',
    bio: 'Também ele começou como peão, na segunda fila. Está à espera de alguém que tenha feito o caminho todo.',
    tip: 'Ele quer o final. Ativa o teu rei, cria um peão passado e leva-o até à oitava.',
    say: { intro: ['Grandes coisas nascem de pequenas. Mostra-me a tua.', 'Lembro-me de estar desse lado do tabuleiro.'], win: ['Ainda não. Mas estás perto.', 'O trono espera. Eu também.'], lose: ['A oitava fila é tua. Levanta-te, dama.', 'Já não és um peão.'], draw: ['Dois reis no mesmo tabuleiro. Que raro.'], capture: ['Todo o reino tem um preço.', 'Menos um no caminho.'], check: ['Xeque. De rei para peão.', 'Curva-te.'], blunder: ['Um passo atrás.', 'Também cometi esse erro.'], good: ['Isso é um lance de rei.', 'Continua.'], hurt: ['Era um bom soldado.', 'Avança, então.'] } },
  espelho: { name: 'O Espelho', epithet: 'Joga sempre ao teu nível', style: 'equilibrado', think: 1, kind: 'p', adaptive: true,
    bio: 'Mede-te a cada partida e devolve-te exatamente a tua força. Se melhorares, ele também melhora.',
    tip: 'O adversário ideal para treinar: espera ganhar metade das vezes.',
    say: { intro: ['Olá. Eu sou tu, mas do outro lado.'], win: ['Hoje foste tu contra ti, e perdeste.'], lose: ['Amanhã volto mais forte. Como tu.'], draw: ['Naturalmente.'], capture: ['Era o que tu farias.'], check: ['Xeque.'], blunder: ['Também eu fazia isso.'], good: ['Boa. Vou lembrar-me.'], hurt: ['Au.'] } },
  maquina: { name: 'A Máquina', epithet: 'Stockfish 19, sem travões', style: 'equilibrado', think: .7, kind: 'k', fixed: 3200,
    bio: 'Não é um jogo, é uma parede. Mais forte do que qualquer humano que já existiu.',
    tip: 'Não vais ganhar. Mede-te em lances sobrevividos e precisão.',
    say: { intro: ['A inicializar. Probabilidade de vitória humana: 0,0%.'], win: ['Resultado conforme esperado.'], lose: ['ERRO. Resultado impossível. A verificar hardware.'], draw: ['Anomalia registada.'], capture: ['Material: recebido.'], check: ['Xeque.'], blunder: ['Imprecisão humana detetada.'], good: ['Lance ótimo. Coincidência provável.'], hurt: ['Perda calculada.'] } },
};

const G = {
  moves: n => ({ t: `Dá mate até ao lance ${n}`, f: r => r.mate && r.fullMoves <= n }),
  acc: n => ({ t: `Precisão de ${n}% ou mais`, f: r => r.acc >= n, needAcc: true }),
};
export const RANKS = [
  { n: 3, name: 'A tasca', col: '#8a3d14', trial: { theme: 'mate1', t: 'Mate em 1', d: 'Cinco posições, um lance cada. Acaba com o jogo.' },
    opp: [['to', G.moves(35)], ['amelia', { t: 'Captura-lhe os dois cavalos', f: r => r.took.n >= 2 }]], unlock: ['pieces', 'wood'] },
  { n: 4, name: 'O jardim', col: '#53692f', trial: { theme: 'hanging', t: 'Peças à solta', d: 'Há material grátis em cada posição. Encontra-o.' },
    opp: [['abilio', { t: 'Ganha com a tua dama viva', f: r => r.queenAlive }], ['rui', { t: 'Ganha com mais de 1 minuto no relógio', f: r => r.clock === null || r.clock > 60 }]], unlock: ['board', 'ardosia'] },
  { n: 5, name: 'O clube', col: '#3d5a70', trial: { theme: 'fork', t: 'Garfos', d: 'Um lance, dois alvos. Eles só podem salvar um.' },
    opp: [['beatriz', G.moves(45)], ['valerio', G.acc(75)]], unlock: ['board', 'marmore'] },
  { n: 6, name: 'O torneio', col: '#8f1230', trial: { theme: 'mate2', t: 'Mate em 2', d: 'Agora tens de ver a resposta deles também.' },
    opp: [['irina', { t: 'Sofre no máximo 3 xeques', f: r => r.checksTaken <= 3 }], ['duque', { t: 'Roca antes do lance 11', f: r => r.castledAt && r.castledAt <= 10 }]], unlock: ['pieces', 'metal'] },
  { n: 7, name: 'O palácio', col: '#14573d', trial: { theme: 'advantage', t: 'Golpes táticos', d: 'Sequências forçadas que ganham material.' },
    opp: [['condessa', { t: 'Promove um peão', f: r => r.promoted }], ['carrasco', { t: 'Não percas nenhuma torre', f: r => r.lost.r === 0 }]], unlock: ['pieces', 'jade'] },
  { n: 8, name: 'O trono', col: '#6b4a1c', trial: { theme: 'hard', t: 'A última prova', d: 'Cinco posições difíceis, sem pistas do tema.' },
    opp: [['cristal', G.acc(80)], ['rei', { t: 'Promove um peão e ganha', f: r => r.promoted }]], unlock: ['board', 'obsidiana'] },
];
export const CAMP_ELO = { casual: [300, 380, 470, 560, 660, 760, 870, 980, 1090, 1200, 1320, 1450], clube: [600, 720, 840, 960, 1080, 1200, 1320, 1440, 1560, 1680, 1800, 1950], mestre: [1000, 1130, 1260, 1390, 1520, 1650, 1780, 1910, 2050, 2200, 2350, 2500] };
export const DIFF = { casual: 'Casual', clube: 'Clube', mestre: 'Mestre' };
export const oppIndex = id => RANKS.flatMap(r => r.opp.map(o => o[0])).indexOf(id);

export const BOARDS = { nogueira: 'Nogueira', preto: 'Preto mate', torneio: 'Torneio', ardosia: 'Ardósia', marmore: 'Mármore', obsidiana: 'Obsidiana' };
export const PIECES = { ivory: 'Marfim e carvão', flat: 'Clássico 2D', wood: 'Buxo e ébano', metal: 'Prata e bronze', jade: 'Jade' };
export const FREE = { board: ['nogueira', 'preto', 'torneio'], pieces: ['ivory', 'flat'] };

export const ACH = [
  ['first', 'Primeiro passo', 'Ganha a tua primeira partida'], ['mate20', 'Relâmpago', 'Dá mate em 20 lances ou menos'], ['promo', 'Sic parvis magna', 'Promove um peão numa vitória'],
  ['acc90', 'Mão firme', 'Precisão de 90% numa partida com 20 ou mais lances'], ['clean', 'Folha limpa', 'Ganha sem nenhum erro grave (20 ou mais lances)'], ['comeback', 'Ressurreição', 'Ganha depois de estares com menos de 10% de hipóteses'],
  ['under', 'Subpromoção', 'Promove a cavalo, bispo ou torre'], ['ep', 'De passagem', 'Captura en passant'], ['giant', 'Mata-gigantes', 'Vence alguém 200 pontos acima de ti'],
  ['streak5', 'Embalado', 'Ganha 5 partidas seguidas'], ['p50', 'Olho tático', 'Resolve 50 puzzles'], ['p250', 'Mente tática', 'Resolve 250 puzzles'], ['storm15', 'Rajada', 'Resolve 15 puzzles numa rajada'],
  ['rank5', 'Meio caminho', 'Chega à quinta fila'], ['rank8', 'Coroação', 'Derrota O Primeiro Rei'], ['stars36', 'Tudo a ouro', 'Consegue as 36 estrelas da campanha'], ['daily7', 'Hábito', 'Joga 7 dias seguidos'], ['machine', 'Resistência', 'Sobrevive 40 lances contra A Máquina'],
  ['exp4', 'Meio mundo', 'Vence quatro batalhas numa expedição'], ['exp8', 'Pequenos começos', 'Completa uma expedição'], ['esc3', 'Mão à máquina', 'Sobe três degraus da Escada'], ['esc6', 'Orgulho humano', 'Vence a Máquina sem a dama dela'],
  ['lend5', 'Aluno dos mestres', 'Ganha estrelas em cinco partidas lendárias'], ['dia7', 'Rotina', 'Completa sete treinos do dia'],
];

export const ENDGAMES = [
  ['kq', 'Dama contra rei', '8/8/8/3k4/8/8/8/Q3K3 w - - 0 1', 'win', 'Usa a dama à distância de um salto de cavalo para o encurralar na borda e traz o rei. Cuidado com o afogado.'],
  ['krr', 'Duas torres', '8/8/8/3k4/8/8/8/R3K2R w - - 0 1', 'win', 'A escada: uma torre corta a fila, a outra dá xeque.'],
  ['kr', 'Torre contra rei', '8/8/8/3k4/8/8/8/R3K3 w - - 0 1', 'win', 'Corta o rei com a torre e aproxima o teu até ficarem frente a frente. Então dá xeque de lado.'],
  ['kp', 'Rei e peão', '8/4k3/8/4K3/8/4P3/8/8 w - - 0 1', 'win', 'O rei vai à frente do peão. O peão guarda um lance de reserva: usa-o para ganhar a oposição.'],
  ['kpd', 'Segurar o empate', '8/8/8/8/3kp3/8/4K3/8 w - - 0 1', 'draw', 'Fica à frente do peão e responde sempre com a oposição.'],
  ['pp', 'Peão passado distante', '8/5kpp/8/8/8/P7/5KPP/8 w - - 0 1', 'win', 'Avança o peão isolado. O rei preto vai ter de o ir buscar e o teu come os outros.'],
  ['luc', 'Posição de Lucena', '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', 'win', 'Constrói a ponte: torre na quarta fila para tapar os xeques.'],
  ['phi', 'Posição de Philidor', '4k3/R7/8/3KP3/8/8/8/1r6 b - - 0 1', 'draw', 'Jogas com as pretas. Torre na sexta fila até o peão avançar; depois, xeques por trás.'],
  ['kbb', 'Dois bispos', '8/8/8/3k4/8/8/8/2B1KB2 w - - 0 1', 'win', 'Os bispos lado a lado formam uma parede. Empurra o rei para um canto.'],
  ['qp', 'Dama contra peão', '7K/8/8/8/8/8/3pk3/Q7 w - - 0 1', 'win', 'Dá xeques até o rei tapar o próprio peão. Cada vez que isso acontecer, aproxima o teu rei um passo.'],
];
export const LINES = [
  ['Abertura Italiana', 'w', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O', 'Desenvolves, apontas a f7 e rocas. A melhor escola que existe.', ['Ocupa o centro e abre caminho ao bispo e à dama.', 'Ataca o peão de e5 e desenvolve.', 'O bispo aponta a f7, o ponto mais fraco das pretas.', 'Prepara d4 para mais tarde.', 'Defende e4 e abre a diagonal do outro bispo.', 'Rei em segurança. A abertura está feita.']],
  ['Ruy López', 'w', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3', 'Pressão a longo prazo sobre o centro preto.', ['Centro primeiro.', 'Ataca e5.', 'Pressiona o cavalo que defende e5.', 'Mantém a pressão sem trocar.', 'O rei sai do centro. e4 está indiretamente protegido.', 'Agora sim, defende e4.', 'O bispo recua para uma diagonal ainda melhor.', 'Prepara d4 e dá uma saída ao bispo em c2.']],
  ['Sistema Londres', 'w', 'd4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O Bd3 c5 c3', 'Quase o mesmo esquema contra tudo. Ideal para jogar com pouca teoria.', ['Centro com o peão da dama.', 'O bispo sai antes de fechares a porta com e3.', 'Abre caminho ao outro bispo.', 'Controla e5.', 'Mantém o bispo e a estrutura.', 'Aponta ao roque das pretas.', 'Triângulo c3-d4-e3: sólido como pedra.']],
  ['Gambito de Dama', 'w', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3', 'Oferece um peão lateral para dominar o centro.', ['Centro.', 'Desafia o peão de d5.', 'Aumenta a pressão sobre d5.', 'Prende o cavalo que defende d5.', 'Consolida o centro.', 'Desenvolve e prepara o roque.']],
  ['Defesa Siciliana, Najdorf', 'b', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'Desequilíbrio desde o primeiro lance: jogas para ganhar com as pretas.', ['Luta pelo centro de lado.', 'Controla e5 e abre o bispo.', 'Troca um peão lateral por um central.', 'Ataca e4 com ganho de tempo.', 'O lance de Najdorf: tira b5 às peças brancas.']],
  ['Defesa Francesa', 'b', 'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7', 'Sólida e com contra-ataque claro no centro.', ['Prepara d5.', 'Desafia e4.', 'Aumenta a pressão sobre e4.', 'Desfaz a pregagem.', 'O cavalo recua para atacares com c5.']],
  ['Caro-Kann', 'b', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6', 'A defesa mais fiável contra e4. Poucos riscos, bom final.', ['Prepara d5 sem fechar o bispo.', 'Desafia o centro.', 'Resolve a tensão.', 'O bispo sai com ganho de tempo.', 'Recua e continua ativo.']],
  ['Índia do Rei', 'b', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5', 'Deixas as brancas construir o centro para depois o rebentares.', ['Controla e4.', 'Prepara o fianchetto.', 'O bispo domina a grande diagonal.', 'Trava e5.', 'Rei em segurança.', 'O contra-ataque começa aqui.']],
];
