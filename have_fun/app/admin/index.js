// @ts-check
import { AdminApi } from './admin_api/index.js';
import { LoginScreen } from './login_screen/index.js';
import { Notifier } from './notifier/index.js';
import { QuestionForm } from './question_form/index.js';
import { QuestionList } from './question_list/index.js';

/** @typedef {import('../../rules/index.js').Category} Category */
/** @typedef {import('../../translations/index.js').Translations} Translations */
/** @typedef {import('../morph/index.js').Morph} Morph */

/** A área do administrador (/admin): login com senha e cadastro de perguntas. */
export class AdminPage {
  /**
   * @param {Window} window
   * @param {Translations} tr
   * @param {Morph} morph
   */
  constructor(window, tr, morph) {
    const document = window.document;
    const { t } = tr;
    this.document = document;
    this.tr = tr;
    /** @type {Record<Category, string>} */
    const typeLabels = { multiple: `🔤 ${t('Múltipla escolha')}`, complete: `✍️ ${t('Complete a frase')}`, mimic: `🎭 ${t('Imitação')}`, draw: `🎨 ${t('Desenho')}` };
    this.api = new AdminApi(window.fetch.bind(window), window.location.origin, tr);
    this.notifier = new Notifier(document, morph);
    this.form = new QuestionForm(document, tr, morph, this.api, this.notifier, typeLabels, () => this.list.reload());
    this.list = new QuestionList(document, tr, morph, this.api, this.notifier, typeLabels, (q) => this.form.openEdit(q), (msg) => window.confirm(msg));
    this.login = new LoginScreen(document, this.api, () => this.openMain());
    // Sessão expirada no meio do uso: fecha o formulário e volta para o login.
    this.api.onExpired = () => { this.form.close(); this.login.show('login'); };
  }

  start() {
    this.translateStatic();
    this.form.start();
    this.list.start();
    this.login.start();
    this.document.getElementById('newBtn')?.addEventListener('click', () => this.form.openNew());
    this.api.isLoggedIn()
      .then((admin) => (admin ? this.openMain() : this.login.show('login')))
      .catch((err) => this.notifier.flash(err.message, true));
  }

  async openMain() {
    await this.list.reload();
    this.login.show('main');
  }

  /** Textos fixos do HTML: [data-i18n] traduz o conteúdo; [data-i18n-attrs="title placeholder"] traduz esses atributos. */
  translateStatic() {
    const { t } = this.tr;
    this.document.title = t('Perguntas · Have Fun');
    this.document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t((el.textContent || '').trim()); });
    this.document.querySelectorAll('[data-i18n-attrs]').forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      for (const a of (el.dataset.i18nAttrs || '').split(' ')) {
        const value = el.getAttribute(a);
        if (value != null) el.setAttribute(a, t(value));
      }
    });
  }
}
