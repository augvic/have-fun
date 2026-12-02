// @ts-check

const COLORS = ['#ef4060', '#ffc43d', '#2fb85a', '#2f8cf0', '#8b5cf6', '#ff7a1a', '#f783ac', '#22d3ee'];

/**
 * Uma rajada de confete disparada dos dois cantos de baixo, junto com o 1º lugar no pódio.
 * Valores fixos por peça (a tela é redesenhada a cada 250 ms; aleatório faria o confete "pular").
 */
export class Confetti {
  /**
   * Número "aleatório" fixo para a peça i, propriedade k.
   * @param {number} i
   * @param {number} k
   */
  rnd(i, k) {
    const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return v - Math.floor(v);
  }

  /** @param {string} key muda a cada partida (a rajada dispara de novo) */
  layer(key) {
    const rnd = (/** @type {number} */ i, /** @type {number} */ k) => this.rnd(i, k);
    /** @type {string[]} */
    const pieces = [];
    for (const side of ['l', 'r']) {
      for (let i = 0; i < 32; i++) {
        const n = i + (side === 'r' ? 100 : 0);
        const x = (8 + rnd(n, 1) * 52) * (side === 'l' ? 1 : -1);   // vw, para dentro da tela
        const h = 45 + rnd(n, 2) * 45;                               // vh de altura do disparo
        const r = (360 + rnd(n, 3) * 720) * (rnd(n, 4) < 0.5 ? -1 : 1);
        const dur = 2.3 + rnd(n, 5) * 1.1;
        const d = 1.3 + rnd(n, 6) * 0.15;
        const c = COLORS[Math.floor(rnd(n, 7) * COLORS.length)];
        pieces.push(`<i class="${side}${rnd(n, 8) < 0.3 ? ' round' : ''}" style="--x:${x.toFixed(1)}vw;--h:${h.toFixed(1)}vh;--r:${r.toFixed(0)}deg;--t:${dur.toFixed(2)}s;--d:${d.toFixed(2)}s;--c:${c}"></i>`);
      }
    }
    return `<div class="confetti-layer" data-key="confetti${key}" aria-hidden="true">${pieces.join('')}</div>`;
  }
}
