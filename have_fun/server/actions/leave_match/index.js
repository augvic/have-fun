// @ts-check
/** @typedef {import('../../players/index.js').Players} Players */
/** @typedef {import('../../matches/index.js').Matches} Matches */

/** Sai da partida atual (perde os pontos dela). */
export class LeaveMatch {
  /** @param {Matches} matches */
  constructor(matches) {
    this.matches = matches;
  }

  /** @param {string} playerId */
  execute(playerId) {
    this.matches.current(playerId)?.removePlayer(playerId);
  }
}
