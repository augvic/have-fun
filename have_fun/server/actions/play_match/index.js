// @ts-check
/** @typedef {import('../../players/index.js').Players} Players */
/** @typedef {import('../../matches/index.js').Matches} Matches */
/** @typedef {import('../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../../entities/act_reply/index.js').ActData} ActData */
import { PublicError } from '../../errors/index.js';

/**
 * Uma jogada dentro da partida (pronto, responder, palpitar, desenhar, dar dica, pular…):
 * a própria partida decide se vale.
 */
export class PlayMatch {
  /**
   * @param {Matches} matches
   * @param {Translations} translations
   */
  constructor(matches, translations) {
    this.matches = matches;
    this.translations = translations;
  }

  /**
   * @param {string} playerId
   * @param {string} type
   * @param {Record<string, unknown>} payload
   * @returns {ActData | void}
   */
  execute(playerId, type, payload) {
    const match = this.matches.current(playerId);
    if (!match) throw new PublicError(this.translations.t('Você não está em uma partida'));
    return match.action(playerId, type, payload);
  }
}
