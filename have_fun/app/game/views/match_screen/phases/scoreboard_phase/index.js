// @ts-check

/** @typedef {import('../../../../../../entities/match_state/index.js').MatchState} MatchState */
/** @typedef {import('../../../../../../entities/match_state/index.js').ScoreboardView} ScoreboardView */
/** @typedef {import('../../../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../../../game_state/index.js').GameState} GameState */
/** @typedef {import('../../../fragments/index.js').Fragments} Fragments */

/** Placar entre as rodadas: começa na ordem antiga e desliza para a nova ("subir no placar"). */
export class ScoreboardPhase {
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
   * @param {ScoreboardView} v
   * @param {MatchState} s
   */
  render(v, s) {
    const { t, n } = this.tr;
    const local = this.state.local;
    const before = (/** @type {{ id: string, score: number }} */ p) => p.score - (v.deltas[p.id] ?? 0);
    const ps = [...s.players].sort((a, b) => b.score - a.score);
    const old = [...s.players].sort((a, b) => before(b) - before(a));
    local.scoreboardSince ||= Date.now();
    const settled = Date.now() - local.scoreboardSince > 900;
    const list = settled ? ps : old;
    const entries = list.map((p) => ({ pid: p.id, pos: ps.indexOf(p) + 1, sub: t('{n} pontos', { n: settled ? p.score : before(p) }), delta: v.deltas[p.id] ?? 0 }));
    return `<div class="card">
        <h2 class="center">🏆 ${t('Placar')}</h2>
        <p class="center muted">${s.round >= s.rounds ? t('Última rodada concluída!') : n(s.rounds - s.round, 'Falta {n} rodada', 'Faltam {n} rodadas')}</p>
        ${this.fragments.rankList(entries, true)}
      </div>`;
  }
}
