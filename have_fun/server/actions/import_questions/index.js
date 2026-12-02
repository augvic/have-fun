// @ts-check
/** @typedef {import('../../question_bank/index.js').QuestionBank} QuestionBank */

/** Importa uma lista de perguntas (substituindo ou somando às atuais); devolve quantas entraram. */
export class ImportQuestions {
  /** @param {QuestionBank} bank */
  constructor(bank) {
    this.bank = bank;
  }

  /**
   * @param {unknown} list
   * @param {boolean} replace
   */
  execute(list, replace) {
    return this.bank.importMany(list, replace);
  }
}
