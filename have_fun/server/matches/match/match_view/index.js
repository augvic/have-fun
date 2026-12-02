// @ts-check
import { ANSWER_TIMES, HINT_DISCOUNT, POINTS } from '../../../../rules/index.js';

/** @typedef {import('../index.js').Match} Match */
/** @typedef {import('../../../../entities/match_state/index.js').MatchState} MatchState */
/** @typedef {import('../../../../entities/match_state/index.js').MatchStateBase} MatchStateBase */
/** @typedef {import('../../../../entities/match_state/index.js').TurnView} TurnView */
/** @typedef {import('../../../answer_judge/index.js').AnswerJudge} AnswerJudge */

/**
 * O estado da partida como cada jogador o vê: só quem imita/desenha recebe a palavra secreta e
 * as dicas que ainda não foram dadas; cada um recebe só os próprios palpites.
 */
export class MatchView {
  /** @param {AnswerJudge} judge */
  constructor(judge) {
    this.judge = judge;
  }

  /**
   * @param {Match} match
   * @param {string} pid
   * @returns {MatchState}
   */
  build(match, pid) {
    const s = match.settings;
    /** @type {MatchStateBase} */
    const base = {
      id: match.id, name: match.name, hostId: match.hostId, me: pid,
      settings: { maxPlayers: s.maxPlayers, rounds: s.rounds, times: { ...s.times }, limits: ANSWER_TIMES, categories: [...s.categories] },
      endsAt: match.endsAt, serverNow: Date.now(),
      round: match.round, rounds: s.rounds,
      pts: POINTS,
      players: match.order.flatMap((id) => {
        const p = match.players.get(id);
        return p ? [{ id, name: p.name, avatar: p.avatar, color: p.color, score: p.score, ready: p.ready, online: p.online }] : [];
      }),
    };
    const r = match.current;
    switch (match.phase) {
      case 'round_intro':
        if (r) return { ...base, phase: 'round_intro', view: { type: r.type } };
        break;
      case 'question':
        if (r?.kind === 'question') {
          const q = r.q;
          return {
            ...base, phase: 'question', view: {
              type: q.type, text: q.text,
              options: q.type === 'multiple' ? q.options : undefined,
              blanks: q.type === 'complete' ? q.blanks.length : 0,
              myAnswer: r.answers[pid]?.value ?? null,
              answered: Object.keys(r.answers),
            },
          };
        }
        break;
      case 'reveal':
        if (r?.kind === 'question') {
          const q = r.q;
          const shown = q.type === 'multiple'
            ? { type: q.type, text: q.text, options: q.options, correct: q.correct }
            : { type: q.type, text: q.text, blanks: q.blanks };
          return { ...base, phase: 'reveal', view: { q: shown, results: match.questionResults } };
        }
        break;
      case 'turn_prep': case 'turn': {
        const turn = match.currentTurn();
        if (r?.kind === 'perform' && turn) {
          const isPerformer = pid === turn.performer;
          /** @type {TurnView} */
          const v = {
            type: r.type, turnId: turn.id, performer: turn.performer, turn: r.perf.idx + 1, total: r.perf.queue.length, isPerformer,
            pattern: this.judge.pattern(turn.item.text), solved: Object.keys(turn.solved),
            hints: turn.item.hints.slice(0, turn.hintsShown), hintsTotal: turn.item.hints.length,
            worth: Math.round(POINTS.correct * HINT_DISCOUNT ** turn.hintsShown),
          };
          if (isPerformer) {
            v.item = turn.item.text;
            v.allHints = turn.item.hints;
            v.log = turn.log;
          } else {
            v.myGuesses = turn.log.filter((g) => g.pid === pid).map((g) => ({ text: g.text, result: g.result }));
            v.mySolved = turn.solved[pid] || null;
          }
          return { ...base, phase: match.phase, view: v };
        }
        break;
      }
      case 'turn_result': {
        const turn = match.currentTurn();
        if (r?.kind === 'perform' && turn) {
          return {
            ...base, phase: 'turn_result', view: {
              type: r.type, turnId: turn.id, performer: turn.performer, item: turn.item.text,
              hints: turn.item.hints.slice(0, turn.hintsShown),
              results: match.turnOutcome.results, aborted: match.turnOutcome.aborted,
              turn: r.perf.idx + 1, total: r.perf.queue.length,
            },
          };
        }
        break;
      }
      case 'scoreboard': return { ...base, phase: 'scoreboard', view: { deltas: match.deltas } };
      case 'awards': return { ...base, phase: 'awards', view: { list: match.awardList } };
      case 'final': return { ...base, phase: 'final', view: { ended: match.endedByHost } };
      case 'lobby': case 'countdown': return { ...base, phase: match.phase, view: {} };
    }
    // Estado incoerente (não deveria acontecer): mostra a sala de espera.
    return { ...base, phase: 'lobby', view: {} };
  }
}
