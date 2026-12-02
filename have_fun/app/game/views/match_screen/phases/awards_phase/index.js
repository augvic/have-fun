// @ts-check

/** @typedef {import('../../../../../../entities/match_state/index.js').MatchState} MatchState */
/** @typedef {import('../../../../../../entities/match_state/index.js').AwardsView} AwardsView */
/** @typedef {import('../../../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../../fragments/index.js').Fragments} Fragments */

/** Prêmios bônus, um de cada vez. */
export class AwardsPhase {
  /**
   * @param {Translations} tr
   * @param {Fragments} fragments
   */
  constructor(tr, fragments) {
    this.tr = tr;
    this.fragments = fragments;
  }

  /**
   * @param {AwardsView} v
   * @param {MatchState} s
   */
  render(v, s) {
    const { t } = this.tr;
    const f = this.fragments;
    return `<div class="card center">
        <h2>⭐ ${t('Prêmios bônus!')} ⭐</h2>
        <p class="muted">${t('Cada prêmio vale +{n} pontos', { n: s.pts.award })}</p>
        ${v.list.length ? v.list.map((a, i) => `<div class="award" style="animation-delay:${0.6 + i * 1.6}s">
          <div class="e">${a.emoji}</div>
          <div style="text-align:left"><b>${f.esc(a.title)}</b><div class="muted small">${f.esc(a.desc)} (${a.value})</div>
          <div>${a.winners.map((id) => f.playerName(id)).join(', ')} ${f.delta(a.bonus)}</div></div></div>`).join('') : `<p>${t('Ninguém levou prêmios desta vez!')}</p>`}
      </div>`;
  }
}
