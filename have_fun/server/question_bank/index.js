// @ts-check
import { CATEGORIES } from '../../rules/index.js';
import { PublicError } from '../errors/index.js';

/** @typedef {import('../../entities/question/index.js').Question} Question */
/** @typedef {import('../../entities/question/index.js').PerformQuestion} PerformQuestion */
/** @typedef {import('../../rules/index.js').Category} Category */
/** @typedef {import('../contracts/question_storage/index.js').QuestionStorage} QuestionStorage */
/** @typedef {import('./question_validator/index.js').QuestionValidator} QuestionValidator */
/** @typedef {import('./sample_questions/index.js').Sample} Sample */
/** @typedef {import('../randomness/index.js').Randomness} Randomness */
/** @typedef {import('../../translations/index.js').Translations} Translations */
/** @typedef {{ log(message: string): void, warn(message: string): void }} Logger */

/** As perguntas cadastradas: mantidas em memória e gravadas no armazenamento a cada mudança. */
export class QuestionBank {
  /**
   * @param {QuestionStorage} storage
   * @param {QuestionValidator} validator
   * @param {readonly Sample[]} samples perguntas de exemplo para a primeira execução
   * @param {Randomness} randomness
   * @param {Translations} translations
   * @param {Logger} logger
   */
  constructor(storage, validator, samples, randomness, translations, logger) {
    this.storage = storage;
    this.validator = validator;
    this.samples = samples;
    this.randomness = randomness;
    this.translations = translations;
    this.logger = logger;
    /** @type {Question[]} */
    this.questions = [];
  }

  /** Lê as perguntas salvas; na primeira vez, cria o arquivo com as de exemplo. */
  load() {
    const raw = this.storage.readAll();
    if (raw == null) {
      this.questions = this.samples.map((q) => this.validator.validate(q));
      this.storage.insertMany(this.questions);
      this.logger.log(this.translations.t('Criado {file} com {n} perguntas de exemplo.', { file: this.storage.location, n: this.questions.length }));
      return;
    }
    this.questions = [];
    for (const item of raw) {
      const record = item && typeof item === 'object' ? /** @type {Record<string, unknown>} */ (item) : {};
      const id = typeof record.id === 'string' ? record.id : undefined;
      try { this.questions.push(this.validator.validate(item, id)); } catch (error) { this.logger.warn(`Pergunta ignorada: ${/** @type {Error} */ (error).message}`); }
    }
  }

  /** @returns {readonly Question[]} */
  list() {
    return this.questions;
  }

  /** @param {unknown} input */
  add(input) {
    const q = this.validator.validate(input);
    this.storage.insert(q);
    this.questions.push(q);
    return q;
  }

  /**
   * @param {string} id
   * @param {unknown} input
   */
  update(id, input) {
    const idx = this.questions.findIndex((q) => q.id === id);
    if (idx < 0) throw new PublicError(this.translations.t('Pergunta não encontrada'), 404);
    const fields = input && typeof input === 'object' ? input : {};
    const q = this.validator.validate({ ...fields, createdAt: this.questions[idx].createdAt }, id);
    this.storage.update(q);
    this.questions[idx] = q;
    return q;
  }

  /** @param {string} id */
  remove(id) {
    if (!this.questions.some((q) => q.id === id)) throw new PublicError(this.translations.t('Pergunta não encontrada'), 404);
    this.storage.remove(id);
    this.questions = this.questions.filter((q) => q.id !== id);
  }

  /**
   * Importa uma lista: tudo ou nada (uma pergunta inválida cancela a importação).
   * @param {unknown} list
   * @param {boolean} replace true = substitui todas; false = adiciona às atuais
   */
  importMany(list, replace) {
    const { t } = this.translations;
    if (!Array.isArray(list)) throw new PublicError(t('Arquivo inválido: esperado uma lista de perguntas'));
    const valid = list.map((q, i) => {
      try { return this.validator.validate(q); } catch (error) { throw new PublicError(t('Pergunta {n}: {msg}', { n: i + 1, msg: /** @type {Error} */ (error).message })); }
    });
    if (replace) this.storage.replaceAll(valid);
    else this.storage.insertMany(valid);
    this.questions = replace ? valid : [...this.questions, ...valid];
    return valid.length;
  }

  /** Quantas perguntas há de cada categoria. @returns {Record<Category, number>} */
  counts() {
    /** @type {Record<Category, number>} */
    const c = { multiple: 0, complete: 0, mimic: 0, draw: 0 };
    for (const q of this.questions) c[q.type]++;
    for (const k of CATEGORIES) c[k] ??= 0;
    return c;
  }

  /**
   * Sorteia `n` perguntas da categoria, preferindo as ainda não usadas na partida.
   * @param {Category} type
   * @param {number} n
   * @param {ReadonlySet<string>} used
   */
  pickMany(type, n, used) {
    const all = this.questions.filter((q) => q.type === type);
    const fresh = this.randomness.shuffle(all.filter((q) => !used.has(q.id)));
    const old = this.randomness.shuffle(all.filter((q) => used.has(q.id)));
    return [...fresh, ...old].slice(0, n);
  }

  /**
   * @param {Category} type
   * @param {ReadonlySet<string>} used
   * @returns {Question | null}
   */
  pickOne(type, used) {
    return this.pickMany(type, 1, used)[0] || null;
  }

  /**
   * Perguntas de imitação/desenho para as vezes de uma rodada.
   * @param {'mimic' | 'draw'} type
   * @param {number} n
   * @param {ReadonlySet<string>} used
   * @returns {PerformQuestion[]}
   */
  pickPerform(type, n, used) {
    return this.pickMany(type, n, used).filter(/** @returns {q is PerformQuestion} */ (q) => q.type === 'mimic' || q.type === 'draw');
  }
}
