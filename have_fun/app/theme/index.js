// @ts-check

const KEY = 'havefun_theme';
const OLD_KEY = 'jwfun_theme'; // nome anterior do app: aproveita o tema já escolhido

/**
 * Tema claro (padrão) / escuro. Qualquer elemento com [data-theme-toggle] alterna o tema.
 * (O tema salvo já é aplicado antes da página aparecer por um script curto no <head> de cada
 * página, que usa a mesma chave — senão a tela "piscaria" clara ao abrir no tema escuro.)
 */
export class Theme {
  /**
   * @param {Document} document
   * @param {Storage | null} storage localStorage (pode não existir em navegação privada)
   */
  constructor(document, storage) {
    this.document = document;
    this.storage = storage;
    this.html = document.documentElement;
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    this.animTimer = undefined;
  }

  start() {
    this.html.setAttribute('data-theme', this.saved() === 'dark' ? 'dark' : 'light');
    this.document.addEventListener('click', (e) => {
      if (!(e.target instanceof Element) || !e.target.closest('[data-theme-toggle]')) return;
      e.preventDefault();
      this.toggle();
    });
  }

  saved() {
    try { return this.storage?.getItem(KEY) ?? this.storage?.getItem(OLD_KEY) ?? null; } catch { return null; }
  }

  toggle() {
    const next = this.html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    this.html.classList.add('theme-anim');
    this.html.setAttribute('data-theme', next);
    try { this.storage?.setItem(KEY, next); } catch { /* sem storage */ }
    clearTimeout(this.animTimer);
    this.animTimer = setTimeout(() => this.html.classList.remove('theme-anim'), 500);
  }
}
