// @ts-check
// Regras do jogo: valores fixos usados pelo servidor (que conduz a partida) e pelas páginas
// (estimativa de duração, limites dos botões −/+). Só dados, sem comportamento.

/** @typedef {'multiple' | 'complete' | 'mimic' | 'draw'} Category */
/** @typedef {'lobby' | 'countdown' | 'round_intro' | 'question' | 'reveal' | 'turn_prep' | 'turn' | 'turn_result' | 'scoreboard' | 'awards' | 'final'} Phase */
/** @typedef {{ def: number, min: number, max: number }} TimeLimit */

/** Categorias de pergunta, na ordem em que aparecem em toda parte. @type {readonly Category[]} */
export const CATEGORIES = Object.freeze(['multiple', 'complete', 'mimic', 'draw']);

/** Categorias em que cada jogador tem sua vez de imitar/desenhar. @type {readonly Category[]} */
export const PERFORMANCE_CATEGORIES = Object.freeze(['mimic', 'draw']);

/** Duração das fases sem tempo configurável (ms). */
export const PHASE_DURATIONS = Object.freeze({
  countdown: 4000, intro: 3500, reveal: 8000, scoreboard: 7000,
  turnPrep: 12000, turnResult: 7000, awards: 14000,
});

/** Tempo de resposta de cada categoria (segundos): padrão e limites. @type {Readonly<Record<Category, TimeLimit>>} */
export const ANSWER_TIMES = Object.freeze({
  multiple: { def: 25, min: 5, max: 180 },
  complete: { def: 35, min: 5, max: 180 },
  mimic: { def: 60, min: 15, max: 300 },
  draw: { def: 80, min: 15, max: 300 },
});

/** Passo dos botões −/+ de tempo (segundos). */
export const TIME_STEP = 5;

/** Peso de cada categoria no sorteio da rodada. @type {Readonly<Record<Category, number>>} */
export const CATEGORY_WEIGHTS = Object.freeze({ multiple: 4, complete: 3, mimic: 2, draw: 2 });

/** Cada dica revelada multiplica o valor de um acerto por isto (100 → 50 → 25…). */
export const HINT_DISCOUNT = 0.5;

/** Pontuação. */
export const POINTS = Object.freeze({ correct: 100, fast: 25, performer: 50, award: 150 });

/** Limites e padrões da partida. */
export const MATCH_LIMITS = Object.freeze({
  players: { def: 4, min: 2, max: 12 },
  rounds: { def: 8, min: 1, max: 30 },
});

/** Fases que o dono da partida pode pular. @type {readonly Phase[]} */
export const SKIPPABLE_PHASES = Object.freeze(['round_intro', 'reveal', 'turn_result', 'scoreboard', 'awards']);
