// @ts-check
// Uma partida: lobby → rodadas (apresentação → pergunta/imitação/desenho → resultado → placar)
// → premiação → final. O servidor conduz o tempo de cada fase.
import { CATEGORIES, CATEGORY_WEIGHTS, HINT_DISCOUNT, PERFORMANCE_CATEGORIES, PHASE_DURATIONS, POINTS, SKIPPABLE_PHASES } from '../../../rules/index.js';
import { PublicError } from '../../errors/index.js';
import { Drawing } from './drawing/index.js';

/** @typedef {import('../../../rules/index.js').Category} Category */
/** @typedef {import('../../../rules/index.js').Phase} Phase */
/** @typedef {import('../../../entities/question/index.js').MultipleQuestion} MultipleQuestion */
/** @typedef {import('../../../entities/question/index.js').CompleteQuestion} CompleteQuestion */
/** @typedef {import('../../../entities/question/index.js').PerformQuestion} PerformQuestion */
/** @typedef {import('../../../entities/match_state/index.js').AnswerValue} AnswerValue */
/** @typedef {import('../../../entities/match_state/index.js').Guess} Guess */
/** @typedef {import('../../../entities/match_state/index.js').GuessVerdict} GuessVerdict */
/** @typedef {import('../../../entities/match_state/index.js').Solve} Solve */
/** @typedef {import('../../../entities/match_state/index.js').QuestionResult} QuestionResult */
/** @typedef {import('../../../entities/match_state/index.js').GuesserResult} GuesserResult */
/** @typedef {import('../../../entities/match_state/index.js').PerformerResult} PerformerResult */
/** @typedef {import('../../../entities/match_state/index.js').Award} Award */
/** @typedef {import('../../../entities/match_settings_input/index.js').MatchSettingsInput} MatchSettingsInput */
/** @typedef {import('../../../entities/act_reply/index.js').ActData} ActData */
/** @typedef {import('../../contracts/match_listener/index.js').MatchListener} MatchListener */
/** @typedef {import('../../question_bank/index.js').QuestionBank} QuestionBank */
/** @typedef {import('../../answer_judge/index.js').AnswerJudge} AnswerJudge */
/** @typedef {import('../../randomness/index.js').Randomness} Randomness */
/** @typedef {import('../../../translations/index.js').Translations} Translations */
/** @typedef {import('./settings_parser/index.js').SettingsParser} SettingsParser */
/** @typedef {import('./settings_parser/index.js').Settings} Settings */
/** @typedef {import('./awards/index.js').Awards} Awards */
/** @typedef {import('./match_view/index.js').MatchView} MatchView */
/** @typedef {ReturnType<typeof setTimeout>} Timer */

/** @typedef {{ correct: number, fast: number, acted: number, drawn: number }} Stats */
/**
 * @typedef {{
 *   id: string, name: string, avatar: string, color: string, score: number,
 *   ready: boolean, online: boolean, stats: Stats, dropTimer: Timer | null,
 * }} MatchPlayer
 */
/** @typedef {{ value: AnswerValue, at: number }} Answer */
/**
 * Uma vez de imitar/desenhar.
 * @typedef {{
 *   id: number, performer: string, item: PerformQuestion, log: Guess[], solved: Record<string, Solve>,
 *   drawing: Drawing, points: number, hintsShown: number, aborted: boolean, offTimer: Timer | null,
 * }} Turn
 */
/** @typedef {{ queue: string[], idx: number, items: PerformQuestion[], turn: Turn | null }} Performance */
/**
 * A rodada em andamento: só apresentada, uma pergunta, ou as vezes de imitar/desenhar.
 * @typedef {{ kind: 'intro', type: Category }
 *   | { kind: 'question', type: Category, q: MultipleQuestion | CompleteQuestion, answers: Record<string, Answer> }
 *   | { kind: 'perform', type: 'mimic' | 'draw', perf: Performance }} Round
 */
/**
 * @typedef {{
 *   bank: QuestionBank, judge: AnswerJudge, randomness: Randomness, translations: Translations,
 *   listener: MatchListener, settingsParser: SettingsParser, awards: Awards, view: MatchView,
 * }} MatchDependencies
 */

const COLORS = ['#ff4d6d', '#4dabf7', '#51cf66', '#fcc419', '#b197fc', '#ff922b', '#22d3ee', '#f783ac', '#94d82d', '#e599f7', '#ffd43b', '#63e6be'];
const newStats = () => ({ correct: 0, fast: 0, acted: 0, drawn: 0 });

export class Match {
  /**
   * @param {{ id: string, name: unknown, hostId: string, settings: MatchSettingsInput }} init
   * @param {MatchDependencies} deps
   */
  constructor(init, deps) {
    this.deps = deps;
    this.id = init.id;
    this.name = String(init.name || '').trim().slice(0, 40) || deps.translations.t('Partida');
    this.hostId = init.hostId;
    /** @type {Settings} */
    this.settings = deps.settingsParser.parse(init.settings, null);
    /** @type {Map<string, MatchPlayer>} */
    this.players = new Map();
    /** @type {string[]} ordem de entrada */
    this.order = [];
    /** @type {Timer[]} */
    this.timers = [];
    /** @type {Phase} */
    this.phase = 'lobby';
    /** @type {number | null} */
    this.endsAt = null;
    /** @type {(() => void) | null} */
    this.onEnd = null;
    this.ending = false;
    this.destroyed = false;
    this.round = 0;
    /** @type {Round | null} */
    this.current = null;
    this.turnCounter = 0;
    this.createdAt = Date.now();
    /** @type {Set<string>} perguntas já usadas na partida */
    this.used = new Set();
    /** @type {Category | null} */
    this.lastType = null;
    /** @type {Record<string, number>} pontos no começo da rodada (para o placar mostrar quanto cada um ganhou) */
    this.snapshot = {};
    /** @type {Timer | null} */
    this.emptyTimer = null;
    // Resultado de cada fase de resultado.
    /** @type {Record<string, QuestionResult>} */
    this.questionResults = {};
    /** @type {{ results: Record<string, GuesserResult | PerformerResult>, aborted: boolean }} */
    this.turnOutcome = { results: {}, aborted: false };
    /** @type {Record<string, number>} */
    this.deltas = {};
    /** @type {Award[]} */
    this.awardList = [];
    this.endedByHost = false;
  }

  // ---------- infraestrutura ----------
  onlineIds() { return this.order.filter((id) => this.players.get(id)?.online); }

  /** @returns {Record<string, number>} */
  scoreMap() { return Object.fromEntries([...this.players.values()].map((p) => [p.id, p.score])); }

  clearTimers() { this.timers.forEach(clearTimeout); this.timers = []; }

  /**
   * @param {number} ms
   * @param {() => void} fn
   */
  after(ms, fn) {
    const timer = setTimeout(() => { if (!this.destroyed) fn(); }, ms);
    this.timers.push(timer);
    return timer;
  }

  /**
   * @param {Phase} phase
   * @param {number} [ms] duração (0 = sem tempo)
   * @param {(() => void) | null} [onEnd] o que fazer quando o tempo acabar
   */
  setPhase(phase, ms = 0, onEnd = null) {
    if (this.destroyed) return;
    this.clearTimers();
    this.phase = phase;
    this.onEnd = onEnd;
    this.ending = false;
    this.endsAt = ms ? Date.now() + ms : null;
    if (ms) this.after(ms, () => this.finishPhase());
    this.broadcast();
  }

  finishPhase() {
    const fn = this.onEnd;
    if (!fn) return;
    this.onEnd = null;
    this.clearTimers();
    fn();
  }

  endSoon(ms = 700) {
    if (this.ending || !this.onEnd) return;
    this.ending = true;
    this.after(ms, () => this.finishPhase());
  }

  broadcast() {
    if (this.destroyed) return;
    for (const id of this.order) this.deps.listener.sendState(id, this.deps.view.build(this, id));
    this.deps.listener.lobbyChanged();
  }

  /** @param {string | null} [reason] aviso para os jogadores (quando o dono fecha a sala) */
  destroy(reason = null) {
    if (this.destroyed) return;
    this.clearTimers();
    this.destroyed = true;
    this.deps.listener.matchRemoved(this, reason);
  }

  /**
   * Dono encerra: no lobby fecha a sala; durante o jogo vai direto para o resultado final.
   * @param {string} pid
   */
  end(pid) {
    const { t } = this.deps.translations;
    if (pid !== this.hostId) throw new PublicError(t('Só o dono da partida pode encerrá-la'));
    if (this.phase === 'lobby' || this.phase === 'countdown') return this.destroy(t('A sala foi encerrada pelo dono.'));
    if (this.phase === 'final') return;
    this.endedByHost = true;
    this.setPhase('final');
  }

  // ---------- jogadores ----------
  /** @param {{ id: string, name: string, avatar: string }} info */
  addPlayer(info) {
    const { t } = this.deps.translations;
    const existing = this.players.get(info.id);
    if (existing) {
      existing.online = true;
      this.clearDrop(existing);
      this.checkEarlyEnd();
      this.broadcast();
      return;
    }
    if (this.phase !== 'lobby') throw new PublicError(t('Esta partida já começou'));
    if (this.players.size >= this.settings.maxPlayers) throw new PublicError(t('Partida cheia'));
    const used = new Set([...this.players.values()].map((x) => x.color));
    /** @type {MatchPlayer} */
    const p = {
      id: info.id, name: info.name, avatar: info.avatar,
      color: COLORS.find((c) => !used.has(c)) || this.deps.randomness.pick(COLORS),
      score: 0, ready: false, online: true, stats: newStats(), dropTimer: null,
    };
    this.players.set(p.id, p);
    this.order.push(p.id);
    this.broadcast();
  }

  /**
   * @param {string} pid
   * @param {string} name
   * @param {string} avatar
   */
  rename(pid, name, avatar) {
    const p = this.players.get(pid);
    if (!p) return;
    p.name = name;
    p.avatar = avatar;
    this.broadcast();
  }

  /** @param {string} pid */
  removePlayer(pid) {
    const p = this.players.get(pid);
    if (!p) return;
    this.clearDrop(p);
    this.players.delete(pid);
    this.order = this.order.filter((i) => i !== pid);
    this.deps.listener.playerLeft(pid, this);
    if (!this.players.size) return this.destroy();
    if (this.hostId === pid) this.hostId = this.order[0];
    this.checkEarlyEnd();
    this.broadcast();
  }

  /**
   * @param {string} pid
   * @param {boolean} on
   */
  setOnline(pid, on) {
    const p = this.players.get(pid);
    if (!p) return;
    p.online = on;
    this.clearDrop(p);
    if (!on && this.phase === 'lobby') {
      // No lobby, quem cair e não voltar em 15s sai da partida.
      p.dropTimer = setTimeout(() => {
        if (!p.online && this.players.get(pid) === p && this.phase === 'lobby') this.removePlayer(pid);
      }, 15000);
    }
    if (this.emptyTimer) clearTimeout(this.emptyTimer);
    this.emptyTimer = null;
    if (!this.onlineIds().length) {
      this.emptyTimer = setTimeout(() => { if (!this.onlineIds().length) this.destroy(); }, 120000);
    }
    this.checkEarlyEnd();
    this.broadcast();
  }

  /** @param {MatchPlayer} p */
  clearDrop(p) {
    if (p.dropTimer) clearTimeout(p.dropTimer);
    p.dropTimer = null;
  }

  // ---------- ações vindas dos jogadores ----------
  /**
   * @param {string} pid
   * @param {string} type
   * @param {Record<string, unknown>} p
   * @returns {ActData | void}
   */
  action(pid, type, p) {
    const { t } = this.deps.translations;
    if (!this.players.has(pid)) throw new PublicError(t('Você não está nesta partida'));
    switch (type) {
      case 'ready': return this.setReady(pid, !!p.ready);
      case 'settings': return this.updateSettings(pid, p);
      case 'answer': return this.answer(pid, p.value);
      case 'guess': return this.guess(pid, p.text);
      case 'perform': return this.perform(pid, p.cmd);
      case 'hint': return this.giveHint(pid);
      case 'draw': return this.drawOp(pid, p);
      case 'drawSync': return this.drawSync();
      case 'skip':
        if (pid === this.hostId && SKIPPABLE_PHASES.includes(this.phase)) this.finishPhase();
        return;
      case 'again': return this.again(pid);
      case 'end': return this.end(pid);
      default: throw new PublicError(t('Ação desconhecida'));
    }
  }

  /** A vez de imitar/desenhar em andamento, se houver. */
  currentTurn() {
    const r = this.current;
    return r?.kind === 'perform' ? r.perf.turn : null;
  }

  // Encerra a fase antes do tempo quando todos já agiram.
  checkEarlyEnd() {
    const on = this.onlineIds();
    const r = this.current;
    switch (this.phase) {
      case 'countdown':
        if (!this.everyoneReady()) this.setPhase('lobby');
        break;
      case 'question':
        if (r?.kind === 'question' && on.length && on.every((id) => r.answers[id])) this.endSoon();
        break;
      case 'turn_prep': case 'turn': {
        const turn = this.currentTurn();
        if (!turn) break;
        const perf = this.players.get(turn.performer);
        // Saiu da partida: cancela a vez. Só caiu a conexão: espera 10s para voltar.
        if (!perf) { turn.aborted = true; this.endSoon(300); break; }
        if (!perf.online) {
          if (!turn.offTimer) {
            turn.offTimer = this.after(10000, () => {
              turn.offTimer = null;
              if (!this.players.get(turn.performer)?.online) { turn.aborted = true; this.finishPhase(); }
            });
          }
          break;
        }
        if (this.phase === 'turn') {
          const guessers = on.filter((id) => id !== turn.performer);
          if (guessers.length && guessers.every((id) => turn.solved[id])) this.endSoon(1500);
        }
        break;
      }
    }
  }

  everyoneReady() {
    const ps = [...this.players.values()];
    return ps.length === this.settings.maxPlayers && ps.every((p) => p.ready && p.online);
  }

  // ---------- lobby ----------
  /**
   * @param {string} pid
   * @param {boolean} ready
   */
  setReady(pid, ready) {
    if (this.phase !== 'lobby' && this.phase !== 'countdown') return;
    const p = this.players.get(pid);
    if (p) p.ready = ready;
    if (this.phase === 'lobby') this.checkStart();
    else this.checkEarlyEnd();
    this.broadcast();
  }

  /**
   * @param {string} pid
   * @param {MatchSettingsInput} input
   */
  updateSettings(pid, input) {
    if (pid !== this.hostId || this.phase !== 'lobby') return;
    const asked = { ...input };
    // Não dá para diminuir abaixo de quem já está na sala.
    if (asked.maxPlayers != null) asked.maxPlayers = Math.max(Number(asked.maxPlayers), this.players.size);
    this.settings = this.deps.settingsParser.parse(asked, this.settings);
    this.checkStart();
    this.broadcast();
  }

  checkStart() {
    if (this.phase !== 'lobby') return;
    if (this.everyoneReady()) this.setPhase('countdown', PHASE_DURATIONS.countdown, () => this.start());
  }

  start() {
    for (const p of this.players.values()) { p.score = 0; p.stats = newStats(); }
    this.round = 0;
    this.used = new Set();
    this.lastType = null;
    this.snapshot = this.scoreMap();
    this.nextRound();
  }

  // ---------- rodadas ----------
  nextRound() {
    this.round++;
    this.current = null;
    if (this.round > this.settings.rounds) return this.grantAwards();
    this.beginRound();
  }

  /** Sorteia a categoria da rodada entre as ativas que têm perguntas. @returns {Category | null} */
  pickType() {
    const counts = this.deps.bank.counts();
    let avail = CATEGORIES.filter((k) => counts[k] > 0 && this.settings.categories.includes(k));
    if (this.order.length < 2) avail = avail.filter((k) => !PERFORMANCE_CATEGORIES.includes(k));
    if (avail.length > 1) avail = avail.filter((k) => k !== this.lastType); // não repete a categoria seguida
    if (!avail.length) return null;
    const total = avail.reduce((s, k) => s + CATEGORY_WEIGHTS[k], 0);
    let r = this.deps.randomness.fraction() * total;
    for (const k of avail) { r -= CATEGORY_WEIGHTS[k]; if (r <= 0) return k; }
    return avail[0];
  }

  beginRound() {
    const type = this.pickType();
    if (!type) return this.scoreboard(); // sem perguntas cadastradas
    this.lastType = type;
    this.current = { kind: 'intro', type };
    this.setPhase('round_intro', PHASE_DURATIONS.intro, () => {
      if (type === 'mimic' || type === 'draw') return this.startPerform(type);
      const q = this.deps.bank.pickOne(type, this.used);
      if (!q || (q.type !== 'multiple' && q.type !== 'complete')) return this.scoreboard();
      this.used.add(q.id);
      this.current = { kind: 'question', type, q, answers: {} };
      this.setPhase('question', this.settings.times[q.type] * 1000, () => this.reveal());
    });
  }

  /**
   * @param {string} pid
   * @param {unknown} value
   */
  answer(pid, value) {
    const r = this.current;
    if (this.phase !== 'question' || r?.kind !== 'question') return;
    if (r.answers[pid]) return;
    /** @type {AnswerValue} */
    let v;
    if (r.q.type === 'multiple') {
      v = Number(value);
      if (!Number.isInteger(v) || v < 0 || v >= r.q.options.length) return;
    } else {
      if (!Array.isArray(value)) return;
      v = r.q.blanks.map((_, i) => String(value[i] ?? '').trim().slice(0, 100));
    }
    r.answers[pid] = { value: v, at: Date.now() };
    this.checkEarlyEnd();
    this.broadcast();
  }

  /**
   * @param {MultipleQuestion | CompleteQuestion} q
   * @param {AnswerValue} value
   */
  isCorrect(q, value) {
    if (q.type === 'multiple') return value === q.correct;
    return Array.isArray(value) && q.blanks.every((accepted, i) => this.deps.judge.accepts(value[i], accepted));
  }

  reveal() {
    const r = this.current;
    if (r?.kind !== 'question') return this.scoreboard();
    /** @type {{ pid: string, at: number } | null} */
    let fastest = null;
    for (const [pid, a] of Object.entries(r.answers)) {
      if (this.isCorrect(r.q, a.value) && (!fastest || a.at < fastest.at)) fastest = { pid, at: a.at };
    }
    /** @type {Record<string, QuestionResult>} */
    const results = {};
    for (const p of this.players.values()) {
      const a = r.answers[p.id];
      const ok = a ? this.isCorrect(r.q, a.value) : false;
      let delta = 0, fast = false;
      if (ok) {
        delta = POINTS.correct;
        p.stats.correct++;
        if (fastest?.pid === p.id && this.players.size > 1) { delta += POINTS.fast; fast = true; p.stats.fast++; }
      }
      p.score += delta;
      results[p.id] = { answer: a ? a.value : null, ok, delta, fast };
    }
    this.questionResults = results;
    this.setPhase('reveal', PHASE_DURATIONS.reveal, () => this.scoreboard());
  }

  scoreboard() {
    const now = this.scoreMap();
    /** @type {Record<string, number>} */
    const deltas = {};
    for (const [id, s] of Object.entries(now)) deltas[id] = s - (this.snapshot[id] ?? 0);
    this.snapshot = now;
    this.deltas = deltas;
    this.setPhase('scoreboard', PHASE_DURATIONS.scoreboard, () => this.nextRound());
  }

  // ---------- rodadas de imitação / desenho (cada jogador tem sua vez) ----------
  /** @param {'mimic' | 'draw'} type */
  startPerform(type) {
    const queue = this.deps.randomness.shuffle(this.onlineIds());
    const items = this.deps.bank.pickPerform(type, queue.length, this.used);
    items.forEach((q) => this.used.add(q.id));
    this.current = { kind: 'perform', type, perf: { queue, idx: -1, items, turn: null } };
    this.perfNext();
  }

  perfNext() {
    const r = this.current;
    if (r?.kind !== 'perform') return this.scoreboard();
    const pf = r.perf;
    pf.idx++;
    while (pf.idx < pf.queue.length && !this.players.get(pf.queue[pf.idx])?.online) pf.idx++;
    if (pf.idx >= pf.queue.length || !pf.items.length) return this.scoreboard();
    pf.turn = {
      id: ++this.turnCounter,
      performer: pf.queue[pf.idx],
      item: pf.items[pf.idx % pf.items.length],
      log: [],              // todos os palpites
      solved: {},           // quem acertou
      drawing: new Drawing(),
      points: 0,            // pontos de quem está na vez
      hintsShown: 0,        // dicas já reveladas
      aborted: false,
      offTimer: null,
    };
    this.setPhase('turn_prep', PHASE_DURATIONS.turnPrep, () => this.perfStart());
  }

  perfStart() {
    const turn = this.currentTurn();
    const r = this.current;
    if (!turn || r?.kind !== 'perform') return;
    if (turn.aborted) return this.perfEnd();
    turn.offTimer = null; // timers da fase anterior já foram limpos
    this.setPhase('turn', this.settings.times[r.type] * 1000, () => this.perfEnd());
    this.checkEarlyEnd();
  }

  /**
   * Quem está na vez começa (fim da preparação) ou encerra a vez.
   * @param {string} pid
   * @param {unknown} cmd
   */
  perform(pid, cmd) {
    const turn = this.currentTurn();
    if (!turn || pid !== turn.performer) return;
    if ((cmd === 'start' && this.phase === 'turn_prep') || (cmd === 'stop' && this.phase === 'turn')) this.finishPhase();
  }

  /**
   * @param {string} pid
   * @param {unknown} rawText
   * @returns {{ result: GuessVerdict } | void}
   */
  guess(pid, rawText) {
    const turn = this.currentTurn();
    const r = this.current;
    if (this.phase !== 'turn' || !turn || r?.kind !== 'perform') return;
    if (pid === turn.performer) return;
    if (turn.solved[pid]) return { result: 'exact' };
    const text = String(rawText ?? '').trim().slice(0, 60);
    if (!text) return;
    if (turn.log.filter((g) => g.pid === pid).length >= 60) return;
    const result = this.deps.judge.judgeGuess(text, turn.item.text);
    turn.log.push({ pid, text, result });
    if (result === 'exact') {
      // Pontua na hora: o primeiro a acertar ganha bônus; quem está imitando/desenhando ganha por acerto.
      const order = Object.keys(turn.solved).length;
      const f = HINT_DISCOUNT ** turn.hintsShown; // 0 dicas = 100%, 1 dica = 50%, 2 dicas = 25%…
      // Bônus de primeiro a acertar só vale sem dicas (1 dica = 50, 2 dicas = 25…).
      const delta = Math.round(POINTS.correct * f) + (order === 0 && turn.hintsShown === 0 ? POINTS.fast : 0);
      turn.solved[pid] = { delta, order, hints: turn.hintsShown };
      const p = this.players.get(pid);
      if (p) {
        p.score += delta;
        p.stats.correct++;
        if (order === 0) p.stats.fast++;
      }
      const perf = this.players.get(turn.performer);
      if (perf) {
        const pd = Math.round(POINTS.performer * f);
        perf.score += pd;
        turn.points += pd;
        perf.stats[r.type === 'draw' ? 'drawn' : 'acted']++;
      }
    }
    this.checkEarlyEnd();
    this.broadcast();
    return { result };
  }

  /**
   * Quem imita/desenha revela a próxima dica cadastrada. Cada dica reduz os pontos pela metade.
   * @param {string} pid
   */
  giveHint(pid) {
    const turn = this.currentTurn();
    if (this.phase !== 'turn' || !turn || pid !== turn.performer) return;
    if (turn.hintsShown >= turn.item.hints.length) throw new PublicError(this.deps.translations.t('Não há mais dicas para esta palavra'));
    turn.hintsShown++;
    this.broadcast();
  }

  perfEnd() {
    const turn = this.currentTurn();
    if (!turn) return this.scoreboard();
    /** @type {Record<string, GuesserResult | PerformerResult>} */
    const results = {};
    for (const p of this.players.values()) {
      if (p.id === turn.performer) continue;
      const s = turn.solved[p.id];
      results[p.id] = { ok: !!s, delta: s ? s.delta : 0, first: !!s && s.order === 0 && !s.hints, guesses: turn.log.filter((g) => g.pid === p.id).map((g) => g.text).slice(-3) };
    }
    results[turn.performer] = { performer: true, delta: turn.points, count: Object.keys(turn.solved).length };
    this.turnOutcome = { results, aborted: turn.aborted };
    this.setPhase('turn_result', PHASE_DURATIONS.turnResult, () => this.perfNext());
  }

  // ---------- desenho ----------
  /**
   * Traço de quem desenha: confere e repassa para os outros.
   * @param {string} pid
   * @param {Record<string, unknown>} op
   */
  drawOp(pid, op) {
    const turn = this.currentTurn();
    if (this.phase !== 'turn' || !turn || this.current?.type !== 'draw' || pid !== turn.performer) return;
    const out = turn.drawing.apply(op);
    if (!out) return;
    for (const id of this.order) if (id !== pid) this.deps.listener.sendDrawing(id, { turn: turn.id, ...out });
  }

  /** Desenho completo da vez (para quem chegou no meio ou recarregou a página). */
  drawSync() {
    const turn = this.currentTurn();
    if (!turn || this.current?.type !== 'draw') return { turn: null, strokes: [] };
    return { turn: turn.id, strokes: turn.drawing.strokes };
  }

  // ---------- final ----------
  grantAwards() {
    this.awardList = this.deps.awards.grant([...this.players.values()]);
    this.setPhase('awards', PHASE_DURATIONS.awards, () => this.setPhase('final'));
  }

  /** @param {string} pid */
  again(pid) {
    if (pid !== this.hostId || this.phase !== 'final') return;
    for (const p of [...this.players.values()]) {
      if (!p.online) { this.removePlayer(p.id); continue; }
      p.ready = false;
      p.score = 0;
      p.stats = newStats();
    }
    if (this.destroyed) return;
    this.round = 0;
    this.current = null;
    this.endedByHost = false;
    this.setPhase('lobby');
  }
}
