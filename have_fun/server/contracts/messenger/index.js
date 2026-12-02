// @ts-check
/** @typedef {import('../../../entities/server_events/index.js').ServerEvents} ServerEvents */

/**
 * Entrega eventos às páginas: a todas as conexões de um jogador, ou a todo mundo.
 * @typedef {{
 *   toPlayer<K extends keyof ServerEvents>(playerId: string, event: K, data: ServerEvents[K]): void,
 *   toAll<K extends keyof ServerEvents>(event: K, data: ServerEvents[K]): void,
 * }} Messenger
 */

export {};
