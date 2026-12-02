// @ts-check

/** @typedef {{ id: string, name: string, avatar: string }} Profile */

/**
 * Nome, avatar e id do jogador, guardados no navegador.
 * ?jogador=2 na URL dá outro "espaço" (útil para abrir vários jogadores no mesmo navegador).
 */
export class ProfileStore {
  /**
   * @param {Storage | null} storage localStorage
   * @param {string} slot sufixo das chaves (vazio = jogador padrão)
   * @param {() => string} newId gera o id de um jogador novo
   */
  constructor(storage, slot, newId) {
    this.storage = storage;
    this.slot = slot;
    this.newId = newId;
  }

  /**
   * Perfil salvo; sem perfil ainda, um id novo e o avatar sugerido.
   * @param {string} suggestedAvatar
   * @returns {Profile}
   */
  load(suggestedAvatar) {
    const id = this.get('havefun_id') || this.newId();
    this.set('havefun_id', id);
    return { id, name: this.get('havefun_name') || '', avatar: this.get('havefun_avatar') || suggestedAvatar };
  }

  /**
   * @param {string} name
   * @param {string} avatar
   */
  save(name, avatar) {
    this.set('havefun_name', name);
    this.set('havefun_avatar', avatar);
  }

  /**
   * Lê a chave nova (havefun_*); se não existir, aproveita a antiga (jwfun_*) do nome anterior do app.
   * @param {string} key
   */
  get(key) {
    try {
      const value = this.storage?.getItem(key + this.slot) ?? null;
      if (value != null) return value;
      const old = this.storage?.getItem(key.replace(/^havefun_/, 'jwfun_') + this.slot) ?? null;
      if (old != null) this.storage?.setItem(key + this.slot, old);
      return old;
    } catch { return null; }
  }

  /**
   * @param {string} key
   * @param {string} value
   */
  set(key, value) {
    try { this.storage?.setItem(key + this.slot, value); } catch { /* sem storage */ }
  }
}
