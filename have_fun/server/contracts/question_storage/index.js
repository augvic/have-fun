// @ts-check
/** @typedef {import('../../../entities/question/index.js').Question} Question */

/**
 * Guarda as perguntas entre uma execução e outra.
 * `readAll` devolve null quando o armazenamento acabou de ser criado (primeira execução: entram as
 * perguntas de exemplo); o conteúdo lido ainda não foi validado.
 * @typedef {{
 *   readAll(): unknown[] | null,
 *   insert(question: Question): void,
 *   update(question: Question): void,
 *   remove(id: string): void,
 *   replaceAll(questions: readonly Question[]): void,
 *   insertMany(questions: readonly Question[]): void,
 *   location: string,
 * }} QuestionStorage
 */

export {};
