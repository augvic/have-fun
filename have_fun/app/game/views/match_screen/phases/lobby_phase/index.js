// @ts-check
import { CATEGORIES, TIME_STEP } from '../../../../../../rules/index.js';

/** @typedef {import('../../../../../../entities/match_state/index.js').MatchState} MatchState */
/** @typedef {import('../../../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../../../game_state/index.js').GameState} GameState */
/** @typedef {import('../../../fragments/index.js').Fragments} Fragments */

/** Sala de espera: quem chegou, quem está pronto e (para o dono) as configurações. */
export class LobbyPhase {
  /**
   * @param {Translations} tr
   * @param {GameState} state
   * @param {Fragments} fragments
   * @param {(addr: string[]) => string} joinAddress endereço para convidar
   */
  constructor(tr, state, fragments, joinAddress) {
    this.tr = tr;
    this.state = state;
    this.fragments = fragments;
    this.joinAddress = joinAddress;
  }

  /** @param {MatchState} s */
  render(s) {
    const { t, n } = this.tr;
    const f = this.fragments, st = s.settings, ps = s.players, me = this.state.me(), host = this.state.isHost();
    const slots = Math.max(0, st.maxPlayers - ps.length);
    return `<div class="card center">
        <h2>${t('Sala de espera')}</h2>
        <p class="muted small">${n(st.rounds, '{n} rodada', '{n} rodadas')}</p>
        <div class="player-grid" data-swap>
          ${ps.map((p) => `<div class="pcard ${p.ready ? 'ready' : ''} ${p.online ? '' : 'offline'}" data-key="${f.esc(p.id)}" style="--c:${p.color}">
            <div class="av">${f.esc(p.avatar)}</div><div class="nm">${f.esc(p.name)}${p.id === s.hostId ? ' 👑' : ''}</div>
            <div class="st swap" data-key="${p.online ? (p.ready ? 'r' : 'w') : 'o'}">${!p.online ? t('desconectado') : p.ready ? `✅ ${t('Pronto')}` : `⏳ ${t('Esperando')}`}</div></div>`).join('')}
          ${Array.from({ length: slots }, (_, i) => `<div class="pcard empty" data-key="slot${ps.length + i}"><div class="av">❔</div><div class="nm">${t('Vaga livre')}</div><div class="st">${t('aguardando…')}</div></div>`).join('')}
        </div>
        ${host ? `<div class="host-ctrl">${t('Nº de jogadores:')}
          <button class="btn sm purple" data-act="maxPlayers" data-arg="-1">−</button><b class="bump" data-noout data-key="mp${st.maxPlayers}">${st.maxPlayers}</b>
          <button class="btn sm purple" data-act="maxPlayers" data-arg="1">+</button></div>` : ''}
        <div class="times">
          <div class="times-title">🗂 ${t('Categorias')}</div>
          ${f.categoryPills(st.categories, host ? 'cat' : null)}
          <div class="times-title">⏱ ${t('Tempo por categoria')}</div>
          <div class="times-grid">${CATEGORIES.map((k) => f.stepper({
            act: 'time', key: k, label: `${f.categories[k].emoji} ${f.categories[k].short}`, value: st.times[k],
            min: st.limits[k].min, max: st.limits[k].max, step: TIME_STEP, suffix: 's',
            off: !st.categories.includes(k), readOnly: !host, lessLabel: t('Menos tempo'), moreLabel: t('Mais tempo'),
          })).join('')}</div>
          ${f.estimate(st.maxPlayers, st.rounds, st.times, st.categories)}
        </div>
        <p class="muted swap" data-key="${slots}">${slots > 0 ? n(slots, 'Esperando mais <b>{n}</b> jogador…', 'Esperando mais <b>{n}</b> jogadores…') : t('Todos chegaram! O jogo começa quando todos estiverem prontos.')}</p>
        <div class="ready-bar"><button class="btn big ${me?.ready ? 'gray' : 'green'}" data-act="ready">${me?.ready ? t('Cancelar pronto') : `✋ ${t('Estou pronto!')}`}</button></div>
        <p class="muted small">${t('Para entrar, os outros acessam')} <b>${f.esc(this.joinAddress(this.state.lanUrls))}</b></p>
        <button class="btn link" data-act="leave">${t('Sair da partida')}</button>
      </div>`;
  }
}
