// @ts-check
import { POINTS } from '../../../../rules/index.js';

/** @typedef {import('../../../../entities/match_state/index.js').Award} Award */
/** @typedef {import('../../../../translations/index.js').Translations} Translations */
/** @typedef {{ correct: number, fast: number, acted: number, drawn: number }} Stats */
/** @typedef {{ id: string, score: number, stats: Stats }} Contender */

/** Prêmios bônus do fim de jogo: quem foi melhor em cada coisa ganha pontos extras. */
export class Awards {
  /** @param {Translations} translations */
  constructor(translations) {
    this.translations = translations;
  }

  /**
   * Calcula os prêmios e já soma o bônus nos pontos de quem ganhou.
   * @param {Contender[]} players
   * @returns {Award[]}
   */
  grant(players) {
    const { t } = this.translations;
    /** @type {Award[]} */
    const list = [];
    /**
     * @param {(p: Contender) => number} measure
     * @param {string} title
     * @param {string} emoji
     * @param {string} desc
     */
    const best = (measure, title, emoji, desc) => {
      const max = Math.max(...players.map(measure));
      if (max <= 0) return;
      const winners = players.filter((p) => measure(p) === max);
      winners.forEach((p) => { p.score += POINTS.award; });
      list.push({ title, emoji, desc, winners: winners.map((p) => p.id), value: max, bonus: POINTS.award });
    };
    best((p) => p.stats.correct, t('Gênio'), '🧠', t('Mais respostas certas'));
    best((p) => p.stats.fast, t('Relâmpago'), '⚡', t('Mais vezes o primeiro a acertar'));
    best((p) => p.stats.acted, t('Estrela do Teatro'), '🎭', t('Mais acertos nas suas imitações'));
    best((p) => p.stats.drawn, t('Grande Artista'), '🎨', t('Mais acertos nos seus desenhos'));
    return list;
  }
}
