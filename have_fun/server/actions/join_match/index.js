// @ts-check
/** @typedef {import('../../players/index.js').Players} Players */
/** @typedef {import('../../matches/index.js').Matches} Matches */
/** @typedef {import('../../../translations/index.js').Translations} Translations */
import { PublicError } from '../../errors/index.js';

/** Entra numa partida da lista. */
export class JoinMatch {
  /**
   * @param {Players} players
   * @param {Matches} matches
   * @param {Translations} translations
   */
  constructor(players, matches, translations) {
    this.players = players;
    this.matches = matches;
    this.translations = translations;
  }

  /**
   * @param {string} playerId
   * @param {Record<string, unknown>} payload { id } da partida
   */
  execute(playerId, payload) {
    const { t } = this.translations;
    const current = this.matches.current(playerId);
    const target = this.matches.get(String(payload.id));
    if (current && current === target) return;
    if (current) throw new PublicError(t('Saia da partida atual antes de entrar em outra'));
    if (!target) throw new PublicError(t('Partida não encontrada'));
    const record = this.players.ensure(playerId);
    target.addPlayer({ id: playerId, name: record.name, avatar: record.avatar });
    record.matchId = target.id;
  }
}
