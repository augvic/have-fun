// @ts-check

/** @typedef {import('../../entities/match_state/index.js').GuessVerdict} GuessVerdict */

/**
 * Compara respostas com o gabarito, tolerando o que não importa: maiúsculas, acentos,
 * pontuação, espaços extras e (nas perguntas) pequenos erros de digitação.
 */
export class AnswerJudge {
  /**
   * Resposta de lacuna: igual a alguma aceita, tolerando erros pequenos.
   * @param {string} answer
   * @param {readonly string[]} accepted
   */
  accepts(answer, accepted) {
    const given = this.normalize(answer);
    if (!given) return false;
    return accepted.some((a) => {
      const n = this.normalize(a);
      return !!n && (given === n || this.distance(given, n) <= this.tolerance(n));
    });
  }

  /**
   * Palpite de imitação/desenho: precisa ser EXATO; parecido vira "está perto".
   * @param {string} guess
   * @param {string} answer
   * @returns {GuessVerdict}
   */
  judgeGuess(guess, answer) {
    const g = this.normalize(guess), n = this.normalize(answer);
    if (!g || !n) return null;
    if (g === n) return 'exact';
    // Erros pequenos de digitação: perto
    if (this.distance(g, n) <= Math.max(1, Math.floor(n.length * 0.34))) return 'close';
    // Acertou alguma palavra importante ("pizza" para "fazer pizza")
    const gw = g.split(' ').filter((w) => w.length >= 3);
    const nw = n.split(' ').filter((w) => w.length >= 3);
    if (gw.some((w) => nw.some((x) => x === w || (w.length >= 4 && this.distance(w, x) <= 1)))) return 'close';
    // Pedaço grande da resposta ("elefa" para "elefante")
    if (g.length >= 4 && n.includes(g)) return 'close';
    return null;
  }

  /**
   * Molde da resposta para quem adivinha: "Fazer pizza" -> "_____ _____".
   * @param {string} answer
   */
  pattern(answer) {
    return String(answer).trim().split(/\s+/).map((w) => w.replace(/[\p{L}\p{N}]/gu, '_')).join(' ');
  }

  /**
   * Minúsculas, sem acentos, sem pontuação, espaços simples.
   * @param {string} text
   */
  normalize(text) {
    return String(text ?? '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9 ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Distância de Levenshtein (quantas letras trocar/inserir/apagar).
   * @param {string} a
   * @param {string} b
   */
  distance(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  /** @param {string} normalized */
  tolerance(normalized) {
    return normalized.length >= 8 ? 2 : normalized.length >= 5 ? 1 : 0;
  }
}
