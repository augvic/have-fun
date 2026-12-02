// @ts-check
/** @typedef {import('../../players/index.js').Players} Players */
/** @typedef {import('../../matches/index.js').Matches} Matches */

/**
 * Depois de conectar: se o jogador estava numa partida (recarregou a página, caiu a internet),
 * volta para ela. Devolve se está numa partida.
 */
export class ResumeMatch {
  /**
   * @param {Players} players
   * @param {Matches} matches
   */
  constructor(players, matches) {
    this.players = players;
    this.matches = matches;
  }

  /** @param {string} playerId */
  execute(playerId) {
    const record = this.players.ensure(playerId);
    const match = this.matches.current(playerId);
    if (!match) { record.matchId = null; return false; }
    match.rename(playerId, record.name, record.avatar);
    match.setOnline(playerId, true);
    return true;
  }
}
