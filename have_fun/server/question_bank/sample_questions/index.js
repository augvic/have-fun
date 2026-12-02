// @ts-check
// Perguntas de exemplo de cada idioma (só dados). Na primeira execução, entram as do idioma escolhido.
import { ENGLISH } from './english/index.js';
import { PORTUGUESE } from './portuguese/index.js';

/** @typedef {import('./portuguese/index.js').Sample} Sample */

/** @type {Readonly<Record<import('../../../translations/index.js').Language, readonly Sample[]>>} */
export const SAMPLE_QUESTIONS = Object.freeze({ pt: PORTUGUESE, en: ENGLISH });
