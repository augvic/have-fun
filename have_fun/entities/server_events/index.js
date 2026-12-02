// @ts-check
/** @typedef {import('../match_state/index.js').MatchState} MatchState */
/** @typedef {import('../lobby_entry/index.js').LobbyEntry} LobbyEntry */
/** @typedef {import('../drawing_op/index.js').TurnDrawingOp} TurnDrawingOp */

/**
 * Eventos que o servidor manda para as páginas em tempo real, e o dado de cada um:
 * `state` (null = fora de partida), `draw` (traço de quem desenha), `matches` (lista do lobby)
 * e `notice` (aviso para mostrar).
 * @typedef {{ state: MatchState | null, draw: TurnDrawingOp, matches: LobbyEntry[], notice: string }} ServerEvents
 */

export {};
