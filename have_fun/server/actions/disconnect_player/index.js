// @ts-check
/** @typedef {import('../../players/index.js').Players} Players */
/** @typedef {import('../../matches/index.js').Matches} Matches */

/** Uma aba fechou: quando não sobra nenhuma, o jogador aparece como desconectado na partida. */
export class DisconnectPlayer {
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
    record.sockets = Math.max(0, record.sockets - 1);
    if (!record.sockets) this.matches.current(playerId)?.setOnline(playerId, false);
  }
}
