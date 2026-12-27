// Os mundos: cada um tem peças, tabuleiro, efeito, som e forma de entrar em jogo. Aqui estão também as regras para os ganhar.
import { S } from './store.js'; import { OPP, RANKS } from './data.js';
// peças: [nome, material do som, entrada em jogo]
export const PIECES = {
  ivory: ['Marfim e carvão', 'madeira', 'cair'], flat: ['Clássico 2D', 'madeira', 'cair'], wood: ['Buxo e ébano', 'madeira', 'cair'], metal: ['Prata e bronze', 'metal', 'cair'], jade: ['Jade', 'pedra', 'cair'],
  barro: ['Barro da tasca', 'barro', 'cair'], azulejo: ['Porcelana azul', 'louca', 'nascer'], cortica: ['Cortiça', 'cortica', 'rolar'], relampago: ['Fórmula', 'fibra', 'correr'], muralha: ['Muralha', 'pedra', 'subir'], latao: ['Relojoeiro', 'metal', 'rodar'],
  rubi: ['Rubi', 'vidro', 'rodar'], gotico: ['Gótico', 'pedra', 'fantasma'], serpente: ['Serpente', 'pedra', 'nascer'], forja: ['Forja', 'metal', 'martelo'], gelo: ['Gelo eterno', 'vidro', 'nascer'], trono: ['Trono', 'metal', 'subir'],
  mercurio: ['Mercúrio', 'metal', 'derreter'], circuito: ['Circuito', 'digital', 'digital'], bauhaus: ['Bauhaus', 'madeira', 'rodar'], filamento: ['Filamento', 'fibra', 'imprimir'], opala: ['Opala', 'vidro', 'fantasma'], doce: ['Doçaria', 'doce', 'nascer'],
  pixel: ['8 bits', 'digital', 'digital'], giz: ['Giz', 'giz', 'fantasma'], papel: ['Papel recortado', 'papel', 'correr'],
};
// tabuleiros: [nome, cor das marcas, letras nas casas claras, letras nas escuras]
export const BOARDS = {
  nogueira: ['Nogueira', 'jade'], preto: ['Preto mate', 'jade'], torneio: ['Torneio', 'jade'], ardosia: ['Ardósia', 'jade'], marmore: ['Mármore', 'jade'], obsidiana: ['Obsidiana', 'jade'],
  tasca: ['Mesa da tasca', 'jade'], azulejos: ['Azulejos', 'jade'], calcada: ['Calçada', 'ambar'], pista: ['Pista', 'claro'], lajes: ['Lajes', 'ambar'], pergaminho: ['Pergaminho', 'jade'],
  cabare: ['Cabaré', 'claro'], noite: ['Vitral', 'claro'], malaquite: ['Malaquite', 'ambar'], forja: ['Chão da forja', 'claro'], gelo: ['Lago gelado', 'ambar'], salao: ['Salão do trono', 'jade'],
  espelhos: ['Sala dos espelhos', 'ambar'], grelha: ['Grelha', 'ambar'], atelier: ['Ateliê', 'jade'], placa: ['Mesa de impressão', 'ambar'], aurora: ['Aurora', 'ambar'], bolacha: ['Bolacha', 'jade'],
  consola: ['Consola', 'ambar'], quadro: ['Quadro da escola', 'ambar'], recortes: ['Recortes', 'ambar'],
};
export const FX = {
  lascas: 'Lascas', vinho: 'Copo entornado', cacos: 'Cacos e ouro', folhas: 'Outono', raio: 'Relâmpago', derrocada: 'Derrocada', relojoaria: 'Relojoaria', petalas: 'Pétalas', morcegos: 'Morcegos', veneno: 'Veneno', brasas: 'Brasas', geada: 'Estilhaços de gelo', tesouro: 'Tesouro',
  reflexo: 'Reflexo', falha: 'Falha no sistema', composicao: 'Composição', camadas: 'Camadas', boreal: 'Luzes do norte', granulado: 'Granulado', arcada: 'Fim de jogo', poeira: 'Pó de giz', origami: 'Origami',
};
export const MUNDOS = {
  to: ['barro', 'tasca', 'vinho'], amelia: ['azulejo', 'azulejos', 'cacos'], abilio: ['cortica', 'calcada', 'folhas'], rui: ['relampago', 'pista', 'raio'], beatriz: ['muralha', 'lajes', 'derrocada'], valerio: ['latao', 'pergaminho', 'relojoaria'],
  irina: ['rubi', 'cabare', 'petalas'], duque: ['gotico', 'noite', 'morcegos'], condessa: ['serpente', 'malaquite', 'veneno'], carrasco: ['forja', 'forja', 'brasas'], cristal: ['gelo', 'gelo', 'geada'], rei: ['trono', 'salao', 'tesouro'],
  espelho: ['mercurio', 'espelhos', 'reflexo'], maquina: ['circuito', 'grelha', 'falha'],
  xatelie: ['bauhaus', 'atelier', 'composicao'], xoficina: ['filamento', 'placa', 'camadas'], xnorte: ['opala', 'aurora', 'boreal'], xdoce: ['doce', 'bolacha', 'granulado'], xarcada: ['pixel', 'consola', 'arcada'], xescola: ['giz', 'quadro', 'poeira'], xpapel: ['papel', 'recortes', 'origami'],
};
export const NOME = { xatelie: 'O ateliê', xoficina: 'A oficina', xnorte: 'O norte', xdoce: 'A doçaria', xarcada: 'A arcada', xescola: 'A escola', xpapel: 'A papelaria' };
export const nomeMundo = m => NOME[m] || OPP[m].name;
const FREE = ['p:ivory', 'p:flat', 'b:nogueira', 'b:preto', 'b:torneio', 'e:lascas'];

/* ---------- regras ---------- */
const st = id => (S.camp.stars[id] || []).filter(Boolean).length, ganhas = id => S.games.filter(g => g.opp === id && g.mode !== 'local' && (g.r === 1) === (g.color === 'w') && g.r !== .5).length, lend = () => Object.values(S.lend).filter(v => v >= 40).length, exp = () => S.runs.won ? 8 : Math.max(S.runs.best, S.run?.n || 0);
const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
// cada regra: [como está, quanto falta chegar, texto]
const R = {};
const mundo = (m, v, alvos, txt) => MUNDOS[m].forEach((id, i) => R['pbe'[i] + ':' + id] = [v, alvos[i], txt(alvos[i])]);
for (const id of RANKS.flatMap(r => r.opp.map(o => o[0]))) mundo(id, () => st(id), [1, 2, 3], n => n === 1 ? `Vence ${OPP[id].name} na campanha` : `${n} estrelas contra ${OPP[id].name}`);
mundo('espelho', () => ganhas('espelho'), [1, 3, 6], n => `${pl(n, 'vitória', 'vitórias')} contra ${OPP.espelho.name}`);
R['p:circuito'] = [() => S.ach.machine ? 40 : Math.min(39, Math.max(0, ...S.games.filter(g => g.opp === 'maquina' && !g.fen).map(g => g.m.split(' ').length >> 1))), 40, 'Aguenta 40 lances contra A Máquina']; R['b:grelha'] = [() => S.esc, 3, 'Sobe 3 degraus da Escada']; R['e:falha'] = [() => S.esc, 6, 'Sobe 6 degraus da Escada'];
mundo('xatelie', lend, [1, 3, 6], n => `Ganha estrelas em ${pl(n, 'partida lendária', 'partidas lendárias')}`);
mundo('xoficina', () => S.esc, [1, 2, 4], n => `Sobe ${pl(n, 'degrau', 'degraus')} da Escada`);
mundo('xnorte', exp, [8, 3, 5], n => n === 8 ? 'Completa uma Expedição' : `Vence ${n} batalhas numa Expedição`);
mundo('xdoce', () => S.days.streak, [3, 7, 14], n => `Joga ${n} dias seguidos`);
mundo('xarcada', () => S.puz.storm, [8, 12, 18], n => `Resolve ${n} puzzles numa rajada`);
mundo('xescola', () => S.dias, [1, 5, 10], n => `Completa ${pl(n, 'treino do dia', 'treinos do dia')}`);
mundo('xpapel', () => S.puz.ok, [25, 75, 150], n => `Resolve ${n} puzzles`);
for (const r of RANKS) R[(r.unlock[0] === 'board' ? 'b:' : 'p:') + r.unlock[1]] = [() => st(r.opp[1][0]), 1, `Vence ${OPP[r.opp[1][0]].name}, na ${r.n}.ª fila`];
export const TUDO = [...Object.keys(PIECES).map(k => 'p:' + k), ...Object.keys(BOARDS).map(k => 'b:' + k), ...Object.keys(FX).map(k => 'e:' + k)];
export const regra = k => R[k] && { v: Math.min(R[k][0](), R[k][1]), n: R[k][1], t: R[k][2] };
export const tenho = k => S.set.unlockAll || FREE.includes(k) || !!S.col.got[k];
export const quantos = () => TUDO.filter(tenho).length;
export const nome = k => k[0] === 'p' ? PIECES[k.slice(2)][0] : k[0] === 'b' ? BOARDS[k.slice(2)][0] : FX[k.slice(2)];
export const mundoDe = k => Object.keys(MUNDOS).find(m => MUNDOS[m]['pbe'.indexOf(k[0])] === k.slice(2));
// Vê o que já foi merecido. O que se ganha fica ganho, mesmo que a contagem depois desça (dias seguidos, por exemplo).
export function conferir() { const nv = []; for (const k in R) if (!S.col.got[k] && R[k][0]() >= R[k][1]) { S.col.got[k] = Date.now(); S.col.novo.push(k); nv.push(k); } return nv; }

/* ---------- temas de tabuleiro ---------- */
// O tema junta tabuleiro, peças e efeito de cada lado. Contra um adversário com mundo próprio, o lado dele joga com o que é dele.
export const meuTema = () => ({ b: S.set.board, w: S.set.pieces, k: S.set.pieces, ew: S.set.fxs, ek: S.set.fxs });
export function temaDe(opp, minha = 'w') { const t = meuTema(), m = S.set.mundo && MUNDOS[opp]; if (!m) return t; t.b = m[1]; if (minha === 'w') { t.k = m[0]; t.ek = m[2]; } else { t.w = m[0]; t.ew = m[2]; } return t; }
// Cada conjunto é uma folha 6x2 (pnbrqk; brancas em cima, folga de 4% entre filas). peca() dá o valor de "background", fig() a chave para os efeitos.
export const peca = (set, t) => `url(assets/pieces/${set}.webp) ${'pnbrqk'.indexOf(t[1]) * 20}% ${t[0] === 'w' ? 0 : 100}%/600% 204% no-repeat`, fig = (set, t) => `${set}/${t}`;
// Miniaturas da coleção: uma folha com o bispo preto e o cavalo branco de cada conjunto, outra com um canto de cada tabuleiro, por ordem alfabética.
const oP = Object.keys(PIECES).sort(), oB = Object.keys(BOARDS).sort(), em = (L, i) => i * 100 / (L.length - 1);
export const pecaM = (set, t) => `url(assets/pieces/_mini.webp) ${em(oP, oP.indexOf(set))}% ${t[0] === 'b' ? 0 : 100}%/${oP.length * 100}% 204% no-repeat`, tabM = b => `url(assets/boards/_mini.webp) ${em(oB, oB.indexOf(b))}% 0/${oB.length * 100}% 100% no-repeat`;
