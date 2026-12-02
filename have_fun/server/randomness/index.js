// @ts-check

/** Sorteios do jogo (ordem de jogadores, perguntas, cores, códigos de partida). */
export class Randomness {
  /** @param {() => number} random número em [0, 1), como Math.random */
  constructor(random) {
    this.random = random;
  }

  /**
   * Cópia embaralhada da lista.
   * @template T
   * @param {readonly T[]} list
   * @returns {T[]}
   */
  shuffle(list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  /**
   * Um item qualquer da lista (que não pode ser vazia).
   * @template T
   * @param {readonly T[]} list
   * @returns {T}
   */
  pick(list) {
    return list[Math.floor(this.random() * list.length)];
  }

  /** Número em [0, 1). */
  fraction() {
    return this.random();
  }

  /** Código curto de partida (6 letras/números). */
  matchCode() {
    return this.random().toString(36).slice(2, 8).padEnd(6, '0');
  }
}
