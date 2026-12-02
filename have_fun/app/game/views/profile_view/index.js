// @ts-check

/** @typedef {import('../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../game_state/index.js').GameState} GameState */
/** @typedef {import('../fragments/index.js').Fragments} Fragments */

/** Avatares para escolher (72: a grade fecha com 8 colunas no computador e 6 no celular). */
export const AVATARS = Object.freeze([
  // bichos
  '🐶', '🐱', '🦊', '🐼', '🐸', '🐵', '🦁', '🐯', '🐨', '🐷', '🐮', '🐰', '🐻', '🐹', '🐔', '🐧',
  '🦉', '🦆', '🐢', '🐙', '🦀', '🐳', '🐬', '🦈', '🐝', '🦋', '🐞', '🦒', '🦓', '🐘', '🦔', '🦥',
  '🐺', '🦩',
  // fantasia e personagens
  '🦄', '🐲', '🦖', '👽', '🤖', '👻', '🎃', '🤡', '🧙', '🧛', '🧚', '🥷', '🦸', '🧑‍🚀',
  // comidas
  '🍕', '🍔', '🌮', '🍩', '🍉', '🍓', '🥑', '🍦', '🧁', '🍿',
  // coisas e natureza
  '⭐', '🌈', '🔥', '⚡', '🌵', '🌻', '🍄', '🎸', '⚽', '🏀', '🎲', '🚀', '👑', '💎',
]);

/** Nome e avatar do jogador: tela cheia na primeira vez, modal depois. */
export class ProfileView {
  /**
   * @param {Translations} tr
   * @param {GameState} state
   * @param {Fragments} fragments
   */
  constructor(tr, state, fragments) {
    this.tr = tr;
    this.state = state;
    this.fragments = fragments;
  }

  fields() {
    const { t } = this.tr;
    const f = this.fragments, pick = this.state.ui.avatarPick;
    return `
        <label for="pname">${t('Seu nome')}</label>
        <input id="pname" maxlength="20" placeholder="${t('Digite seu nome')}" value="${f.esc(this.state.profile.name)}" data-enter="saveProfile" autocomplete="off">
        <label>${t('Escolha seu avatar')}</label>
        <div class="avatar-grid">${AVATARS.map((a) => `<button class="${a === pick ? 'sel' : ''}" data-act="avatar" data-arg="${a}">${a}</button>`).join('')}</div>`;
  }

  /** Primeira vez: tela cheia para escolher nome e avatar. */
  screen() {
    const { t } = this.tr;
    return `<div class="screen" data-key="profile">
      ${this.fragments.hero(`<p>${t('Perguntas, imitações e desenhos!')}</p>`)}
      <div class="card">
        <h2>${t('Quem é você?')}</h2>
        ${this.fields()}
        <button class="btn big green" data-act="saveProfile">${t('Entrar no jogo')}</button>
      </div></div>`;
  }

  /** Depois: edição em modal. */
  modal() {
    const { t } = this.tr;
    return `<div class="modal-backdrop" data-key="profileModal">
      <div class="modal card" role="dialog" aria-modal="true" aria-labelledby="pTitle">
        <button class="modal-x" data-act="closeModal" aria-label="${t('Fechar')}">✕</button>
        <h2 id="pTitle">${this.fragments.esc(this.state.ui.avatarPick)} ${t('Editar perfil')}</h2>
        ${this.fields()}
        <div class="modal-actions">
          <button class="btn gray" data-act="closeModal">${t('Cancelar')}</button>
          <button class="btn green" data-act="saveProfile">${t('Salvar')}</button>
        </div>
      </div>
    </div>`;
  }
}
