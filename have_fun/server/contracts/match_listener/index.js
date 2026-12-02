// @ts-check
/** @typedef {import('../../../entities/match_state/index.js').MatchState} MatchState */
/** @typedef {import('../../../entities/drawing_op/index.js').TurnDrawingOp} TurnDrawingOp */
/** @typedef {import('../../matches/match/index.js').Match} Match */

/**
 * O que uma partida avisa para fora: o estado de cada jogador mudou, um traço de desenho para
 * quem assiste, a lista do lobby mudou, alguém saiu, a partida acabou.
 * @typedef {{
 *   sendState(playerId: string, state: MatchState): void,
 *   sendDrawing(playerId: string, op: TurnDrawingOp): void,
 *   lobbyChanged(): void,
 *   playerLeft(playerId: string, match: Match): void,
 *   matchRemoved(match: Match, reason: string | null): void,
 * }} MatchListener
 */

export {};
