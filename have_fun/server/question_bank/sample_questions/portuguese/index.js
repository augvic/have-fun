// @ts-check
// Perguntas de exemplo em português.
// Usadas só na primeira execução, quando ainda não há perguntas salvas. Só dados.

/** @typedef {import('../../../../entities/question/index.js').Question} Question */
/** @typedef {Omit<import('../../../../entities/question/index.js').MultipleQuestion, 'id' | 'createdAt'>} MultipleSample */
/** @typedef {Omit<import('../../../../entities/question/index.js').CompleteQuestion, 'id' | 'createdAt'>} CompleteSample */
/** @typedef {Omit<import('../../../../entities/question/index.js').PerformQuestion, 'id' | 'createdAt'>} PerformSample */
/** @typedef {MultipleSample | CompleteSample | PerformSample} Sample */

/** @type {(text: string, options: string[], correct: number) => MultipleSample} */
const m = (text, options, correct) => ({ type: 'multiple', text, options, correct });
/** @type {(text: string, blanks: string[][]) => CompleteSample} */
const c = (text, blanks) => ({ type: 'complete', text, blanks });
/** @type {(text: string, ...hints: string[]) => PerformSample} */
const i = (text, ...hints) => ({ type: 'mimic', text, hints });
/** @type {(text: string, ...hints: string[]) => PerformSample} */
const d = (text, ...hints) => ({ type: 'draw', text, hints });

/** @type {PerformSample[]} */
const drawSeeds = [
  d('Casa', 'Lugar', 'Tem telhado', 'Onde a gente mora'),
  d('Sol', 'Natureza', 'Fica no céu', 'Esquenta o dia'),
  d('Árvore', 'Natureza', 'Tem tronco', 'Dá sombra e frutos'),
  d('Gato', 'Animal', 'Faz miau', 'Tem bigodes'),
  d('Bicicleta', 'Veículo', 'Tem duas rodas', 'Anda com pedais'),
  d('Guarda-chuva', 'Objeto', 'Usado quando chove', 'Abre e fecha'),
  d('Avião', 'Veículo', 'Voa', 'Tem asas e piloto'),
  d('Peixe', 'Animal', 'Vive na água', 'Tem barbatanas'),
  d('Bolo de aniversário', 'Comida', 'Doce', 'Tem velinhas'),
  d('Castelo', 'Lugar', 'Tem torres', 'Onde mora o rei'),
  d('Foguete', 'Veículo', 'Vai para o espaço', 'Solta fogo embaixo'),
  d('Óculos', 'Objeto', 'Usado no rosto', 'Ajuda a enxergar'),
  d('Relógio', 'Objeto', 'Tem ponteiros', 'Mostra as horas'),
  d('Barco', 'Veículo', 'Anda na água', 'Pode ter vela'),
  d('Sorvete', 'Comida', 'Gelado', 'Vem na casquinha'),
  d('Montanha', 'Natureza', 'Muito alta', 'Dá para escalar'),
];

/** @type {readonly Sample[]} */
export const PORTUGUESE = Object.freeze([
  m('Qual é o maior planeta do Sistema Solar?', ['Terra', 'Júpiter', 'Saturno', 'Marte'], 1),
  m('Quantas patas tem uma aranha?', ['6', '8', '10', '12'], 1),
  m('Qual é a capital do Brasil?', ['Rio de Janeiro', 'São Paulo', 'Brasília', 'Salvador'], 2),
  m('Que cor se forma ao misturar azul e amarelo?', ['Verde', 'Roxo', 'Laranja', 'Marrom'], 0),
  m('Quantos dias tem um ano bissexto?', ['364', '365', '366', '367'], 2),
  m('Qual animal é conhecido como o "rei da selva"?', ['Tigre', 'Elefante', 'Leão', 'Gorila'], 2),
  m("Qual é o elemento químico de símbolo 'Au'?", ['Prata', 'Ouro', 'Alumínio', 'Argônio'], 1),
  m('Em que ano o ser humano pisou na Lua pela primeira vez?', ['1965', '1969', '1972', '1959'], 1),
  m('Qual é o osso mais longo do corpo humano?', ['Úmero', 'Tíbia', 'Fêmur', 'Rádio'], 2),
  m('Qual é o maior oceano da Terra?', ['Atlântico', 'Índico', 'Ártico', 'Pacífico'], 3),
  m('Quantos lados tem um heptágono?', ['6', '7', '8', '9'], 1),
  m('Qual país tem a maior população do mundo (2024)?', ['China', 'Índia', 'Estados Unidos', 'Indonésia'], 1),

  c('O Sol nasce no ___ e se põe no ___.', [['leste', 'oriente', 'este', 'nascente'], ['oeste', 'ocidente', 'poente']]),
  c('Água mole em pedra dura, tanto bate até que ___.', [['fura']]),
  c('A ___ é o satélite natural da Terra.', [['lua']]),
  c('Uma semana tem ___ dias.', [['7', 'sete']]),
  c('A fórmula química da água é ___.', [['h2o']]),
  c('Quem com ferro fere, com ___ será ferido.', [['ferro']]),
  c('O processo em que as plantas produzem energia a partir da luz é a ___.', [['fotossintese']]),
  c('O coração humano tem ___ cavidades: dois átrios e dois ___.', [['4', 'quatro'], ['ventriculos']]),

  i('Elefante', 'Animal', 'É muito grande', 'Tem tromba'),
  i('Macaco', 'Animal', 'Vive nas árvores', 'Adora banana'),
  i('Galinha', 'Animal', 'Tem penas', 'Bota ovos'),
  i('Escovar os dentes', 'Ação', 'Feito no banheiro', 'Usa pasta'),
  i('Dirigir um carro', 'Ação', 'Usa volante', 'Precisa de carteira'),
  i('Pescar', 'Ação', 'Feito no rio ou no mar', 'Usa vara e anzol'),
  i('Cachorro', 'Animal', 'Melhor amigo do homem', 'Late'),
  i('Tocar violão', 'Ação', 'Música', 'Instrumento de cordas'),
  i('Nadar', 'Ação', 'Feito na água', 'Esporte de piscina'),
  i('Dormir', 'Ação', 'Feito à noite', 'Na cama'),
  i('Astronauta', 'Profissão', 'Usa capacete', 'Vai para o espaço'),
  i('Pinguim', 'Animal', 'Vive no gelo', 'Anda balançando'),
  i('Fazer pizza', 'Ação', 'Comida italiana', 'Abre a massa e põe no forno'),
  i('Pintor', 'Profissão', 'Usa pincel', 'Trabalha com tinta'),
  i('Mergulhador', 'Profissão', 'Fica embaixo da água', 'Usa cilindro de oxigênio'),
  i('Equilibrista', 'Circo', 'Precisa de equilíbrio', 'Anda na corda bamba'),
  i('Dentista', 'Profissão', 'Cuida da boca', 'Usa broca'),
  i('Fotógrafo', 'Profissão', 'Usa câmera', 'Pede para sorrir'),

  ...drawSeeds,
]);
