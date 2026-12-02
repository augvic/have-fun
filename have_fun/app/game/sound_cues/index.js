// @ts-check

/** @typedef {import('../../../entities/match_state/index.js').MatchState} MatchState */
/** @typedef {import('../sound/index.js').Sound} Sound */
/** @typedef {import('../game_state/index.js').GameState} GameState */

/**
 * Decide qual som tocar: compara o estado anterior da partida com o novo (fase nova, alguém
 * entrou, acertou, deu dica…) e faz a contagem regressiva — "toc" no 3-2-1 antes de começar e
 * "tic" nos últimos 5 s de cada pergunta/vez.
 */
export class SoundCues {
  /**
   * @param {Sound} sound
   * @param {GameState} state
   */
  constructor(sound, state) {
    this.sound = sound;
    this.state = state;
    /** @type {{ base: string, left: number | null } | null} */
    this.lastTick = null;
  }

  start() {
    setInterval(() => this.tick(), 100);
  }

  /**
   * @param {MatchState | null} prev
   * @param {MatchState | null} next
   */
  changed(prev, next) {
    const play = (/** @type {import('../sound/index.js').SoundName} */ name) => this.sound.play(name);
    if (!next) { if (prev) play('leave'); return; }
    if (!prev || prev.id !== next.id) { play('join'); return; }
    const len = (/** @type {unknown[] | undefined | null} */ a) => (a ? a.length : 0);
    const newTurn = (next.phase === 'turn_prep' && prev.phase === 'turn_prep' && next.view.turnId !== prev.view.turnId);
    if (prev.phase !== next.phase || newTurn) {
      switch (next.phase) {
        case 'countdown': play('ready'); break;
        case 'round_intro': play('intro'); break;
        case 'question': case 'turn': play('go'); break;
        case 'reveal': {
          const r = next.view.results[next.me];
          play('reveal');
          setTimeout(() => play(r?.ok ? 'correct' : 'wrong'), 420);
          break;
        }
        case 'turn_prep': play(next.view.isPerformer ? 'myTurn' : 'intro'); break;
        case 'turn_result': {
          const r = next.view.results[next.me];
          const good = !!r && ('performer' in r ? r.count > 0 : r.ok);
          play(good ? 'correct' : 'reveal');
          break;
        }
        case 'scoreboard': play('score'); break;
        case 'awards': play('fanfare'); break;
        case 'final': play('fanfare'); setTimeout(() => play('pop'), 350); break;
      }
      return;
    }
    if (next.phase === 'lobby' && prev.phase === 'lobby') {
      const ready = (/** @type {MatchState} */ x) => x.players.filter((p) => p.ready).length;
      if (next.players.length > prev.players.length) play('join');
      else if (next.players.length < prev.players.length) play('leave');
      else if (ready(next) > ready(prev)) play('ready');
      else if (ready(next) < ready(prev)) play('miss');
    } else if (next.phase === 'question' && prev.phase === 'question') {
      if (prev.view.myAnswer == null && next.view.myAnswer != null) play('answer');
      else if (len(next.view.answered) > len(prev.view.answered)) play('click'); // outro jogador respondeu
    } else if (next.phase === 'turn' && prev.phase === 'turn' && next.view.turnId === prev.view.turnId) {
      const v = next.view, pv = prev.view;
      if (len(v.hints) > len(pv.hints)) play('hint');
      const mine = v.myGuesses || [];
      if (mine.length > len(pv.myGuesses)) {
        const res = mine[mine.length - 1].result;
        play(res === 'exact' ? 'correct' : res === 'close' ? 'close' : 'miss');
      } else if (len(v.solved) > len(pv.solved)) play(v.isPerformer ? 'correct' : 'solved');
    }
  }

  tick() {
    const m = this.state.match;
    if (!m) { this.lastTick = null; return; }
    const left = this.state.secondsLeft();
    const turnId = m.phase === 'turn_prep' || m.phase === 'turn' ? m.view.turnId : '';
    const base = `${m.id}|${m.phase}|${m.round}|${turnId}`;
    if (this.lastTick?.base === base && this.lastTick.left === left) return;
    const fresh = this.lastTick?.base !== base; // primeiro segundo da fase não toca
    this.lastTick = { base, left };
    if (fresh || !left) return;
    if (m.phase === 'countdown' && left <= 3) this.sound.play('tock');
    else if ((m.phase === 'question' || m.phase === 'turn') && left <= 5) this.sound.play('tick');
  }
}
