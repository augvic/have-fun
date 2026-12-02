// @ts-check

/** @typedef {import('../../morph/index.js').Morph} Morph */

/** Avisos rápidos (toast) que somem sozinhos. */
export class Notifier {
  /**
   * @param {Document} document
   * @param {Morph} morph
   */
  constructor(document, morph) {
    this.document = document;
    this.morph = morph;
  }

  /**
   * @param {string} message
   * @param {boolean} [bad] erro (vermelho)
   */
  flash(message, bad = false) {
    const el = this.document.createElement('div');
    el.className = 'toast';
    if (bad) el.style.background = 'var(--red)';
    el.textContent = message;
    this.document.body.appendChild(el);
    setTimeout(() => this.morph.leave(el), 2800);
  }
}
