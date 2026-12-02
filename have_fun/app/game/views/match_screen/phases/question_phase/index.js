// @ts-check
import { LETTERS } from '../../../fragments/index.js';

/** @typedef {import('../../../../../../entities/match_state/index.js').QuestionView} QuestionView */
/** @typedef {import('../../../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../../fragments/index.js').Fragments} Fragments */

/** Pergunta de múltipla escolha ou de completar a frase. */
export class QuestionPhase {
  /**
   * @param {Translations} tr
   * @param {Fragments} fragments
   */
  constructor(tr, fragments) {
    this.tr = tr;
    this.fragments = fragments;
  }

  /** @param {QuestionView} v */
  render(v) {
    const { t } = this.tr;
    const f = this.fragments;
    const answered = new Set(v.answered), done = v.myAnswer != null;
    let body;
    if (v.type === 'multiple') {
      body = `<h2 class="qtext">${f.esc(v.text)}</h2>
          <div class="options">${(v.options || []).map((o, i) => `<button class="opt o${i} ${v.myAnswer === i ? 'sel' : ''}" style="--i:${i}" data-act="answer" data-arg="${i}" ${done ? 'disabled' : ''}><b>${LETTERS[i]}</b><span>${f.esc(o)}</span></button>`).join('')}</div>`;
    } else {
      const parts = v.text.split(/_{3,}/);
      const mine = Array.isArray(v.myAnswer) ? v.myAnswer : [];
      body = `<p class="muted center">${t('Complete a frase:')}</p>
          <div class="complete">${parts.map((pt, i) => f.esc(pt) + (i < parts.length - 1
            ? `<input class="blank-input" data-i="${i}" ${done ? `disabled value="${f.esc(mine[i] || '')}"` : ''} autocomplete="off" autocapitalize="off" spellcheck="false" data-enter="answerComplete" placeholder="?">`
            : '')).join('')}</div>
          ${done ? '' : `<button class="btn big green" data-act="answerComplete" data-key="send">${t('Responder')}</button>`}`;
    }
    return `<div class="card">
        ${f.typeBadges(v.type)}
        ${body}
        ${done ? `<p class="waiting" data-key="wait">✅ ${t('Resposta enviada! Aguardando os outros…')}</p>` : ''}
        ${f.avatarsRow((id) => answered.has(id))}
      </div>`;
  }
}
