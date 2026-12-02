// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/** @typedef {import('../../../entities/question/index.js').Question} Question */
/** @typedef {{ id: string, type: string, text: string, details: string, created_at: number }} QuestionRow */

/**
 * Perguntas num banco SQLite (implementa o contrato QuestionStorage), usando o SQLite que já vem
 * com o Node. Cada pergunta é uma linha; o que muda conforme a categoria (alternativas, lacunas,
 * dicas) fica em `details`, como JSON.
 */
export class QuestionDatabase {
  /** @param {string} file caminho do arquivo .db */
  constructor(file) {
    this.location = file;
    /** O arquivo ainda não existia ao abrir (primeira execução). */
    this.created = false;
    /** @type {DatabaseSync | null} */
    this.db = null;
  }

  /** Abre (e cria, se preciso) o banco e a tabela. */
  open() {
    if (this.db) return this.db;
    fs.mkdirSync(path.dirname(this.location), { recursive: true });
    this.created = !fs.existsSync(this.location);
    const db = new DatabaseSync(this.location);
    db.exec(`CREATE TABLE IF NOT EXISTS questions (
      position   INTEGER PRIMARY KEY AUTOINCREMENT,
      id         TEXT NOT NULL UNIQUE,
      type       TEXT NOT NULL,
      text       TEXT NOT NULL,
      details    TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`);
    this.db = db;
    return db;
  }

  /** @returns {unknown[] | null} */
  readAll() {
    const db = this.open();
    if (this.created) return null;
    const rows = /** @type {QuestionRow[]} */ (/** @type {unknown} */ (db.prepare('SELECT id, type, text, details, created_at FROM questions ORDER BY position').all()));
    return rows.map((r) => ({ ...this.parseDetails(r.details), id: r.id, type: r.type, text: r.text, createdAt: r.created_at }));
  }

  /** @param {Question} question */
  insert(question) {
    const { id, type, text, createdAt } = question;
    this.open().prepare('INSERT INTO questions (id, type, text, details, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(id, type, text, this.details(question), createdAt);
  }

  /** @param {Question} question */
  update(question) {
    const { id, type, text, createdAt } = question;
    this.open().prepare('UPDATE questions SET type = ?, text = ?, details = ?, created_at = ? WHERE id = ?')
      .run(type, text, this.details(question), createdAt, id);
  }

  /** @param {string} id */
  remove(id) {
    this.open().prepare('DELETE FROM questions WHERE id = ?').run(id);
  }

  /** Troca todas as perguntas de uma vez (tudo ou nada). @param {readonly Question[]} questions */
  replaceAll(questions) {
    this.transaction(() => {
      this.open().exec('DELETE FROM questions');
      for (const q of questions) this.insert(q);
    });
  }

  /** Acrescenta várias de uma vez (tudo ou nada). @param {readonly Question[]} questions */
  insertMany(questions) {
    this.transaction(() => { for (const q of questions) this.insert(q); });
  }

  /** @param {() => void} work */
  transaction(work) {
    const db = this.open();
    db.exec('BEGIN');
    try { work(); db.exec('COMMIT'); } catch (error) { db.exec('ROLLBACK'); throw error; }
  }

  /**
   * O que é próprio de cada categoria, em JSON.
   * @param {Question} q
   */
  details(q) {
    if (q.type === 'multiple') return JSON.stringify({ options: q.options, correct: q.correct });
    if (q.type === 'complete') return JSON.stringify({ blanks: q.blanks });
    return JSON.stringify({ hints: q.hints });
  }

  /**
   * @param {string} json
   * @returns {Record<string, unknown>}
   */
  parseDetails(json) {
    try {
      const value = JSON.parse(json);
      return value && typeof value === 'object' ? value : {};
    } catch { return {}; }
  }
}
