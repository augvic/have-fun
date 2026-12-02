// @ts-check

/** @typedef {import('../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../game_state/index.js').GameState} GameState */
/** @typedef {import('../fragments/index.js').Fragments} Fragments */

/** A lista de partidas abertas e o botão de criar. */
export class LobbyListView {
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

  screen() {
    const { t, n } = this.tr;
    const f = this.fragments, profile = this.state.profile;
    const create = `<button class="btn big yellow" data-act="toggleCreate" data-key="createBtn">➕ ${t('Criar partida')}</button>`;
    const items = this.state.lobby.length ? this.state.lobby.map((m) => {
      const full = m.players >= m.max;
      return `<div class="match-item" data-key="m${f.esc(m.id)}">
        <div class="info">
          <b>${f.esc(m.name)}</b>
          <div class="muted small">${f.esc(m.hostAvatar)} ${f.esc(m.host)} · ${n(m.rounds, '{n} rodada', '{n} rodadas')}</div>
          <div class="avs">${m.avatars.map((a, i) => `<span data-key="a${i}">${f.esc(a)}</span>`).join('')}</div>
        </div>
        <div class="center">
          <div class="tag ${m.playing ? 'live' : 'open'}">${m.playing ? t('Em jogo') : `${m.players}/${m.max}`}</div>
          ${m.playing ? '' : `<button class="btn sm green" style="margin-top:8px" data-act="join" data-arg="${f.esc(m.id)}" ${full ? 'disabled' : ''}>${full ? t('Cheia') : t('Entrar')}</button>`}
        </div></div>`;
    }).join('') : '<div class="empty-state" data-key="empty"><div class="huge float">🕹️</div>' + t('Nenhuma partida ainda.') + '<br>' + t('Crie a primeira!') + '</div>';

    return `<div class="screen" data-key="list">
      ${f.hero(`
        <div class="me-chip"><span style="font-size:1.4rem">${f.esc(profile.avatar)}</span> <b>${f.esc(profile.name)}</b>
        <button class="btn sm ghost" data-act="editProfile">${t('Editar')}</button></div>
      `)}
      ${create}
      <div class="card"><h2>${t('Partidas')}</h2><div class="match-list">${items}</div></div>
    </div>`;
  }
}
