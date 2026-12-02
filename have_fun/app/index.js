// @ts-check
// Raiz de composição das páginas do navegador: monta o que é comum (idioma, tema, trava de
// rolagem, morph) e a página pedida pelo <body data-page="game|admin">.
import { Translations } from '../translations/index.js';
import { AdminPage } from './admin/index.js';
import { GamePage } from './game/index.js';
import { Morph } from './morph/index.js';
import { ScrollLock } from './scroll_lock/index.js';
import { Theme } from './theme/index.js';

/** @typedef {import('./game/index.js').GameWindow} GameWindow */

export class App {
  /** @param {Window} window */
  constructor(window) {
    const document = window.document;
    /** @type {Storage | null} */
    let storage = null;
    try { storage = window.localStorage; } catch { /* sem storage (navegação privada bloqueada) */ }
    // Idioma escolhido ao iniciar o servidor (marcado no <html> por /lang.js).
    const language = document.documentElement.dataset.language;
    const translations = new Translations(Translations.isLanguage(language) ? language : 'pt');

    this.theme = new Theme(document, storage);
    this.scrollLock = new ScrollLock(window);
    this.morph = new Morph(document, this.scrollLock);
    this.page = document.body.dataset.page === 'admin'
      ? new AdminPage(window, translations, this.morph)
      : new GamePage(/** @type {GameWindow} */ (window), translations, this.morph, this.scrollLock, storage);
  }

  start() {
    this.theme.start();
    this.scrollLock.start();
    this.morph.start();
    this.page.start();
  }
}
