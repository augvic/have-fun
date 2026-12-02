// @ts-check

/** @typedef {import('../../../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../../../game_state/index.js').GameState} GameState */

/** "Prepare-se!" com a contagem 3, 2, 1, JÁ! */
export class CountdownPhase {
  /**
   * @param {Translations} tr
   * @param {GameState} state
   */
  constructor(tr, state) {
    this.tr = tr;
    this.state = state;
  }

  render() {
    const { t } = this.tr;
    const n = this.state.secondsLeft() ?? 0;
    return `<div class="card center"><h2>${t('Prepare-se!')}</h2><div class="ready-count"><span data-noout data-key="c${n}">${n > 0 ? n : t('JÁ!')}</span></div></div>`;
  }
}
