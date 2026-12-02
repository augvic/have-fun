// @ts-check
import { PublicError } from '../errors/index.js';

/** @typedef {import('socket.io').Server} SocketServer */
/** @typedef {import('socket.io').Socket} Socket */
/** @typedef {import('../../entities/act_reply/index.js').ActReply} ActReply */
/** @typedef {import('../../entities/act_reply/index.js').ActData} ActData */
/** @typedef {import('../broadcaster/index.js').Broadcaster} Broadcaster */
/** @typedef {import('../../translations/index.js').Translations} Translations */
/** @typedef {import('../actions/index.js').ConnectPlayer} ConnectPlayer */
/** @typedef {import('../actions/index.js').ResumeMatch} ResumeMatch */
/** @typedef {import('../actions/index.js').DisconnectPlayer} DisconnectPlayer */
/** @typedef {import('../actions/index.js').UpdateProfile} UpdateProfile */
/** @typedef {import('../actions/index.js').CreateMatch} CreateMatch */
/** @typedef {import('../actions/index.js').JoinMatch} JoinMatch */
/** @typedef {import('../actions/index.js').LeaveMatch} LeaveMatch */
/** @typedef {import('../actions/index.js').PlayMatch} PlayMatch */
/** @typedef {{ error(message: string, error: unknown): void }} ErrorLogger */

/**
 * @typedef {{
 *   connectPlayer: ConnectPlayer, resumeMatch: ResumeMatch, disconnectPlayer: DisconnectPlayer,
 *   updateProfile: UpdateProfile, createMatch: CreateMatch, joinMatch: JoinMatch,
 *   leaveMatch: LeaveMatch, playMatch: PlayMatch,
 * }} RealtimeActions
 */

/**
 * O lado em tempo real (socket.io): cada aba do jogo conecta, manda ações com o evento "act"
 * e recebe o estado da partida. Cada ação vira uma chamada de caso de uso e uma resposta
 * { ok, … } ou { ok: false, error }.
 */
export class Realtime {
  /**
   * @param {SocketServer} io
   * @param {Broadcaster} broadcaster
   * @param {RealtimeActions} actions
   * @param {Translations} translations
   * @param {ErrorLogger} logger
   */
  constructor(io, broadcaster, actions, translations, logger) {
    this.io = io;
    this.broadcaster = broadcaster;
    this.actions = actions;
    this.translations = translations;
    this.logger = logger;
  }

  start() {
    this.io.on('connection', (socket) => this.connect(socket));
  }

  /** @param {Socket} socket */
  connect(socket) {
    const session = this.actions.connectPlayer.execute(socket.handshake.auth);
    if (!session) { socket.disconnect(true); return; }
    const { playerId } = session;
    this.broadcaster.join(socket, playerId);
    socket.emit('matches', session.lobby);
    // Voltando para uma partida, o estado chega pela sala do jogador; senão, avisa que está fora.
    if (!this.actions.resumeMatch.execute(playerId)) socket.emit('state', null);

    socket.on('act', (type, payload, callback) => {
      const reply = typeof callback === 'function' ? callback : () => {};
      reply(this.dispatch(playerId, String(type), payload));
    });
    socket.on('disconnect', () => this.actions.disconnectPlayer.execute(playerId));
  }

  /**
   * Registro das ações: cada tipo de "act" vai para um caso de uso.
   * @param {string} playerId
   * @param {string} type
   * @param {unknown} rawPayload
   * @returns {ActReply}
   */
  dispatch(playerId, type, rawPayload) {
    const payload = rawPayload && typeof rawPayload === 'object' ? /** @type {Record<string, unknown>} */ (rawPayload) : {};
    try {
      /** @type {ActData | void} */
      let data = undefined;
      switch (type) {
        case 'profile': this.actions.updateProfile.execute(playerId, payload); break;
        case 'create': data = this.actions.createMatch.execute(playerId, payload); break;
        case 'join': this.actions.joinMatch.execute(playerId, payload); break;
        case 'leave': this.actions.leaveMatch.execute(playerId); break;
        default: data = this.actions.playMatch.execute(playerId, type, payload);
      }
      return { ok: true, ...(data || {}) };
    } catch (error) {
      if (error instanceof PublicError) return { ok: false, error: error.message };
      this.logger.error(`Erro inesperado na ação "${type}":`, error);
      return { ok: false, error: this.translations.t('Erro interno.') };
    }
  }
}
