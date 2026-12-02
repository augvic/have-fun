// @ts-check

/** @typedef {import('socket.io-client').Socket} Socket */
/** @typedef {import('socket.io-client').io} IoFactory */
/** @typedef {import('../../../entities/act_reply/index.js').ActReply} ActReply */
/** @typedef {import('../../../entities/server_events/index.js').ServerEvents} ServerEvents */
/** @typedef {import('../profile_store/index.js').Profile} Profile */

/**
 * O que a conexão avisa: conectou/caiu e cada evento do servidor.
 * @typedef {{
 *   connected(on: boolean): void,
 *   state(state: ServerEvents['state']): void,
 *   matches(list: ServerEvents['matches']): void,
 *   notice(message: string): void,
 *   draw(op: ServerEvents['draw']): void,
 * }} ConnectionListener
 */

/** Conversa com o servidor: socket.io em tempo real e a rota de informações da rede. */
export class Connection {
  /**
   * @param {IoFactory} io cliente do socket.io (carregado pela página)
   * @param {typeof fetch} fetch
   */
  constructor(io, fetch) {
    this.io = io;
    this.fetch = fetch;
    /** @type {Socket | null} */
    this.socket = null;
  }

  get open() {
    return !!this.socket;
  }

  /**
   * Conecta (uma vez só) identificando o jogador.
   * @param {Profile} profile
   * @param {ConnectionListener} listener
   */
  connect(profile, listener) {
    if (this.socket) return;
    const socket = this.io({ auth: { playerId: profile.id, name: profile.name, avatar: profile.avatar } });
    socket.on('connect', () => listener.connected(true));
    socket.on('disconnect', () => listener.connected(false));
    socket.on('matches', (list) => listener.matches(list));
    socket.on('notice', (msg) => listener.notice(msg));
    socket.on('state', (s) => listener.state(s));
    socket.on('draw', (op) => listener.draw(op));
    this.socket = socket;
  }

  /**
   * Manda uma ação e espera a resposta.
   * @param {string} type
   * @param {Record<string, unknown>} [payload]
   * @returns {Promise<ActReply>}
   */
  act(type, payload = {}) {
    return new Promise((resolve) => {
      if (!this.socket) { resolve({ ok: false }); return; }
      this.socket.emit('act', type, payload, (/** @type {ActReply | undefined} */ res) => resolve(res || { ok: false }));
    });
  }

  /**
   * Manda uma ação sem esperar resposta (traços de desenho, muitos por segundo).
   * @param {string} type
   * @param {Record<string, unknown>} payload
   */
  send(type, payload) {
    this.socket?.emit('act', type, payload);
  }

  /** Endereços do servidor na rede local. @returns {Promise<string[]>} */
  async lanUrls() {
    try {
      const data = await (await this.fetch('/api/info')).json();
      return Array.isArray(data.urls) ? data.urls : [];
    } catch { return []; }
  }
}
