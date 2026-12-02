// @ts-check

/**
 * Quem está conectado: nome e avatar escolhidos, em que partida está e quantas abas abertas tem.
 * @typedef {{ name: string, avatar: string, matchId: string | null, sockets: number }} PlayerRecord
 */

/** Registro dos jogadores, pelo id que cada navegador guarda. */
export class Players {
  constructor() {
    /** @type {Map<string, PlayerRecord>} */
    this.records = new Map();
  }

  /** @param {string} playerId */
  get(playerId) {
    return this.records.get(playerId) || null;
  }

  /**
   * O registro do jogador, criado na primeira vez.
   * @param {string} playerId
   */
  ensure(playerId) {
    let record = this.records.get(playerId);
    if (!record) {
      record = { name: '', avatar: '🙂', matchId: null, sockets: 0 };
      this.records.set(playerId, record);
    }
    return record;
  }

  /**
   * Id válido (gerado pelo navegador) ou null.
   * @param {unknown} value
   */
  validId(value) {
    return typeof value === 'string' && /^[\w-]{6,64}$/.test(value) ? value : null;
  }

  /**
   * Nome limpo: espaços simples, até 20 caracteres.
   * @param {unknown} value
   */
  cleanName(value) {
    return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 20);
  }

  /**
   * Avatar limpo (um emoji; alguns ocupam vários caracteres).
   * @param {unknown} value
   */
  cleanAvatar(value) {
    return String(value ?? '').trim().slice(0, 8);
  }
}
