// @ts-check
import { ANSWER_TIMES, CATEGORIES, MATCH_LIMITS } from '../../../rules/index.js';

/** @typedef {import('../../../rules/index.js').Category} Category */
/** @typedef {import('../../../entities/match_state/index.js').MatchState} MatchState */
/** @typedef {import('../../../entities/match_state/index.js').PlayerSummary} PlayerSummary */
/** @typedef {import('../../../entities/lobby_entry/index.js').LobbyEntry} LobbyEntry */
/** @typedef {import('../profile_store/index.js').Profile} Profile */

/** Formulário de nova partida (só no navegador até clicar em Criar). @typedef {{ players: number, rounds: number, times: Record<Category, number>, cats: Category[] }} CreateForm */
/**
 * O que é só desta tela: modais abertos, menu, aviso (toast) e escolhas ainda não salvas.
 * @typedef {{
 *   createForm: CreateForm | null, creating: boolean, editingProfile: boolean, avatarPick: string,
 *   menu: boolean, confirm: 'leave' | 'end' | null, toast: string | null, toastId: number,
 * }} UiState
 */
/** Estado que vale só durante uma fase (zerado a cada fase nova). @typedef {{ key: string | null, scoreboardSince: number }} PhaseLocal */

/** Tudo o que a página do jogo sabe agora: o que veio do servidor e o que é só desta tela. */
export class GameState {
  /** @param {Profile} profile */
  constructor(profile) {
    this.profile = profile;
    /** Estado da partida vindo do servidor (null = fora de partida). @type {MatchState | null} */
    this.match = null;
    /** @type {LobbyEntry[]} */
    this.lobby = [];
    this.connected = false;
    /** Relógio do servidor − relógio local. */
    this.offset = 0;
    /** Endereços na rede local (para convidar). @type {string[]} */
    this.lanUrls = [];
    /** @type {UiState} */
    this.ui = { createForm: null, creating: false, editingProfile: false, avatarPick: profile.avatar, menu: false, confirm: null, toast: null, toastId: 0 };
    /** @type {PhaseLocal} */
    this.local = { key: null, scoreboardSince: 0 };
  }

  /** Agora, no relógio do servidor. */
  now() {
    return Date.now() + this.offset;
  }

  /** Segundos que faltam na fase (null = fase sem tempo). */
  secondsLeft() {
    const m = this.match;
    return m?.endsAt ? Math.max(0, Math.ceil((m.endsAt - this.now()) / 1000)) : null;
  }

  /**
   * @param {string} id
   * @returns {PlayerSummary | undefined}
   */
  player(id) {
    return this.match?.players.find((p) => p.id === id);
  }

  /** Eu na partida. */
  me() {
    return this.match ? this.player(this.match.me) : undefined;
  }

  isHost() {
    return !!this.match && this.match.me === this.match.hostId;
  }

  /** Sala de espera (ou contagem para começar). */
  inLobby() {
    return this.match?.phase === 'lobby' || this.match?.phase === 'countdown';
  }

  /** @returns {CreateForm} */
  newCreateForm() {
    /** @type {Record<Category, number>} */
    const times = { multiple: 0, complete: 0, mimic: 0, draw: 0 };
    for (const k of CATEGORIES) times[k] = ANSWER_TIMES[k].def;
    return { players: MATCH_LIMITS.players.def, rounds: MATCH_LIMITS.rounds.def, times, cats: [...CATEGORIES] };
  }
}
