// @ts-check
import { PublicError } from '../../errors/index.js';

/** @typedef {import('express').Response} Response */
/** @typedef {import('../../../translations/index.js').Translations} Translations */
/** @typedef {{ error(message: string, error: unknown): void }} ErrorLogger */

/**
 * Responde sempre do mesmo jeito: sucesso = os dados em JSON (ou { ok: true });
 * falha = { error } com o status. Só mensagens de PublicError chegam ao navegador como estão;
 * qualquer outra falha é registrada no log e vira "Erro interno.".
 */
export class Responder {
  /**
   * @param {Translations} translations
   * @param {ErrorLogger} logger
   */
  constructor(translations, logger) {
    this.translations = translations;
    this.logger = logger;
  }

  /**
   * @param {Response} res
   * @param {() => unknown} work
   */
  async json(res, work) {
    try {
      const data = await work();
      res.json(data ?? { ok: true });
    } catch (error) {
      this.fail(res, error);
    }
  }

  /**
   * @param {Response} res
   * @param {unknown} error
   */
  fail(res, error) {
    if (error instanceof PublicError) { res.status(error.status).json({ error: error.message }); return; }
    this.logger.error('Erro inesperado numa rota:', error);
    res.status(500).json({ error: this.translations.t('Erro interno.') });
  }
}
