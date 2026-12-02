// @ts-check
import { CATEGORIES, CATEGORY_WEIGHTS, PHASE_DURATIONS } from '../../../rules/index.js';

/** @typedef {import('../../../rules/index.js').Category} Category */

/** Duração estimada de uma partida, com as mesmas durações de fase e pesos de sorteio do servidor. */
export class MatchEstimate {
  /**
   * @param {number} players
   * @param {number} rounds
   * @param {Record<Category, number>} times segundos de cada categoria
   * @param {readonly Category[]} categories ativas
   * @returns {number} segundos
   */
  seconds(players, rounds, times, categories = CATEGORIES) {
    const s = (/** @type {number} */ ms) => ms / 1000;
    const P = PHASE_DURATIONS;
    // Perguntas: tempo de resposta + resultado. Imitação/desenho: cada jogador tem sua vez
    // (preparação — normalmente começa antes, conta metade —, tempo da vez e resultado).
    const turn = (/** @type {Category} */ k) => players * (s(P.turnPrep) / 2 + times[k] + s(P.turnResult));
    /** @type {Record<Category, number>} */
    const cost = {
      multiple: times.multiple + s(P.reveal),
      complete: times.complete + s(P.reveal),
      mimic: turn('mimic'),
      draw: turn('draw'),
    };
    // Só as categorias ativas entram no sorteio (mesmos pesos do servidor).
    const wsum = categories.reduce((a, k) => a + CATEGORY_WEIGHTS[k], 0) || 1;
    const avgRound = s(P.intro) + s(P.scoreboard) + categories.reduce((acc, k) => acc + cost[k] * CATEGORY_WEIGHTS[k], 0) / wsum;
    return s(P.countdown) + rounds * avgRound + s(P.awards);
  }

  /**
   * "12 min", "1h 5min", "2h".
   * @param {number} seconds
   */
  format(seconds) {
    const m = Math.max(1, Math.round(seconds / 60));
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60), r = m % 60;
    return r ? `${h}h ${r}min` : `${h}h`;
  }
}
