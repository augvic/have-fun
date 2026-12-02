// @ts-check
/** @typedef {import('../../../../entities/drawing_op/index.js').Stroke} Stroke */
/** @typedef {import('../../../../entities/drawing_op/index.js').DrawingOp} DrawingOp */

const COLOR = /^#[0-9a-f]{6}$/i;
const MAX_STROKES = 3000;
const MAX_POINTS_PER_OP = 400;
const MAX_POINTS_PER_STROKE = 20000;

/**
 * O desenho de uma vez: guarda os traços (para quem entrar no meio ver tudo) e confere cada
 * operação que chega de quem desenha antes de repassar para os outros.
 */
export class Drawing {
  constructor() {
    /** @type {Stroke[]} */
    this.strokes = [];
  }

  /**
   * Aplica uma operação; devolve a versão limpa para repassar, ou null se for inválida.
   * @param {Record<string, unknown>} op
   * @returns {DrawingOp | null}
   */
  apply(op) {
    switch (op.op) {
      case 'start': {
        if (typeof op.c !== 'string' || !COLOR.test(op.c) || !Array.isArray(op.p) || this.strokes.length > MAX_STROKES) return null;
        /** @type {Stroke} */
        const stroke = { c: op.c, s: this.size(op.s), p: [this.coordinate(op.p[0]), this.coordinate(op.p[1])] };
        this.strokes.push(stroke);
        return { op: 'start', c: stroke.c, s: stroke.s, p: [...stroke.p] };
      }
      case 'pts': {
        const last = this.strokes[this.strokes.length - 1];
        if (!last || !Array.isArray(op.p) || op.p.length > MAX_POINTS_PER_OP || last.p.length > MAX_POINTS_PER_STROKE) return null;
        const pts = op.p.slice(0, op.p.length - (op.p.length % 2)).map((v) => this.coordinate(v));
        last.p.push(...pts);
        return { op: 'pts', p: pts };
      }
      case 'undo':
        this.strokes.pop();
        return { op: 'undo' };
      case 'clear':
        this.strokes = [];
        return { op: 'clear' };
      default:
        return null;
    }
  }

  /**
   * Coordenada de 0 a 1 com 3 casas.
   * @param {unknown} value
   */
  coordinate(value) {
    return Math.round(Math.min(1, Math.max(0, Number(value) || 0)) * 1000) / 1000;
  }

  /**
   * Espessura de 1 a 80.
   * @param {unknown} value
   */
  size(value) {
    const n = Math.round(Number(value));
    return Number.isFinite(n) ? Math.min(80, Math.max(1, n)) : 1;
  }
}
