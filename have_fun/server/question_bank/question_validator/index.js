// @ts-check
import { randomUUID } from 'node:crypto';
import { CATEGORIES } from '../../../rules/index.js';
import { PublicError } from '../../errors/index.js';

/** @typedef {import('../../../entities/question/index.js').Question} Question */
/** @typedef {import('../../../rules/index.js').Category} Category */
/** @typedef {import('../../../translations/index.js').Translations} Translations */

const BLANK = /_{3,}/g;

/**
 * Transforma o que chegou (formulário do admin, arquivo importado, arquivo salvo) numa pergunta
 * válida, ou recusa com uma mensagem que pode ser mostrada.
 */
export class QuestionValidator {
  /** @param {Translations} translations */
  constructor(translations) {
    this.translations = translations;
  }

  /**
   * @param {unknown} input
   * @param {string} [id] mantém o id ao editar/carregar; sem id, gera um novo
   * @returns {Question}
   */
  validate(input, id) {
    const { t } = this.translations;
    if (!input || typeof input !== 'object') throw new PublicError(t('Dados inválidos'));
    const raw = /** @type {Record<string, unknown>} */ (input);
    const type = raw.type;
    if (!this.isCategory(type)) throw new PublicError(t('Tipo de pergunta inválido'));
    const text = this.str(raw.text, type === 'mimic' || type === 'draw' ? 80 : 1000);
    if (!text) throw new PublicError(t('O texto é obrigatório'));
    const base = { id: id || randomUUID(), text, createdAt: Number(raw.createdAt) || Date.now() };

    if (type === 'multiple') {
      const options = (Array.isArray(raw.options) ? raw.options : []).map((o) => this.str(o, 300));
      if (options.length < 2 || options.length > 6) throw new PublicError(t('Informe de 2 a 6 alternativas'));
      if (options.some((o) => !o)) throw new PublicError(t('Nenhuma alternativa pode ficar vazia'));
      const correct = Number(raw.correct);
      if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) throw new PublicError(t('Marque a alternativa correta'));
      return { ...base, type, options, correct };
    }
    if (type === 'complete') {
      const n = (text.match(BLANK) || []).length;
      if (n < 1) throw new PublicError(t('Use ___ (3 underlines) para marcar cada lacuna no texto'));
      const blanks = (Array.isArray(raw.blanks) ? raw.blanks : []).map((b) => this.list(b));
      if (blanks.length !== n || blanks.some((b) => !b.length)) throw new PublicError(t('Informe a resposta de cada uma das {n} lacuna(s)', { n }));
      return { ...base, type, blanks };
    }
    // Dicas reveladas em ordem por quem imita/desenha. Aceita o campo antigo "hint" (uma dica só).
    const hintsRaw = Array.isArray(raw.hints) ? raw.hints : raw.hint ? [raw.hint] : [];
    const hints = hintsRaw.map((h) => this.str(h, 120)).filter(Boolean).slice(0, 10);
    return { ...base, type, hints };
  }

  /**
   * @param {unknown} value
   * @returns {value is Category}
   */
  isCategory(value) {
    return typeof value === 'string' && /** @type {readonly string[]} */ (CATEGORIES).includes(value);
  }

  /**
   * @param {unknown} value
   * @param {number} max
   */
  str(value, max = 500) {
    return String(value ?? '').trim().slice(0, max);
  }

  /**
   * Respostas aceitas de uma lacuna: lista, ou texto separado por ";".
   * @param {unknown} value
   */
  list(value) {
    return (Array.isArray(value) ? value : String(value ?? '').split(';')).map((s) => this.str(s, 200)).filter(Boolean);
  }
}
