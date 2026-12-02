// @ts-check
/** @typedef {import('../../question_bank/index.js').QuestionBank} QuestionBank */

/** Cadastra uma pergunta nova. */
export class AddQuestion {
  /** @param {QuestionBank} bank */
  constructor(bank) {
    this.bank = bank;
  }

  /** @param {unknown} input */
  execute(input) {
    return this.bank.add(input);
  }
}
