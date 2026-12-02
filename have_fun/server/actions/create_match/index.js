// @ts-check
/** @typedef {import('../../players/index.js').Players} Players */
/** @typedef {import('../../matches/index.js').Matches} Matches */
/** @typedef {import('../../../translations/index.js').Translations} Translations */
import { PublicError } from '../../errors/index.js';

/** Cria uma partida com o jogador como dono; devolve o código dela. */
export class CreateMatch {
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
   * @param {Record<string, unknown>} payload nome e configurações da partida
   */
  execute(playerId, payload) {
    if (this.matches.current(playerId)) throw new PublicError(this.translations.t('Você já está em uma partida'));
    const record = this.players.ensure(playerId);
    const match = this.matches.create(playerId, payload);
    record.matchId = match.id;
    match.addPlayer({ id: playerId, name: record.name, avatar: record.avatar });
    return { id: match.id };
  }
}
