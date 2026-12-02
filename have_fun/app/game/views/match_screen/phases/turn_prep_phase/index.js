// @ts-check

/** @typedef {import('../../../../../../entities/match_state/index.js').TurnView} TurnView */
/** @typedef {import('../../../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../../../game_state/index.js').GameState} GameState */
/** @typedef {import('../../../fragments/index.js').Fragments} Fragments */

/** Preparação da vez: quem vai imitar/desenhar vê a palavra secreta; os outros se preparam. */
export class TurnPrepPhase {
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

  /** @param {TurnView} v */
  render(v) {
    const { t } = this.tr;
    const f = this.fragments;
    const turn = `<p class="muted center small">${t('Vez {n} de {total}', { n: v.turn, total: v.total })}</p>`;
    const draw = v.type === 'draw';
    if (v.isPerformer) {
      return `<div class="card center">${f.typeBadges(v.type)}${turn}
          <h2>${f.categories[v.type].emoji} ${draw ? t('Sua vez de desenhar!') : t('Sua vez de imitar!')}</h2>
          <p>${draw ? t('Desenhe sem escrever letras ou números!') : t('Não fale nem escreva a palavra. Só gestos, sons e expressões!')}</p>
          <div class="secret"><div class="lbl">${t('Só você está vendo:')}</div><div class="item">${f.esc(v.item)}</div></div>
          ${f.performerHints(v, true)}
          <button class="btn big green" data-act="perform" data-arg="start">${draw ? t('Começar a desenhar!') : t('Começar a imitar!')} ▶</button>
        </div>`;
    }
    const performer = this.state.player(v.performer);
    return `<div class="card center">${f.typeBadges(v.type)}${turn}
        <div class="huge float">${f.esc(performer?.avatar)}</div>
        <h2>${t(draw ? '{name} vai desenhar!' : '{name} vai imitar!', { name: f.esc(performer?.name) })}</h2>
        <p class="muted">${t('Prepare-se para adivinhar. A resposta tem que ser <b>exata</b>:')}</p>
        ${f.pattern(v.pattern)}</div>`;
  }
}
