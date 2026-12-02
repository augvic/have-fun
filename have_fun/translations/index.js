// @ts-check
// Traduções do Have Fun, usadas pelo servidor (Node) e pelas páginas (navegador).
// O texto em português é a própria chave: text('Sala de espera') devolve "Waiting room" em inglês
// e o próprio texto em português (ou quando faltar tradução).
// Variáveis: text('Rodada {n} de {total}', { n: 2, total: 8 }).
import { ENGLISH } from './english/index.js';

/** @typedef {'pt' | 'en'} Language */
/** @typedef {Record<string, string | number | null | undefined>} TextVariables */

/** @type {readonly Language[]} */
export const LANGUAGES = Object.freeze(['pt', 'en']);

/** @type {Readonly<Record<Language, Readonly<Record<string, string>> | null>>} */
const DICTIONARIES = Object.freeze({ pt: null, en: ENGLISH });

/** Traduz os textos do app para o idioma escolhido ao iniciar o servidor. */
export class Translations {
  /** @param {Language} language */
  constructor(language) {
    this.language = language;
    this.dictionary = DICTIONARIES[language];
    // Funções "soltas" (podem ser passadas adiante sem perder o this).
    /** @type {(text: string, vars?: TextVariables) => string} */
    this.t = (text, vars) => this.text(text, vars);
    /** @type {(count: number, one: string, many: string) => string} */
    this.n = (count, one, many) => this.plural(count, one, many);
  }

  /**
   * @param {unknown} value
   * @returns {value is Language}
   */
  static isLanguage(value) {
    return typeof value === 'string' && /** @type {readonly string[]} */ (LANGUAGES).includes(value);
  }

  /**
   * @param {string} text
   * @param {TextVariables} [vars]
   */
  text(text, vars) {
    const translated = this.dictionary?.[text];
    let out = translated != null ? translated : text;
    if (vars) out = out.replace(/\{(\w+)\}/g, (match, key) => (vars[key] != null ? String(vars[key]) : match));
    return out;
  }

  /**
   * Plural simples: plural(n, '{n} rodada', '{n} rodadas').
   * @param {number} count
   * @param {string} one
   * @param {string} many
   */
  plural(count, one, many) {
    return this.text(count === 1 ? one : many, { n: count });
  }

  /**
   * Ordinal do pódio: 1º / 1st.
   * @param {number} position
   */
  ordinal(position) {
    if (this.language !== 'en') return `${position}º`;
    return { 1: '1st', 2: '2nd', 3: '3rd' }[position] || `${position}th`;
  }
}
