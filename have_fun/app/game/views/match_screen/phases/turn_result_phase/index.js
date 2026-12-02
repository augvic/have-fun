// @ts-check

/** @typedef {import('../../../../../../entities/match_state/index.js').MatchState} MatchState */
/** @typedef {import('../../../../../../entities/match_state/index.js').TurnResultView} TurnResultView */
/** @typedef {import('../../../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../../fragments/index.js').Fragments} Fragments */

/** Fim da vez: a palavra, o desenho, as dicas usadas e quem acertou. */
export class TurnResultPhase {
  /**
   * @param {Translations} tr
   * @param {Fragments} fragments
   */
  constructor(tr, fragments) {
    this.tr = tr;
    this.fragments = fragments;
  }

  /**
   * @param {TurnResultView} v
   * @param {MatchState} s
   */
  render(v, s) {
    const { t, n } = this.tr;
    const f = this.fragments;
    const perfResult = v.results[v.performer];
    const perf = perfResult && 'performer' in perfResult ? perfResult : { delta: 0, count: 0 };
    const entries = s.players.filter((p) => p.id !== v.performer).map((p) => {
      const r = v.results[p.id];
      const g = r && !('performer' in r) ? r : { ok: false, first: false, delta: 0, guesses: [] };
      return { pid: p.id, delta: g.delta || 0, pos: g.ok ? (g.first ? '⚡' : '✅') : '❌', sub: g.guesses.map((x) => f.esc(x)).join(' · ') || t('sem palpites') };
    }).sort((a, b) => b.delta - a.delta);
    return `<div class="card">
        <div class="correct-box"><div class="lbl">${f.playerName(v.performer)} ${v.type === 'draw' ? t('desenhou') : t('imitou')}</div><div class="ans answer-reveal">${f.esc(v.item)}</div></div>
        ${v.type === 'draw' ? `<canvas class="board small" id="board" data-live data-key="rboard${v.turnId}" data-turn="${v.turnId}"></canvas>` : ''}
        ${v.hints.length ? `<p class="center muted small">💡 ${n(v.hints.length, '{n} dica usada:', '{n} dicas usadas:')} ${v.hints.map((h) => f.esc(h)).join(' · ')}</p>` : ''}
        ${v.aborted ? `<p class="center muted">${t('Quem estava na vez desconectou. Sem pontos nesta vez.')}</p>`
          : `<p class="center">${f.playerName(v.performer)} ${t('ganhou')} ${f.delta(perf.delta || 0)} (${n(perf.count || 0, '{n} acerto', '{n} acertos')})</p>`}
        ${f.rankList(entries)}
      </div>`;
  }
}
