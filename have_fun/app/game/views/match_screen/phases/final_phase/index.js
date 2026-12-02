// @ts-check

/** @typedef {import('../../../../../../entities/match_state/index.js').MatchState} MatchState */
/** @typedef {import('../../../../../../entities/match_state/index.js').FinalView} FinalView */
/** @typedef {import('../../../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../../../game_state/index.js').GameState} GameState */
/** @typedef {import('../../../fragments/index.js').Fragments} Fragments */

/** Resultado final: pódio, restante do ranking e jogar de novo. */
export class FinalPhase {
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

  /**
   * @param {FinalView} v
   * @param {MatchState} s
   */
  render(v, s) {
    const { t } = this.tr;
    const f = this.fragments;
    const ps = [...s.players].sort((a, b) => b.score - a.score);
    const places = [2, 1, 3];
    const pod = [ps[1], ps[0], ps[2]].map((p, i) => p ? `<div class="pl p${places[i]}"><div class="e">${f.esc(p.avatar)}</div><div class="nm">${f.esc(p.name)}</div><div class="muted small">${t('{n} pts', { n: p.score })}</div><div class="block">${this.tr.ordinal(places[i])}</div></div>` : '').join('');
    const rest = ps.slice(3).map((p, i) => ({ pid: p.id, pos: i + 4, sub: t('{n} pontos', { n: p.score }) }));
    const winner = ps[0];
    return `<div class="card center final">
        ${v.ended ? `<div class="badges"><span class="badge">⏹ ${t('Partida encerrada pelo dono')}</span></div>` : ''}
        <h2>🎉 ${winner?.id === s.me ? t('Você venceu!') : t('{name} venceu!', { name: f.esc(winner?.name) })}</h2>
        <div class="podium">${pod}</div>
        ${rest.length ? f.rankList(rest) : ''}
        ${this.state.isHost() ? `<button class="btn big green" data-act="again">🔁 ${t('Jogar de novo')}</button>` : `<p class="muted">${t('O anfitrião pode iniciar uma nova partida.')}</p>`}
        <button class="btn big gray" data-act="leave">${t('Voltar ao lobby')}</button>
      </div>`;
  }
}
