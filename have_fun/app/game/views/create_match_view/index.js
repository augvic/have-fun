// @ts-check
import { ANSWER_TIMES, CATEGORIES, MATCH_LIMITS, TIME_STEP } from '../../../../rules/index.js';

/** @typedef {import('../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../game_state/index.js').GameState} GameState */
/** @typedef {import('../fragments/index.js').Fragments} Fragments */

/** O modal de nova partida: nome, jogadores, rodadas, categorias e tempos. */
export class CreateMatchView {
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

  modal() {
    const cf = this.state.ui.createForm;
    if (!cf) return '';
    const { t } = this.tr;
    const f = this.fragments, { players, rounds } = MATCH_LIMITS;
    return `<div class="modal-backdrop" data-key="createModal">
      <div class="modal card create-modal" role="dialog" aria-modal="true" aria-labelledby="mTitle">
        <button class="modal-x" data-act="closeModal" aria-label="${t('Fechar')}">✕</button>
        <h2 id="mTitle">🎲 ${t('Nova partida')}</h2>
        <label for="c_name">${t('Nome da partida')}</label>
        <input id="c_name" maxlength="40" value="${f.esc(t('Partida de {name}', { name: this.state.profile.name }))}" autocomplete="off" data-enter="create">
        <div class="times-grid steppers two">
          ${f.stepper({ act: 'cstep', key: 'players', label: `👥 ${t('Jogadores')}`, value: cf.players, min: players.min, max: players.max, step: 1, suffix: '' })}
          ${f.stepper({ act: 'cstep', key: 'rounds', label: `🔁 ${t('Rodadas')}`, value: cf.rounds, min: rounds.min, max: rounds.max, step: 1, suffix: '' })}
        </div>
        <label class="section-label">🗂 ${t('Categorias')}</label>
        ${f.categoryPills(cf.cats, 'ccat')}
        <label class="section-label">⏱ ${t('Tempo por categoria')}</label>
        <div class="times-grid steppers four">${CATEGORIES.map((k) => f.stepper({
          act: 'cstep', key: k, label: `${f.categories[k].emoji} ${f.categories[k].short}`, value: cf.times[k],
          min: ANSWER_TIMES[k].min, max: ANSWER_TIMES[k].max, step: TIME_STEP, suffix: 's', off: !cf.cats.includes(k),
        })).join('')}</div>
        ${f.estimate(cf.players, cf.rounds, cf.times, cf.cats)}
        <div class="modal-actions">
          <button class="btn gray" data-act="closeModal">${t('Cancelar')}</button>
          <button class="btn green" data-act="create">${t('Criar partida')}</button>
        </div>
      </div>
    </div>`;
  }
}
