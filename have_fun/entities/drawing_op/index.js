// @ts-check

/** Um traço do desenho: cor, espessura (escala de 500 px de largura) e pontos [x, y, x, y…] de 0 a 1. @typedef {{ c: string, s: number, p: number[] }} Stroke */

/**
 * Operação de desenho (de quem desenha para o servidor, e do servidor para quem assiste com `turn`).
 * @typedef {{ op: 'start', c: string, s: number, p: number[] }
 *   | { op: 'pts', p: number[] }
 *   | { op: 'undo' }
 *   | { op: 'clear' }} DrawingOp
 */
/** @typedef {DrawingOp & { turn: number }} TurnDrawingOp */

export {};
