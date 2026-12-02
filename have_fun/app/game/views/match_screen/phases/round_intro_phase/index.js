// @ts-check

/** @typedef {import('../../../../../../entities/match_state/index.js').RoundIntroView} RoundIntroView */
/** @typedef {import('../../../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../../fragments/index.js').Fragments} Fragments */

/** Apresentação da rodada: a categoria sorteada. */
export class RoundIntroPhase {
  /**
   * @param {Translations} tr
   * @param {Fragments} fragments
   */
  constructor(tr, fragments) {
    this.tr = tr;
    this.fragments = fragments;
  }

  /**
   * @param {RoundIntroView} v
   * @param {number} round
   */
  render(v, round) {
    const c = this.fragments.categories[v.type];
    return `<div class="card center intro">
        <h3 class="muted">${this.tr.t('Rodada {n}', { n: round })}</h3>
        <div class="intro-emoji">${c.emoji}</div>
        <h2 class="intro-title">${c.label}</h2>
        <p class="intro-desc">${c.desc}</p>
      </div>`;
  }
}
