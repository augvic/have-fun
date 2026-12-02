// @ts-check
import { CATEGORIES } from '../../../rules/index.js';

/** @typedef {import('../../../rules/index.js').Category} Category */
/** @typedef {import('../../../entities/question/index.js').Question} Question */
/** @typedef {import('../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../morph/index.js').Morph} Morph */
/** @typedef {import('../admin_api/index.js').AdminApi} AdminApi */
/** @typedef {import('../notifier/index.js').Notifier} Notifier */
/**
 * O formulário enquanto é preenchido (lacunas como texto "resposta; outra").
 * @typedef {{ id: string | null, type: Category, text: string, options: string[], correct: number, blanks: string[], hints: string[] }} Form
 */

const LETTERS = 'ABCDEF';
const COLORS = ['#ef4060', '#2f8cf0', '#f5a623', '#2fb85a', '#8b5cf6', '#14b8a6'];
const BLANK = /_{3,}/g;
/** @param {Category} t */
const isPerform = (t) => t === 'mimic' || t === 'draw';

/** O modal de criar/editar pergunta. */
export class QuestionForm {
  /**
   * @param {Document} document
   * @param {Translations} tr
   * @param {Morph} morph
   * @param {AdminApi} api
   * @param {Notifier} notifier
   * @param {Record<Category, string>} typeLabels
   * @param {() => Promise<void>} onSaved recarrega a lista depois de salvar
   */
  constructor(document, tr, morph, api, notifier, typeLabels, onSaved) {
    this.document = document;
    this.tr = tr;
    this.morph = morph;
    this.api = api;
    this.notifier = notifier;
    this.typeLabels = typeLabels;
    this.onSaved = onSaved;
    const root = document.getElementById('modalRoot');
    if (!root) throw new Error('#modalRoot não encontrado');
    this.root = root;
    this.formSeq = 0;   // muda a cada formulário novo (novo/editar)
    this.optSeq = 0;    // muda quando alternativas são removidas
    this.hintSeq = 0;   // muda quando dicas são removidas
    this.open = false;
    /** @type {Form} */
    this.form = this.blank('multiple');
  }

  start() {
    // Atualiza o estado sem redesenhar (não perde o foco ao digitar).
    this.root.addEventListener('input', (e) => {
      const el = e.target;
      if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return;
      const field = el.dataset.f, i = Number(el.dataset.i), form = this.form;
      if (field === 'text') { form.text = el.value; if (form.type === 'complete') this.render(); }
      else if (field === 'option') form.options[i] = el.value;
      else if (field === 'blank') { form.blanks[i] = el.value; const p = this.document.getElementById('prev'); if (p) p.innerHTML = this.previewHtml(); }
      else if (field === 'hintItem') form.hints[i] = el.value;
    });
    this.root.addEventListener('change', (e) => {
      if (e.target instanceof HTMLInputElement && e.target.dataset.f === 'correct') this.form.correct = Number(e.target.value);
    });
    this.root.addEventListener('click', (e) => this.click(e));
  }

  /**
   * @param {Category} type
   * @returns {Form}
   */
  blank(type) {
    this.formSeq++;
    return { id: null, type, text: '', options: ['', '', '', ''], correct: 0, blanks: [], hints: [''] };
  }

  /** Abre o formulário vazio (mantém a última categoria escolhida). */
  openNew() {
    this.form = this.blank(this.form.type);
    this.show();
  }

  /** @param {Question} q */
  openEdit(q) {
    this.formSeq++;
    this.form = {
      id: q.id, type: q.type, text: q.text,
      options: q.type === 'multiple' ? [...q.options] : ['', '', '', ''], correct: q.type === 'multiple' ? q.correct : 0,
      blanks: q.type === 'complete' ? q.blanks.map((b) => b.join('; ')) : [],
      hints: (q.type === 'mimic' || q.type === 'draw') && q.hints.length ? [...q.hints] : [''],
    };
    this.show();
  }

  show() {
    this.open = true;
    this.render();
  }

  close() {
    if (!this.open) return;
    this.open = false;
    this.render();
  }

  /** @param {string} s */
  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => /** @type {Record<string, string>} */ ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  /** Uma resposta por lacuna ___ do texto. */
  syncBlanks() {
    const n = (this.form.text.match(BLANK) || []).length;
    while (this.form.blanks.length < n) this.form.blanks.push('');
    this.form.blanks.length = n;
  }

  previewHtml() {
    let k = 0;
    return this.esc(this.form.text).replace(BLANK, () => `<span class="blk">${this.esc((this.form.blanks[k++] || '').split(';')[0].trim()) || '?'}</span>`) || '<span class="muted">…</span>';
  }

  /** Campos que mudam conforme a categoria (trocados com fade cruzado). @param {Form} f */
  typeFields(f) {
    const { t } = this.tr;
    const textLabel = t(f.type === 'draw' ? 'O que deve ser desenhado' : f.type === 'mimic' ? 'O que deve ser imitado' : f.type === 'complete' ? 'Texto (use ___ para as lacunas)' : 'Pergunta');
    const textField = isPerform(f.type)
      ? `<input id="qtext" type="text" value="${this.esc(f.text)}" data-f="text" placeholder="${t(f.type === 'draw' ? 'ex.: Guarda-chuva' : 'ex.: Fazer pizza')}" maxlength="80" autocomplete="off">`
      : `<textarea id="qtext" data-f="text" maxlength="1000" placeholder="${t(f.type === 'complete' ? 'ex.: O Sol nasce no ___.' : 'Digite a pergunta')}">${this.esc(f.text)}</textarea>`;
    let specific = '';
    if (f.type === 'multiple') {
      specific = `<label>${t('Alternativas')} <span class="muted small">${t('(marque a correta)')}</span></label>
        <div class="opts">${f.options.map((o, i) => `<div class="opt-row" data-key="o${this.optSeq}-${i}">
          <input type="radio" name="correct" value="${i}" ${f.correct === i ? 'checked' : ''} data-f="correct" title="${t('Correta')}">
          <span class="letter" style="background:${COLORS[i]}">${LETTERS[i]}</span>
          <input type="text" value="${this.esc(o)}" data-f="option" data-i="${i}" placeholder="${t('Alternativa {l}', { l: LETTERS[i] })}" maxlength="300" autocomplete="off">
          ${f.options.length > 2 ? `<button class="btn sm gray" data-a="delOpt" data-i="${i}" title="${t('Remover')}">✕</button>` : ''}
        </div>`).join('')}</div>
        ${f.options.length < 6 ? `<button class="btn sm purple" data-a="addOpt" data-key="addOpt">${t('+ Alternativa')}</button>` : ''}`;
    } else if (f.type === 'complete') {
      this.syncBlanks();
      specific = `<button class="btn sm purple" data-a="insertBlank" style="margin-top:8px">${t('+ Inserir lacuna ___')}</button>
        <div class="blanks">${f.blanks.length ? f.blanks.map((b, i) => `<div class="field" data-key="b${i}"><label>${t('Resposta da lacuna {n}', { n: i + 1 })}</label>
          <input type="text" value="${this.esc(b)}" data-f="blank" data-i="${i}" placeholder="${t('ex.: leste; oriente')}" maxlength="400" autocomplete="off"></div>`).join('')
          + `<p class="hint" data-key="bh">${t('Separe respostas alternativas aceitas com <b>;</b> (ponto e vírgula). Acentos, maiúsculas e pequenos erros de digitação são tolerados.')}</p>`
          : `<p class="hint" data-key="nb">${t('⚠️ Coloque <b>___</b> (3 underlines) no texto onde o jogador deve completar.')}</p>`}</div>
        <div class="preview"><span class="muted small">${t('Prévia:')}</span><br><span id="prev">${this.previewHtml()}</span></div>`;
    } else {
      const draw = f.type === 'draw';
      specific = `<label>${t('Dicas')} <span class="muted small">${t(draw ? '(opcional; reveladas nesta ordem por quem desenha)' : '(opcional; reveladas nesta ordem por quem imita)')}</span></label>
        <div class="hint-rows">${f.hints.map((h, i) => `<div class="opt-row" data-key="h${this.hintSeq}-${i}">
          <span class="letter hint-num">${i + 1}</span>
          <input type="text" value="${this.esc(h)}" data-f="hintItem" data-i="${i}" placeholder="${t(['ex.: Animal', 'ex.: Vive na fazenda', 'ex.: Faz muuu'][i] || 'Outra dica')}" maxlength="120" autocomplete="off">
          <button class="btn sm gray" data-a="delHint" data-i="${i}" title="${t('Remover dica')}">✕</button>
        </div>`).join('')}</div>
        ${f.hints.length < 10 ? `<button class="btn sm yellow" data-a="addHint" data-key="addHint">💡 ${t('+ Dica')}</button>` : ''}
        <p class="hint">${t(draw ? 'No jogo, se ninguém estiver acertando, quem desenha pode revelar a próxima dica. Cada dica revelada deixa o acerto valendo a metade (100 → 50 → 25…).' : 'No jogo, se ninguém estiver acertando, quem imita pode revelar a próxima dica. Cada dica revelada deixa o acerto valendo a metade (100 → 50 → 25…).')}</p>
        <p class="hint">${t('Quem adivinha precisa escrever a resposta <b>exatamente</b> como está acima (maiúsculas, acentos e pontuação são ignorados). Palpites parecidos mostram “🔥 Você está perto!”.')}</p>`;
    }
    return `<div class="type-fields" data-key="t${this.formSeq}-${f.type}">
      <label for="qtext">${textLabel}</label>${textField}${specific}
    </div>`;
  }

  render() {
    if (!this.open) { this.morph.render(this.root, ''); return; }
    const { t } = this.tr;
    const f = this.form;
    this.morph.render(this.root, `<div class="modal-backdrop" data-key="qmodal${this.formSeq}">
      <div class="modal card qmodal" role="dialog" aria-modal="true" aria-labelledby="qTitle">
        <button class="modal-x" data-a="close" aria-label="${t('Fechar')}">✕</button>
        <h2 id="qTitle">${f.id ? `✏️ ${t('Editar pergunta')}` : `➕ ${t('Nova pergunta')}`}</h2>
        <label>${t('Categoria')}</label>
        <div class="tabs">${CATEGORIES.map((k) => `<button class="${f.type === k ? 'sel' : ''}" data-a="type" data-t="${k}">${this.typeLabels[k]}</button>`).join('')}</div>
        <div data-swap>${this.typeFields(f)}</div>
        <div class="modal-actions">
          <button class="btn gray" data-a="close">${t('Cancelar')}</button>
          <button class="btn green" data-a="save">${f.id ? t('Salvar alterações') : t('Adicionar pergunta')}</button>
        </div>
      </div>
    </div>`);
  }

  /** @param {MouseEvent} e */
  click(e) {
    const el = e.target instanceof Element ? e.target.closest('[data-a]') : null;
    if (!(el instanceof HTMLElement) || el.closest('[data-leaving]')) return;
    e.preventDefault();
    const a = el.dataset.a, form = this.form;
    if (a === 'close') { this.close(); return; }
    if (a === 'save') { this.save(); return; }
    if (a === 'type') {
      const k = /** @type {Category} */ (el.dataset.t);
      if (k === form.type || !CATEGORIES.includes(k)) return;
      // Mantém o texto entre categorias parecidas (pergunta ↔ completar, imitação ↔ desenho).
      if (isPerform(form.type) !== isPerform(k)) form.text = '';
      form.type = k;
    }
    if (a === 'addOpt' && form.options.length < 6) form.options.push('');
    if (a === 'addHint' && form.hints.length < 10) {
      form.hints.push('');
      this.render();
      const ins = this.root.querySelectorAll('[data-f=hintItem]');
      const last = ins[ins.length - 1];
      if (last instanceof HTMLInputElement) last.focus();
      return;
    }
    if (a === 'delHint') {
      form.hints.splice(Number(el.dataset.i), 1);
      this.hintSeq++;
    }
    if (a === 'delOpt') {
      const i = Number(el.dataset.i);
      form.options.splice(i, 1);
      if (form.correct === i) form.correct = 0;
      else if (form.correct > i) form.correct--;
      this.optSeq++;
    }
    if (a === 'insertBlank') {
      const box = this.document.getElementById('qtext');
      if (!(box instanceof HTMLTextAreaElement || box instanceof HTMLInputElement)) return;
      const s = box.selectionStart ?? form.text.length, en = box.selectionEnd ?? s;
      form.text = form.text.slice(0, s) + '___' + form.text.slice(en);
      box.value = form.text;
      this.render();
      box.focus();
      box.setSelectionRange(s + 3, s + 3);
      return;
    }
    this.render();
  }

  async save() {
    const { t } = this.tr;
    const f = this.form;
    /** @type {Record<string, unknown>} */
    const body = { type: f.type, text: f.text };
    if (f.type === 'multiple') { body.options = f.options; body.correct = f.correct; }
    if (f.type === 'complete') { this.syncBlanks(); body.blanks = f.blanks.map((b) => b.split(';')); }
    if (isPerform(f.type)) body.hints = f.hints.map((h) => h.trim()).filter(Boolean);
    try {
      if (f.id) await this.api.update(f.id, body);
      else await this.api.add(body);
      this.close();
      await this.onSaved();
      this.notifier.flash(f.id ? t('Pergunta atualizada!') : t('Pergunta adicionada!'));
    } catch (err) { this.notifier.flash(/** @type {Error} */ (err).message, true); }
  }
}
