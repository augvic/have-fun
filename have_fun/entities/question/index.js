// @ts-check
/** @typedef {import('../../rules/index.js').Category} Category */

/**
 * Pergunta de múltipla escolha: `correct` é o índice da alternativa certa.
 * @typedef {{ id: string, type: 'multiple', text: string, options: string[], correct: number, createdAt: number }} MultipleQuestion
 */
/**
 * Complete a frase: cada ___ do texto é uma lacuna; `blanks[i]` são as respostas aceitas da lacuna i.
 * @typedef {{ id: string, type: 'complete', text: string, blanks: string[][], createdAt: number }} CompleteQuestion
 */
/**
 * Imitação/desenho: `text` é o que deve ser imitado/desenhado; `hints` são reveladas em ordem.
 * @typedef {{ id: string, type: 'mimic' | 'draw', text: string, hints: string[], createdAt: number }} PerformQuestion
 */
/** @typedef {MultipleQuestion | CompleteQuestion | PerformQuestion} Question */

export {};
