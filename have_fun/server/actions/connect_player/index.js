// @ts-check
/** @typedef {import('../../players/index.js').Players} Players */
/** @typedef {import('../../matches/index.js').Matches} Matches */

/**
 * Uma aba do jogo conectou: registra (ou atualiza) nome e avatar do jogador.
 * Devolve o id dele e a lista do lobby, ou null se a identificação for inválida.
 */
export class ConnectPlayer {
  /**
   * @param {Players} players
   * @param {Matches} matches
   */
  constructor(players, matches) {
    this.players = players;
    this.matches = matches;
  }

  /** @param {unknown} auth { playerId, name, avatar } guardados no navegador */
  execute(auth) {
    const data = auth && typeof auth === 'object' ? /** @type {Record<string, unknown>} */ (auth) : {};
    const playerId = this.players.validId(data.playerId);
    if (!playerId) return null;
    const record = this.players.ensure(playerId);
    record.name = this.players.cleanName(data.name) || record.name || 'Jogador';
    record.avatar = this.players.cleanAvatar(data.avatar) || record.avatar;
    record.sockets++;
    return { playerId, lobby: this.matches.lobbyList() };
  }
}
