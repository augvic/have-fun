// @ts-check
/** @typedef {import('../../players/index.js').Players} Players */
/** @typedef {import('../../matches/index.js').Matches} Matches */

/** Troca nome/avatar do jogador (e na partida em que ele estiver). */
export class UpdateProfile {
  /**
   * @param {Players} players
   * @param {Matches} matches
   */
  constructor(players, matches) {
    this.players = players;
    this.matches = matches;
  }

  /**
   * @param {string} playerId
   * @param {Record<string, unknown>} payload { name, avatar }
   */
  execute(playerId, payload) {
    const record = this.players.ensure(playerId);
    record.name = this.players.cleanName(payload.name) || record.name;
    record.avatar = this.players.cleanAvatar(payload.avatar) || record.avatar;
    this.matches.current(playerId)?.rename(playerId, record.name, record.avatar);
  }
}
