// @ts-check
/** @typedef {import('socket.io').Server} SocketServer */
/** @typedef {import('socket.io').Socket} Socket */
/** @typedef {import('../../entities/server_events/index.js').ServerEvents} ServerEvents */

/**
 * Entrega eventos pelo socket.io (implementa o contrato Messenger). Cada jogador tem uma "sala"
 * com todas as conexões dele (várias abas, reconexões).
 */
export class Broadcaster {
  /** @param {SocketServer} io */
  constructor(io) {
    this.io = io;
  }

  /**
   * Coloca a conexão na sala do jogador.
   * @param {Socket} socket
   * @param {string} playerId
   */
  join(socket, playerId) {
    socket.join(this.room(playerId));
  }

  /**
   * @template {keyof ServerEvents} K
   * @param {string} playerId
   * @param {K} event
   * @param {ServerEvents[K]} data
   */
  toPlayer(playerId, event, data) {
    this.io.to(this.room(playerId)).emit(event, data);
  }

  /**
   * @template {keyof ServerEvents} K
   * @param {K} event
   * @param {ServerEvents[K]} data
   */
  toAll(event, data) {
    this.io.emit(event, data);
  }

  /** @param {string} playerId */
  room(playerId) {
    return 'p:' + playerId;
  }
}
