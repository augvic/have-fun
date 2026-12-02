// @ts-check
import { SKIPPABLE_PHASES } from '../../../../rules/index.js';
import { Confetti } from './confetti/index.js';
import {
  AwardsPhase, CountdownPhase, FinalPhase, LobbyPhase, QuestionPhase, RevealPhase, RoundIntroPhase,
  ScoreboardPhase, TurnPhase, TurnPrepPhase, TurnResultPhase,
} from './phases/index.js';

/** @typedef {import('../../../../entities/match_state/index.js').MatchState} MatchState */
/** @typedef {import('../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../game_state/index.js').GameState} GameState */
/** @typedef {import('../../drawing_board/index.js').DrawingBoard} DrawingBoard */
/** @typedef {import('../fragments/index.js').Fragments} Fragments */

/**
 * A tela da partida: barra do topo (nome, rodada, cronômetro, pontos), a tela da fase atual,
 * a faixa de pontos de todos, o menu ⋮ e as confirmações.
 */
export class MatchScreen {
  /**
   * @param {Translations} tr
   * @param {GameState} state
   * @param {Fragments} fragments
   * @param {DrawingBoard} board
   * @param {(lanUrls: string[]) => string} joinAddress
   */
  constructor(tr, state, fragments, board, joinAddress) {
    this.tr = tr;
    this.state = state;
    this.fragments = fragments;
    this.confetti = new Confetti();
    this.phases = {
      lobby: new LobbyPhase(tr, state, fragments, joinAddress),
      countdown: new CountdownPhase(tr, state),
      roundIntro: new RoundIntroPhase(tr, fragments),
      question: new QuestionPhase(tr, fragments),
      reveal: new RevealPhase(tr, fragments),
      turnPrep: new TurnPrepPhase(tr, state, fragments),
      turn: new TurnPhase(tr, state, fragments, board),
      turnResult: new TurnResultPhase(tr, fragments),
      scoreboard: new ScoreboardPhase(tr, state, fragments),
      awards: new AwardsPhase(tr, fragments),
      final: new FinalPhase(tr, state, fragments),
    };
  }

  /** @param {MatchState} s */
  render(s) {
    const { t } = this.tr;
    const turnId = s.phase === 'turn_prep' || s.phase === 'turn' || s.phase === 'turn_result' ? s.view.turnId : '';
    const key = `${s.id}|${s.phase}|${s.round}|${turnId}`;
    if (key !== this.state.local.key) this.state.local = { key, scoreboardSince: 0 };
    const skip = this.state.isHost() && SKIPPABLE_PHASES.includes(s.phase) ? '<button class="btn sm ghost skip" data-act="skip" data-key="skip">' + t('Pular') + ' ⏭</button>' : '';
    const ui = this.state.ui;
    return `${this.topbar(s)}<div class="screen" data-key="${this.fragments.esc(key)}">${this.phase(s)}</div>${s.phase === 'lobby' ? '' : this.strip(s)}${skip}${ui.menu ? this.menu(s) : ''}${ui.confirm ? this.confirm(ui.confirm) : ''}${s.phase === 'final' ? this.confetti.layer(this.fragments.esc(s.id)) : ''}`;
  }

  /** A tela da fase atual. @param {MatchState} s */
  phase(s) {
    const p = this.phases;
    switch (s.phase) {
      case 'lobby': return p.lobby.render(s);
      case 'countdown': return p.countdown.render();
      case 'round_intro': return p.roundIntro.render(s.view, s.round);
      case 'question': return p.question.render(s.view);
      case 'reveal': return p.reveal.render(s.view, s);
      case 'turn_prep': return p.turnPrep.render(s.view);
      case 'turn': return p.turn.render(s.view);
      case 'turn_result': return p.turnResult.render(s.view, s);
      case 'scoreboard': return p.scoreboard.render(s.view, s);
      case 'awards': return p.awards.render(s.view, s);
      case 'final': return p.final.render(s.view, s);
      default: return '<div class="card">…</div>';
    }
  }

  /** @param {MatchState} s */
  topbar(s) {
    const { t } = this.tr;
    const f = this.fragments;
    const left = this.state.secondsLeft();
    const showTimer = left != null && s.phase !== 'countdown';
    const roundTxt = this.state.inLobby() ? t('Sala de espera')
      : s.phase === 'awards' || s.phase === 'final' ? t('Fim de jogo') : t('Rodada {n} de {total}', { n: Math.min(s.round, s.rounds), total: s.rounds });
    const me = this.state.me();
    return `<div class="topbar" data-key="top">
      <div class="tb-left"><b>${f.esc(s.name)}</b><span data-key="${f.esc(roundTxt)}" class="swap">${roundTxt}</span></div>
      ${showTimer ? `<div class="timer ${left <= 5 && (s.phase === 'question' || s.phase === 'turn') ? 'urgent' : ''}" data-key="timer"><span class="tick" data-noout data-key="t${left}">${left}</span></div>` : ''}
      ${f.soundButton()}${f.themeButton()}
      <div class="tb-me">${f.esc(me?.avatar)} <span class="bump" data-noout data-key="s${me?.score ?? 0}">${me?.score ?? 0}</span></div>
      <button class="menu-btn ${this.state.ui.menu ? 'open' : ''}" data-act="menu" aria-label="${t('Opções da partida')}" aria-expanded="${this.state.ui.menu}">⋮</button>
    </div>`;
  }

  /** Faixa com os pontos de todos, em ordem. @param {MatchState} s */
  strip(s) {
    const f = this.fragments;
    const ps = [...s.players].sort((a, b) => b.score - a.score);
    return `<div class="strip" data-key="strip" data-flip>${ps.map((p) => `<div class="sp ${p.id === s.me ? 'me' : ''} ${p.online ? '' : 'off'}" data-key="${f.esc(p.id)}" style="--c:${p.color}"><span class="e">${f.esc(p.avatar)}</span><span class="sp-name">${f.esc(p.name)}</span> <b class="bump" data-noout data-key="s${p.score}">${p.score}</b></div>`).join('')}</div>`;
  }

  /** Menu ⋮: sair, e (para o dono) encerrar. @param {MatchState} s */
  menu(s) {
    const { t } = this.tr;
    return `<div class="match-menu" data-key="menu" role="menu">
      <button class="menu-item" data-act="askLeave" role="menuitem">🚪 ${t('Sair da partida')}</button>
      ${this.state.isHost() && s.phase !== 'final' ? `<button class="menu-item danger" data-act="askEnd" role="menuitem">⏹ ${this.state.inLobby() ? t('Encerrar sala') : t('Encerrar partida')}</button>` : ''}
    </div>`;
  }

  /** @param {'leave' | 'end'} kind */
  confirm(kind) {
    const { t } = this.tr;
    const end = kind === 'end', lobby = this.state.inLobby();
    const title = end ? (lobby ? t('Encerrar a sala?') : t('Encerrar a partida?')) : t('Sair da partida?');
    const text = end
      ? (lobby ? t('A sala será fechada e todos voltarão para a lista de partidas.') : t('O jogo termina agora para todos e o resultado final é mostrado com os pontos atuais.'))
      : t('O jogo continua para os outros, mas você perde seus pontos e não pode voltar para esta partida.');
    return `<div class="modal-backdrop" data-key="confirm-${kind}">
      <div class="modal card confirm" role="alertdialog" aria-modal="true" aria-labelledby="cTitle">
        <button class="modal-x" data-act="closeModal" aria-label="${t('Fechar')}">✕</button>
        <div class="confirm-emoji">${end ? '⏹' : '🚪'}</div>
        <h2 id="cTitle">${title}</h2>
        <p class="muted">${text}</p>
        <div class="modal-actions">
          <button class="btn gray" data-act="closeModal">${t('Cancelar')}</button>
          <button class="btn red" data-act="confirmYes">${end ? t('Encerrar') : t('Sair')}</button>
        </div>
      </div>
    </div>`;
  }
}
