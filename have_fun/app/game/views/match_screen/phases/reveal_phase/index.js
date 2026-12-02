// @ts-check
import { LETTERS } from '../../../fragments/index.js';

/** @typedef {import('../../../../../../entities/match_state/index.js').MatchState} MatchState */
/** @typedef {import('../../../../../../entities/match_state/index.js').RevealView} RevealView */
/** @typedef {import('../../../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../../fragments/index.js').Fragments} Fragments */

/** Resultado da pergunta: a resposta certa e o que cada um respondeu. */
export class RevealPhase {
  /**
   * @param {Translations} tr
   * @param {Fragments} fragments
   */
  constructor(tr, fragments) {
    this.tr = tr;
    this.fragments = fragments;
  }

  /**
   * @param {RevealView} v
   * @param {MatchState} s
   */
  render(v, s) {
    const { t } = this.tr;
    const f = this.fragments;
    const q = v.q, my = v.results[s.me];
    let correct;
    if (q.type === 'multiple') correct = `${LETTERS[q.correct ?? 0]}) ${f.esc(q.options?.[q.correct ?? 0])}`;
    else {
      let i = 0;
      correct = f.esc(q.text).replace(/_{3,}/g, () => `<mark>${f.esc(q.blanks?.[i++]?.[0])}</mark>`);
    }
    const banner = my?.ok
      ? `<div class="result-banner ok">✅ ${t('Acertou!')} ${f.delta(my.delta)}${my.fast ? `<small>⚡ ${t('Foi o mais rápido! Bônus incluído.')}</small>` : ''}</div>`
      : `<div class="result-banner bad">❌ ${my?.answer == null ? t('Não respondeu') : t('Errou')}… ${t('sem pontos')}</div>`;
    const entries = s.players.map((p) => ({ pid: p.id, r: v.results[p.id] }))
      .sort((a, b) => (b.r?.delta || 0) - (a.r?.delta || 0))
      .map(({ pid, r }) => ({ pid, delta: r?.delta, pos: r?.ok ? '✅' : '❌', sub: f.formatAnswer(q, r?.answer ?? null) + (r?.fast ? ' ⚡' : '') }));
    return `<div class="card">
        ${f.typeBadges(q.type)}
        ${banner}
        <div class="correct-box"><div class="lbl">${q.type === 'multiple' ? f.esc(q.text) : t('Resposta certa')}</div><div class="ans ${q.type === 'complete' ? 'complete' : ''}" style="line-height:1.6">${correct}</div></div>
        ${f.rankList(entries)}
      </div>`;
  }
}
