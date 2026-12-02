// @ts-check

/**
 * Trava a rolagem da página de trás enquanto há um modal aberto (ou a tela cheia de desenho).
 *
 * - O fundo fica "congelado" com position: fixed no <body> — é a única trava que o iOS respeita
 *   (overflow:hidden não impede o dedo de rolar o fundo). Ao fechar, volta ao mesmo ponto.
 * - Com o fundo congelado a janela deveria ficar sempre em scrollY = 0. Mas quando o teclado do
 *   iPhone abre e fecha, o iOS às vezes deixa a janela deslocada, e tudo que é fixo (modal, fundo
 *   escuro) aparece fora do lugar. Por isso, ao fechar o teclado, a janela volta para o topo.
 */
export class ScrollLock {
  /** @param {Window} window */
  constructor(window) {
    this.window = window;
    this.document = window.document;
    this.locked = false;
    this.savedY = 0;
  }

  start() {
    const later = () => { setTimeout(() => this.fixShift(), 60); setTimeout(() => this.fixShift(), 350); };
    this.document.addEventListener('focusout', later);
    this.window.visualViewport?.addEventListener('resize', later);
  }

  needsLock() {
    if (this.document.querySelector('.modal-backdrop:not([data-leaving])')) return true;
    const stage = this.document.querySelector('.draw-stage');
    return !!stage && getComputedStyle(stage).position === 'fixed'; // só no celular
  }

  lock() {
    this.savedY = this.window.scrollY;
    Object.assign(this.document.body.style, { position: 'fixed', top: `-${this.savedY}px`, left: '0', right: '0', width: '100%' });
    this.locked = true;
  }

  unlock() {
    const style = this.document.body.style;
    style.position = style.top = style.left = style.right = style.width = '';
    this.locked = false;
    this.window.scrollTo(0, this.savedY);
  }

  /** Chamado depois de cada atualização da tela. */
  sync() {
    const need = this.needsLock();
    if (need && !this.locked) this.lock();
    else if (!need && this.locked) this.unlock();
  }

  /** Tela nova começa no topo (mesmo se um modal estiver aberto no momento). */
  toTop() {
    if (this.locked) this.savedY = 0;
    else this.window.scrollTo(0, 0);
  }

  /** Desfaz o deslocamento que o teclado do iOS pode deixar na janela. */
  fixShift() {
    if (this.locked && this.window.scrollY !== 0) this.window.scrollTo(0, 0);
  }
}
