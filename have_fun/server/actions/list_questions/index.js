// @ts-check
/** @typedef {import('../../question_bank/index.js').QuestionBank} QuestionBank */

/** Todas as perguntas cadastradas. */
export class ListQuestions {
  /** @param {QuestionBank} bank */
  constructor(bank) {
    this.bank = bank;
  }

  execute() {
    return this.bank.list();
  }
}
