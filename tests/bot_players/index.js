// @ts-check
// Ferramenta de desenvolvimento: jogadores automáticos para testar partidas sem juntar gente.
//
//   npm run bots                          dois bots entram na primeira partida aberta
//   npm run bots -- --host 3              um bot cria uma partida de 3 jogadores e outros 2 entram
//   npm run bots -- --url http://localhost:3005 --host 3 --rounds 4 --categories multiple,draw
//
// Eles respondem, imitam/desenham, dão dica e adivinham sozinhos; no fim mostram as categorias
// das rodadas jogadas e saem.
import { io } from 'socket.io-client';
import { CATEGORIES } from '../../have_fun/rules/index.js';

/** @typedef {import('socket.io-client').Socket} Socket */
/** @typedef {import('../../have_fun/entities/match_state/index.js').MatchState} MatchState */
/** @typedef {import('../../have_fun/entities/lobby_entry/index.js').LobbyEntry} LobbyEntry */
/** @typedef {import('../../have_fun/entities/act_reply/index.js').ActReply} ActReply */

const AVATARS = ['🦊', '🐸', '🐼', '🐯', '🐙', '🦉', '🐢', '🐝'];
const NAMES = ['Bia', 'Caio', 'Duda', 'Edu', 'Fafá', 'Gui', 'Helô', 'Ivo'];

/** Um jogador automático. */
export class BotPlayer {
  /**
   * @param {string} url
   * @param {number} index
   * @param {{ host: boolean, players: number, rounds: number, categories: string[] }} plan
   * @param {(line: string) => void} log
   */
  constructor(url, index, plan, log) {
    this.index = index;
    this.plan = plan;
    this.log = log;
    /** @type {MatchState | null} */
    this.state = null;
    /** @type {LobbyEntry[]} */
    this.lobby = [];
    this.lastKey = '';
    this.lastRound = 0;
    /** @type {string[]} */
    this.roundTypes = [];
    this.created = false;
    /** @type {Socket} */
    this.socket = io(url, { auth: { playerId: `bot-${process.pid}-${index}-player`, name: NAMES[index % NAMES.length], avatar: AVATARS[index % AVATARS.length] } });
    this.socket.on('matches', (list) => { this.lobby = list; });
    this.socket.on('state', (s) => { this.state = s; });
    /** @type {Promise<string[]>} */
    this.done = new Promise((resolve) => { this.finish = resolve; });
    this.timer = setInterval(() => this.step(), 250);
  }

  /**
   * @param {string} type
   * @param {Record<string, unknown>} [payload]
   * @returns {Promise<ActReply>}
   */
  act(type, payload = {}) {
    return new Promise((resolve) => this.socket.emit('act', type, payload, resolve));
  }

  step() {
    const s = this.state;
    if (!s) {
      if (this.plan.host && !this.created) {
        this.created = true;
        this.act('create', { name: 'Partida dos bots', maxPlayers: this.plan.players, rounds: this.plan.rounds, categories: this.plan.categories });
        return;
      }
      if (this.plan.host) return;
      const open = this.lobby.find((m) => !m.playing && m.players < m.max);
      if (open && this.lobby.length) this.act('join', { id: open.id });
      return;
    }
    if (s.phase === 'lobby') {
      if (!s.players.find((p) => p.id === s.me)?.ready) this.act('ready', { ready: true });
      return;
    }
    if (s.phase === 'round_intro' && s.round !== this.lastRound) {
      this.lastRound = s.round;
      this.roundTypes.push(s.view.type);
    }
    if (s.phase === 'final') {
      this.act('leave');
      clearInterval(this.timer);
      this.socket.close();
      this.finish?.(this.roundTypes);
      return;
    }
    const turnId = s.phase === 'turn_prep' || s.phase === 'turn' ? s.view.turnId : '';
    const key = `${s.phase}${s.round}${turnId}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    /** @param {number} ms @param {() => void} fn */
    const later = (ms, fn) => setTimeout(fn, ms);
    if (s.phase === 'question') {
      const v = s.view;
      later(700 + this.index * 300, () => this.act('answer', { value: v.type === 'multiple' ? this.index % (v.options?.length || 1) : Array(v.blanks).fill('x') }));
    } else if (s.phase === 'turn_prep' && s.view.isPerformer) {
      later(1200, () => this.act('perform', { cmd: 'start' }));
    } else if (s.phase === 'turn') {
      const v = s.view;
      if (v.isPerformer) {
        if (v.type === 'draw') {
          this.act('draw', { op: 'start', c: '#2f8cf0', s: 10, p: [0.2, 0.5] });
          this.act('draw', { op: 'pts', p: [0.4, 0.3, 0.6, 0.6] });
        }
        later(1500, () => this.act('hint'));
        later(5000, () => this.act('perform', { cmd: 'stop' }));
      } else {
        later(1000 + this.index * 400, () => this.act('guess', { text: 'cachorro quente' }));
      }
    }
  }
}

/** Vários bots jogando juntos. */
export class BotPlayers {
  /** @param {string[]} argv argumentos da linha de comando */
  constructor(argv) {
    /** @param {string} name */
    const arg = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
    this.url = arg('--url') || 'http://localhost:3000';
    const host = arg('--host');
    this.count = host ? Number(host) : 2;
    this.plan = {
      host: !!host,
      players: this.count,
      rounds: Number(arg('--rounds')) || 4,
      categories: (arg('--categories') || CATEGORIES.join(',')).split(','),
    };
  }

  async run() {
    const bots = Array.from({ length: this.count }, (_, i) => new BotPlayer(this.url, i, { ...this.plan, host: this.plan.host && i === 0 }, console.log));
    const types = await bots[0].done;
    console.log(`Rodadas: ${types.join(', ') || '(nenhuma)'}`);
    await Promise.all(bots.slice(1).map((b) => b.done));
    process.exit(0);
  }
}

if (import.meta.main) new BotPlayers(process.argv.slice(2)).run();
