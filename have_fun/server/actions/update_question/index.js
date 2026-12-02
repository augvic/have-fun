// @ts-check
/** @typedef {import('../../question_bank/index.js').QuestionBank} QuestionBank */

/** Altera uma pergunta cadastrada. */
export class UpdateQuestion {
  /** @param {QuestionBank} bank */
  constructor(bank) {
    this.bank = bank;
  }

  /**
   * @param {string} id
   * @param {unknown} input
   */
  execute(id, input) {
    return this.bank.update(id, input);
  }
}
