// @ts-check
/** @typedef {import('../../question_bank/index.js').QuestionBank} QuestionBank */

/** Exclui uma pergunta. */
export class RemoveQuestion {
  /** @param {QuestionBank} bank */
  constructor(bank) {
    this.bank = bank;
  }

  /** @param {string} id */
  execute(id) {
    this.bank.remove(id);
  }
}
