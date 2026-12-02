// @ts-check
import { ANSWER_TIMES, CATEGORIES, MATCH_LIMITS } from '../../../../rules/index.js';

/** @typedef {import('../../../../rules/index.js').Category} Category */
/** @typedef {import('../../../../entities/match_settings_input/index.js').MatchSettingsInput} MatchSettingsInput */
/** @typedef {{ maxPlayers: number, rounds: number, times: Record<Category, number>, categories: Category[] }} Settings */

/**
 * Configurações da partida a partir do que foi pedido: cada valor limitado ao permitido, e o que
 * não foi pedido continua como estava (ou no padrão).
 */
export class SettingsParser {
  /**
   * @param {MatchSettingsInput} input
   * @param {Settings | null} previous
   * @returns {Settings}
   */
  parse(input, previous) {
    const { players, rounds } = MATCH_LIMITS;
    const given = input.times && typeof input.times === 'object' ? /** @type {Record<string, unknown>} */ (input.times) : {};
    /** @type {Record<Category, number>} */
    const times = { multiple: 0, complete: 0, mimic: 0, draw: 0 };
    for (const k of CATEGORIES) {
      const lim = ANSWER_TIMES[k];
      times[k] = this.clamp(given[k] ?? previous?.times[k] ?? lim.def, lim.min, lim.max);
    }
    // Categorias ativas (pelo menos uma; por padrão todas).
    const prevCats = previous ? previous.categories : [...CATEGORIES];
    const asked = Array.isArray(input.categories) ? input.categories : prevCats;
    const cats = CATEGORIES.filter((k) => asked.includes(k));
    return {
      maxPlayers: this.clamp(input.maxPlayers ?? previous?.maxPlayers ?? players.def, players.min, players.max),
      rounds: this.clamp(input.rounds ?? previous?.rounds ?? rounds.def, rounds.min, rounds.max),
      times,
      categories: cats.length ? cats : [...prevCats],
    };
  }

  /**
   * Número inteiro dentro dos limites (o que não for número vira o mínimo).
   * @param {unknown} value
   * @param {number} min
   * @param {number} max
   */
  clamp(value, min, max) {
    const n = Math.round(Number(value));
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }
}
