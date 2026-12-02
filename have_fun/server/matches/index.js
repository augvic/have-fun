// @ts-check
import { Match } from './match/index.js';

/** @typedef {import('./match/index.js').MatchDependencies} MatchDependencies */
/** @typedef {import('../../entities/match_state/index.js').MatchState} MatchState */
/** @typedef {import('../../entities/drawing_op/index.js').TurnDrawingOp} TurnDrawingOp */
/** @typedef {import('../../entities/lobby_entry/index.js').LobbyEntry} LobbyEntry */
/** @typedef {import('../../entities/match_settings_input/index.js').MatchSettingsInput} MatchSettingsInput */
/** @typedef {import('../contracts/messenger/index.js').Messenger} Messenger */
/** @typedef {import('../players/index.js').Players} Players */

const LOBBY_DELAY_MS = 300;

/**
 * As partidas abertas. Cria cada uma e recebe os avisos dela (implementa MatchListener):
 * repassa o estado a cada jogador, mantém o registro de quem está em qual partida e avisa o
 * lobby (agrupando mudanças seguidas num só envio).
 */
export class Matches {
  /**
   * @param {Players} players
   * @param {Messenger} messenger
   * @param {Omit<MatchDependencies, 'listener'>} matchDependencies
   */
  constructor(players, messenger, matchDependencies) {
    this.players = players;
    this.messenger = messenger;
    this.matchDependencies = matchDependencies;
    /** @type {Map<string, Match>} */
    this.matches = new Map();
    /** @type {ReturnType<typeof setTimeout> | null} */
    this.lobbyTimer = null;
  }

  /**
   * @param {string} hostId
   * @param {MatchSettingsInput} input
   */
  create(hostId, input) {
    let id = this.matchDependencies.randomness.matchCode();
    while (this.matches.has(id)) id = this.matchDependencies.randomness.matchCode();
    const match = new Match({ id, name: input.name, hostId, settings: input }, { ...this.matchDependencies, listener: this });
    this.matches.set(match.id, match);
    return match;
  }

  /** @param {string} id */
  get(id) {
    return this.matches.get(id) || null;
  }

  /**
   * A partida em que o jogador está, se houver.
   * @param {string} playerId
   */
  current(playerId) {
    const matchId = this.players.get(playerId)?.matchId;
    return matchId ? this.matches.get(matchId) || null : null;
  }

  /** @returns {LobbyEntry[]} */
  lobbyList() {
    return [...this.matches.values()]
      .filter((m) => !m.destroyed)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((m) => {
        const host = m.players.get(m.hostId);
        return {
          id: m.id, name: m.name, host: host?.name || '', hostAvatar: host?.avatar || '',
          players: m.players.size, max: m.settings.maxPlayers, rounds: m.settings.rounds,
          playing: m.phase !== 'lobby' && m.phase !== 'countdown',
          avatars: m.order.map((id) => m.players.get(id)?.avatar || ''),
        };
      });
  }

  // ---------- MatchListener ----------
  /**
   * @param {string} playerId
   * @param {MatchState} state
   */
  sendState(playerId, state) {
    this.messenger.toPlayer(playerId, 'state', state);
  }

  /**
   * @param {string} playerId
   * @param {TurnDrawingOp} op
   */
  sendDrawing(playerId, op) {
    this.messenger.toPlayer(playerId, 'draw', op);
  }

  lobbyChanged() {
    if (this.lobbyTimer) return;
    this.lobbyTimer = setTimeout(() => {
      this.lobbyTimer = null;
      this.messenger.toAll('matches', this.lobbyList());
    }, LOBBY_DELAY_MS);
  }

  /**
   * @param {string} playerId
   * @param {Match} match
   */
  playerLeft(playerId, match) {
    const record = this.players.get(playerId);
    if (record && record.matchId === match.id) record.matchId = null;
    this.messenger.toPlayer(playerId, 'state', null);
    this.lobbyChanged();
  }

  /**
   * @param {Match} match
   * @param {string | null} reason
   */
  matchRemoved(match, reason) {
    this.matches.delete(match.id);
    for (const playerId of match.players.keys()) {
      const record = this.players.get(playerId);
      if (record && record.matchId === match.id) record.matchId = null;
      this.messenger.toPlayer(playerId, 'state', null);
      if (reason && playerId !== match.hostId) this.messenger.toPlayer(playerId, 'notice', reason);
    }
    this.lobbyChanged();
  }
}
