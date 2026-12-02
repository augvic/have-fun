// @ts-check
/** @typedef {import('../drawing_op/index.js').Stroke} Stroke */
/** @typedef {import('../match_state/index.js').GuessVerdict} GuessVerdict */

/**
 * Resposta do servidor a uma ação ("act") do jogador. Em falha, `error` é seguro para mostrar.
 * Algumas ações devolvem dados junto: `id` (criar partida), `result` (palpite),
 * `turn`/`strokes` (sincronizar desenho).
 * @typedef {{ ok: true, id?: string, result?: GuessVerdict, turn?: number | null, strokes?: Stroke[] }
 *   | { ok: false, error?: string }} ActReply
 */
/** @typedef {{ id?: string, result?: GuessVerdict, turn?: number | null, strokes?: Stroke[] }} ActData */

export {};
