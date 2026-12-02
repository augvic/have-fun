// @ts-check
// Estado de uma partida como cada jogador o vê (o servidor personaliza para cada um: só quem
// imita/desenha recebe a palavra secreta, cada um recebe só os próprios palpites…).

/** @typedef {import('../../rules/index.js').Category} Category */
/** @typedef {import('../../rules/index.js').TimeLimit} TimeLimit */

/** @typedef {{ id: string, name: string, avatar: string, color: string, score: number, ready: boolean, online: boolean }} PlayerSummary */
/**
 * @typedef {{
 *   maxPlayers: number, rounds: number, times: Record<Category, number>,
 *   limits: Readonly<Record<Category, TimeLimit>>, categories: Category[],
 * }} MatchSettings
 */
/** Resposta de pergunta: índice da alternativa (múltipla) ou um texto por lacuna (completar). @typedef {number | string[]} AnswerValue */
/** Palpite de imitação/desenho: igual, perto, ou nem perto. @typedef {'exact' | 'close' | null} GuessVerdict */
/** @typedef {{ pid: string, text: string, result: GuessVerdict }} Guess */
/** Quem acertou na vez: pontos, ordem de acerto (0 = primeiro) e dicas já dadas. @typedef {{ delta: number, order: number, hints: number }} Solve */

/** @typedef {{ type: Category }} RoundIntroView */
/**
 * @typedef {{
 *   type: 'multiple' | 'complete', text: string, options?: string[], blanks: number,
 *   myAnswer: AnswerValue | null, answered: string[],
 * }} QuestionView
 */
/** @typedef {{ answer: AnswerValue | null, ok: boolean, delta: number, fast: boolean }} QuestionResult */
/**
 * @typedef {{
 *   q: { type: 'multiple' | 'complete', text: string, options?: string[], correct?: number, blanks?: string[][] },
 *   results: Record<string, QuestionResult>,
 * }} RevealView
 */
/**
 * Vez de imitar/desenhar (preparação e a vez em si). Os campos opcionais dependem de quem vê:
 * quem está na vez recebe `item`, `allHints` e `log`; os outros recebem `myGuesses` e `mySolved`.
 * @typedef {{
 *   type: Category, turnId: number, performer: string, turn: number, total: number, isPerformer: boolean,
 *   pattern: string, solved: string[], hints: string[], hintsTotal: number, worth: number,
 *   item?: string, allHints?: string[], log?: Guess[],
 *   myGuesses?: { text: string, result: GuessVerdict }[], mySolved?: Solve | null,
 * }} TurnView
 */
/** @typedef {{ ok: boolean, delta: number, first: boolean, guesses: string[] }} GuesserResult */
/** @typedef {{ performer: true, delta: number, count: number }} PerformerResult */
/**
 * @typedef {{
 *   type: Category, turnId: number, performer: string, item: string, hints: string[],
 *   results: Record<string, GuesserResult | PerformerResult>, aborted: boolean, turn: number, total: number,
 * }} TurnResultView
 */
/** @typedef {{ deltas: Record<string, number> }} ScoreboardView */
/** @typedef {{ title: string, emoji: string, desc: string, winners: string[], value: number, bonus: number }} Award */
/** @typedef {{ list: Award[] }} AwardsView */
/** @typedef {{ ended: boolean }} FinalView */
/** @typedef {Record<string, never>} EmptyView */

/**
 * @typedef {{
 *   id: string, name: string, hostId: string, me: string, settings: MatchSettings,
 *   endsAt: number | null, serverNow: number, round: number, rounds: number,
 *   pts: { correct: number, fast: number, performer: number, award: number },
 *   players: PlayerSummary[],
 * }} MatchStateBase
 */
/**
 * @typedef {MatchStateBase & (
 *   { phase: 'lobby' | 'countdown', view: EmptyView }
 *   | { phase: 'round_intro', view: RoundIntroView }
 *   | { phase: 'question', view: QuestionView }
 *   | { phase: 'reveal', view: RevealView }
 *   | { phase: 'turn_prep' | 'turn', view: TurnView }
 *   | { phase: 'turn_result', view: TurnResultView }
 *   | { phase: 'scoreboard', view: ScoreboardView }
 *   | { phase: 'awards', view: AwardsView }
 *   | { phase: 'final', view: FinalView }
 * )} MatchState
 */

export {};
