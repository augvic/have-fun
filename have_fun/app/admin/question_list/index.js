// @ts-check
import { CATEGORIES } from '../../../rules/index.js';

/** @typedef {import('../../../rules/index.js').Category} Category */
/** @typedef {import('../../../entities/question/index.js').Question} Question */
/** @typedef {import('../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../morph/index.js').Morph} Morph */
/** @typedef {import('../admin_api/index.js').AdminApi} AdminApi */
/** @typedef {import('../notifier/index.js').Notifier} Notifier */

const LETTERS = 'ABCDEF';

/** Contadores por categoria, lista filtrável das perguntas (editar/excluir) e importação. */
export class QuestionList {
  /**
   * @param {Document} document
   * @param {Translations} tr
   * @param {Morph} morph
   * @param {AdminApi} api
   * @param {Notifier} notifier
   * @param {Record<Category, string>} typeLabels
   * @param {(q: Question) => void} onEdit
   * @param {(message: string) => boolean} confirm pergunta de sim/não (window.confirm)
   */
  constructor(document, tr, morph, api, notifier, typeLabels, onEdit, confirm) {
    this.document = document;
    this.tr = tr;
    this.morph = morph;
    this.api = api;
    this.notifier = notifier;
    this.typeLabels = typeLabels;
    this.onEdit = onEdit;
    this.confirm = confirm;
    /** @type {Question[]} */
    this.questions = [];
  }

  /** @param {string} id */
  el(id) {
    const el = this.document.getElementById(id);
    if (!el) throw new Error(`#${id} não encontrado`);
    return el;
  }

  start() {
    this.el('list').addEventListener('click', (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target || target.closest('[data-leaving]')) return;
      const ed = target.closest('[data-edit]'), dl = target.closest('[data-del]');
      if (ed instanceof HTMLElement) { const q = this.find(ed.dataset.edit); if (q) this.onEdit(q); }
      if (dl instanceof HTMLElement) this.remove(dl.dataset.del || '');
    });
    for (const id of ['fSearch', 'fType']) this.el(id).addEventListener('input', () => this.renderList());
    this.el('importFile').addEventListener('change', (e) => this.importFile(e));
  }

  async reload() {
    this.questions = await this.api.list();
    this.renderStats();
    this.renderList();
  }

  /** @param {string | undefined} id */
  find(id) {
    return this.questions.find((x) => x.id === id) || null;
  }

  /** @param {string} s */
  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => /** @type {Record<string, string>} */ ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  renderStats() {
    const count = (/** @type {Category} */ k) => this.questions.filter((q) => q.type === k).length;
    this.morph.render(this.el('stats'), CATEGORIES.map((k) => `<div class="stat" data-key="${k}"><b><span class="bump" data-noout data-key="n${count(k)}">${count(k)}</span></b>${this.typeLabels[k]}</div>`).join(''));
  }

  /** O gabarito de uma pergunta, numa linha. @param {Question} q */
  details(q) {
    const { t, n } = this.tr;
    if (q.type === 'multiple') return q.options.map((o, i) => i === q.correct ? `<span class="ok">✔ ${LETTERS[i]}) ${this.esc(o)}</span>` : `${LETTERS[i]}) ${this.esc(o)}`).join(' · ');
    if (q.type === 'complete') return q.blanks.map((b, i) => `${t('Lacuna {n}:', { n: i + 1 })} <span class="ok">${b.map((x) => this.esc(x)).join(' / ')}</span>`).join(' · ');
    return q.hints.length ? `💡 ${n(q.hints.length, '{n} dica', '{n} dicas')}: ${q.hints.map((x) => this.esc(x)).join(' · ')}` : t('Sem dicas');
  }

  renderList() {
    const { t } = this.tr;
    const search = /** @type {HTMLInputElement} */ (this.el('fSearch')).value.trim().toLowerCase();
    const type = /** @type {HTMLSelectElement} */ (this.el('fType')).value;
    const items = this.questions
      .filter((q) => (!type || q.type === type) && (!search || JSON.stringify(q).toLowerCase().includes(search)))
      .sort((a, b) => b.createdAt - a.createdAt);
    this.morph.render(this.el('list'), items.length ? items.map((q, i) => `<div class="q-item" data-key="${this.esc(q.id)}" style="--i:${i}">
      <div class="body">
        <div class="badges" style="justify-content:flex-start"><span class="badge">${this.typeLabels[q.type]}</span></div>
        <div class="text">${this.esc(q.text)}</div>
        <div class="det">${this.details(q)}</div>
      </div>
      <div class="acts"><button class="btn sm" data-edit="${this.esc(q.id)}">${t('Editar')}</button><button class="btn sm red" data-del="${this.esc(q.id)}">${t('Excluir')}</button></div>
    </div>`).join('') : `<div class="empty-state" data-key="empty">${t('Nenhuma pergunta encontrada.')}</div>`);
  }

  /** @param {string} id */
  async remove(id) {
    const { t } = this.tr;
    const q = this.find(id);
    if (!q || !this.confirm(`${t('Excluir esta pergunta?')}\n\n"${q.text}"`)) return;
    try {
      await this.api.remove(id);
      await this.reload();
      this.notifier.flash(t('Pergunta excluída'));
    } catch (err) { this.notifier.flash(/** @type {Error} */ (err).message, true); }
  }

  /** @param {Event} e */
  async importFile(e) {
    const { t } = this.tr;
    const input = e.target;
    if (!(input instanceof HTMLInputElement)) return;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      /** @type {unknown} */
      const data = JSON.parse(await file.text());
      const list = Array.isArray(data) ? data : data && typeof data === 'object' ? /** @type {Record<string, unknown>} */ (data).questions : undefined;
      const count = Array.isArray(list) ? list.length : 0;
      const replace = this.confirm(`${t('Importar {n} pergunta(s).', { n: count })}\n\n${t('OK = SUBSTITUIR todas as perguntas atuais')}\n${t('Cancelar = ADICIONAR às atuais')}`);
      const res = await this.api.importMany(list, replace);
      await this.reload();
      this.notifier.flash(t('{n} pergunta(s) importada(s)!', { n: res.imported }));
    } catch (err) { this.notifier.flash(t('Falha ao importar:') + ' ' + /** @type {Error} */ (err).message, true); }
  }
}
