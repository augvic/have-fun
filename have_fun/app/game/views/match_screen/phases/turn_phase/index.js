// @ts-check
import { ERASER, PALETTE, SIZES } from '../../../../drawing_board/index.js';

/** @typedef {import('../../../../../../entities/match_state/index.js').TurnView} TurnView */
/** @typedef {import('../../../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../../../game_state/index.js').GameState} GameState */
/** @typedef {import('../../../../drawing_board/index.js').DrawingBoard} DrawingBoard */
/** @typedef {import('../../../fragments/index.js').Fragments} Fragments */

/**
 * A vez de imitar/desenhar. Quem está na vez vê a palavra, as ferramentas de desenho, as dicas
 * e os palpites chegando; os outros assistem e mandam palpites.
 */
export class TurnPhase {
  /**
   * @param {Translations} tr
   * @param {GameState} state
   * @param {Fragments} fragments
   * @param {DrawingBoard} board
   */
  constructor(tr, state, fragments, board) {
    this.tr = tr;
    this.state = state;
    this.fragments = fragments;
    this.board = board;
  }

  /** @param {TurnView} v */
  render(v) {
    const { t } = this.tr;
    const f = this.fragments;
    const performer = this.state.player(v.performer);
    const name = f.esc(performer?.name);
    const canvas = v.type === 'draw' ? `<canvas class="board ${v.isPerformer ? 'mine' : ''}" id="board" data-live data-key="board${v.turnId}" data-turn="${v.turnId}" ${v.isPerformer ? 'data-perf' : ''}></canvas>` : '';
    const solvedRow = `<div class="solved-row"><span class="muted small">${t('Já acertaram:')}</span>${v.solved.length ? f.avatarsRow(() => true, v.solved) : `<span class="muted small" data-noout> ${t('ninguém ainda')}</span>`}</div>`;

    if (v.isPerformer) return this.performer(v, canvas, solvedRow);

    const mine = v.myGuesses || [];
    const last = mine[mine.length - 1];
    const solved = v.mySolved;
    let status = '';
    if (solved) status = `<div class="result-banner ok pop-in" data-key="solved">✅ ${t('Você acertou!')} ${f.delta(solved.delta)}${solved.order === 0 && !solved.hints ? `<small>⚡ ${t('Primeiro a acertar! Bônus incluído.')}</small>` : ''}${solved.hints ? `<small>💡 ${this.tr.n(solved.hints, 'Com {n} dica', 'Com {n} dicas')}</small>` : ''}</div>`;
    else if (last?.result === 'close') status = `<div class="close-banner" data-key="close${mine.length}">🔥 ${t('Você está perto!')} <small>${t('“{text}” quase… capriche!', { text: f.esc(last.text) })}</small></div>`;
    else if (last) status = `<div class="miss-banner" data-key="miss${mine.length}">❌ ${t('“{text}” não é…', { text: f.esc(last.text) })}</div>`;

    return `<div class="card center">${f.typeBadges(v.type)}
        ${v.type === 'draw' ? `<p class="muted small">${t('{name} está desenhando…', { name: f.playerName(v.performer) })}</p>` : `<div class="huge float watch-av">${f.esc(performer?.avatar)}</div><h2>${t('Assista {name}!', { name })}</h2>`}
        ${canvas}
        ${f.pattern(v.pattern)}
        ${solved ? '' : `<div class="guess-row" data-key="guessrow"><input id="guess" maxlength="60" placeholder="${t('Escreva a resposta exata…')}" autocomplete="off" autocapitalize="off" enterkeyhint="send" data-enter="guess"><button class="btn green" data-act="guess">${t('Enviar')}</button></div>`}
        ${status}
        ${solved ? '' : f.worthBadge(v)}
        ${f.hintsBlock(v)}
        ${mine.length ? `<div class="chips">${mine.map((g, i) => `<span class="chip ${g.result || ''}" data-key="c${i}">${f.esc(g.text)}${g.result === 'close' ? ' 🔥' : g.result === 'exact' ? ' ✅' : ''}</span>`).join('')}</div>` : ''}
        ${solvedRow}
      </div>`;
  }

  /**
   * Visão de quem está na vez.
   * @param {TurnView} v
   * @param {string} canvas
   * @param {string} solvedRow
   */
  performer(v, canvas, solvedRow) {
    const { t } = this.tr;
    const f = this.fragments, board = this.board;
    const tools = v.type === 'draw' ? `<div class="tools">
          <div class="swatches">${PALETTE.map((c) => `<button class="sw ${board.color === c ? 'sel' : ''}" style="--c:${c}" data-act="color" data-arg="${c}" aria-label="${t('Cor')}"></button>`).join('')}
            <button class="sw eraser ${board.color === ERASER ? 'sel' : ''}" data-act="color" data-arg="${ERASER}" title="${t('Borracha')}" aria-label="${t('Borracha')}">🧽</button></div>
          <div class="tool-row">
            ${SIZES.map((z, i) => `<button class="size-dot ${board.size === z.s ? 'sel' : ''}" data-act="size" data-arg="${z.s}" title="${t(z.label)}" aria-label="${t('Traço {s}', { s: t(z.label).toLowerCase() })}"><i style="--d:${6 + i * 6}px"></i></button>`).join('')}
            <span class="tool-sep"></span>
            <button class="tool-btn" data-act="undo" title="${t('Desfazer')}">↩<span>${t('Desfazer')}</span></button>
            <button class="tool-btn danger" data-act="clearBoard" title="${t('Limpar')}">🗑<span>${t('Limpar')}</span></button>
          </div>
        </div>` : '';
    const log = v.log || [];
    const feed = [...log].reverse().slice(0, 8);
    // No celular, a vez de desenhar vira "tela cheia" (.draw-stage) para sobrar espaço para o dedo.
    const left = this.state.secondsLeft();
    return `<div class="card center ${v.type === 'draw' ? 'draw-stage' : ''}">${f.typeBadges(v.type)}
          <div class="perf-top">
            <div class="secret small-secret"><div class="lbl">${v.type === 'draw' ? t('Desenhe') : t('Imite')}:</div><div class="item">${f.esc(v.item)}</div>${v.type === 'draw' && left != null ? `<span class="stage-timer ${left <= 5 ? 'urgent' : ''}">⏱ ${left}s</span>` : ''}</div>
            <button class="btn sm red stop-btn" data-act="perform" data-arg="stop">⏹ ${t('Encerrar')}</button>
          </div>
          <div class="ticker" aria-live="polite" data-flip>${feed.length ? feed.slice(0, 3).map((g, i) => `<span class="tk ${g.result || ''}" data-key="t${log.length - i}">${f.esc(this.state.player(g.pid)?.avatar)} ${f.esc(g.text)}${g.result === 'exact' ? ' ✅' : g.result === 'close' ? ' 🔥' : ''}</span>`).join('') : `<span class="muted small" data-key="tnone" data-noout>${t('Os palpites aparecem aqui…')}</span>`}</div>
          ${v.type === 'draw' ? `<div class="stage-board">${canvas}</div>` : ''}${tools}
          ${f.performerHints(v, false)}
          ${solvedRow}
          <div class="feed-title">${t('Palpites')}</div>
          <div class="feed">${feed.length ? feed.map((g, i) => `<div class="g ${g.result || ''}" data-key="g${log.length - i}">${f.playerName(g.pid)}: <b>${f.esc(g.text)}</b> ${g.result === 'exact' ? '✅' : g.result === 'close' ? '🔥' : ''}</div>`).join('') : `<p class="muted" data-key="none">${t('Nenhum palpite ainda…')}</p>`}</div>
        </div>`;
  }
}
