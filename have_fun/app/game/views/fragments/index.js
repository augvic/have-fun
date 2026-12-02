// @ts-check
import { CATEGORIES } from '../../../../rules/index.js';

/** @typedef {import('../../../../rules/index.js').Category} Category */
/** @typedef {import('../../../../entities/match_state/index.js').TurnView} TurnView */
/** @typedef {import('../../../../entities/match_state/index.js').AnswerValue} AnswerValue */
/** @typedef {import('../../../../translations/index.js').Translations} Translations */
/** @typedef {import('../../game_state/index.js').GameState} GameState */
/** @typedef {import('../../sound/index.js').Sound} Sound */
/** @typedef {import('../../match_estimate/index.js').MatchEstimate} MatchEstimate */
/** @typedef {{ short: string, label: string, emoji: string, desc: string }} CategoryInfo */
/** Uma linha de ranking: posição (número ou emoji), texto embaixo do nome e pontos ganhos. @typedef {{ pid: string, pos?: string | number, sub?: string, delta?: number }} RankEntry */

/** Letras das alternativas. */
export const LETTERS = 'ABCDEF';

/** Pedaços de HTML usados por várias telas do jogo. */
export class Fragments {
  /**
   * @param {Translations} tr
   * @param {GameState} state
   * @param {Sound} sound
   * @param {MatchEstimate} estimate
   */
  constructor(tr, state, sound, estimate) {
    this.tr = tr;
    this.state = state;
    this.sound = sound;
    this.estimateCalc = estimate;
    const { t } = tr;
    /** @type {Record<Category, CategoryInfo>} */
    this.categories = {
      multiple: { short: t('Múltipla'), label: t('Múltipla escolha'), emoji: '🔤', desc: t('Escolha a alternativa certa!') },
      complete: { short: t('Completar'), label: t('Complete a frase'), emoji: '✍️', desc: t('Preencha as lacunas do texto.') },
      mimic: { short: t('Imitação'), label: t('Imitação'), emoji: '🎭', desc: t('Cada um imita algo em segredo e os outros adivinham!') },
      draw: { short: t('Desenho'), label: t('Desenho'), emoji: '🎨', desc: t('Cada um desenha algo em segredo e os outros adivinham!') },
    };
  }

  /**
   * Escapa texto para HTML.
   * @param {unknown} s
   */
  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => /** @type {Record<string, string>} */ ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  /** @param {number} d pontos ganhos/perdidos */
  delta(d) {
    return `<span class="delta ${d > 0 ? 'pos' : d < 0 ? 'neg' : 'zero'}">${d > 0 ? '+' : ''}${d}</span>`;
  }

  /** "🦊 Bia" de um jogador da partida. @param {string} id */
  playerName(id) {
    const p = this.state.player(id);
    return p ? `${this.esc(p.avatar)} ${this.esc(p.name)}` : '???';
  }

  themeButton() {
    const { t } = this.tr;
    return `<button class="theme-btn" data-theme-toggle title="${t('Alternar tema claro/escuro')}" aria-label="${t('Alternar tema')}"></button>`;
  }

  soundButton() {
    const { t } = this.tr;
    const muted = this.sound.muted;
    return `<button class="theme-btn sound-btn ${muted ? 'off' : ''}" data-sound-toggle title="${t('Ligar/desligar som')}" aria-label="${t('Ligar/desligar som')}" aria-pressed="${!muted}"></button>`;
  }

  /** Logo, título e botões de som/tema do topo das telas fora da partida. @param {string} inner */
  hero(inner) {
    return `<header class="hero">${this.soundButton()}${this.themeButton()}<h1><img class="logo" src="/logo.svg" alt="" width="64" height="64"><span>Have Fun</span></h1>${inner}</header>`;
  }

  /**
   * Bolinhas com o avatar de cada jogador (acesas = já fez algo).
   * @param {(id: string) => boolean} isOn
   * @param {string[]} [ids]
   */
  avatarsRow(isOn, ids) {
    const list = (ids || this.state.match?.players.map((p) => p.id) || []).map((id) => this.state.player(id)).filter((p) => !!p);
    return `<div class="avs-row">${list.map((p) => `<div class="av-dot ${isOn(p.id) ? 'on' : ''}" data-key="${this.esc(p.id)}" style="--c:${p.color}" title="${this.esc(p.name)}">${this.esc(p.avatar)}</div>`).join('')}</div>`;
  }

  /** @param {Category} type */
  typeBadges(type) {
    const c = this.categories[type];
    return `<div class="badges">
    <span class="badge">${c.emoji} ${c.label}</span>
  </div>`;
  }

  /**
   * Resposta de um jogador, para mostrar.
   * @param {{ type: 'multiple' | 'complete', options?: string[] }} q
   * @param {AnswerValue | null} a
   */
  formatAnswer(q, a) {
    if (a == null) return this.tr.t('— sem resposta —');
    if (typeof a === 'number') return `${LETTERS[a]}) ${this.esc(q.options?.[a])}`;
    return a.map((x) => this.esc(x || '…')).join(' / ');
  }

  /**
   * @param {RankEntry[]} entries
   * @param {boolean} [flip] linhas deslizam ao mudar de posição
   */
  rankList(entries, flip = false) {
    const me = this.state.match?.me;
    return `<div class="plist" ${flip ? 'data-flip' : ''}>${entries.map((e, i) => {
      const p = this.state.player(e.pid) || { avatar: '❔', name: '???' };
      return `<div class="prow ${e.pid === me ? 'me' : ''}" data-key="${this.esc(e.pid)}" style="--i:${i}">
        <div class="pos-num">${e.pos ?? i + 1}</div><div class="e">${this.esc(p.avatar)}</div>
        <div class="grow"><div class="nm">${this.esc(p.name)}</div>${e.sub ? `<div class="sub">${e.sub}</div>` : ''}</div>
        ${e.delta != null ? this.delta(e.delta) : ''}
      </div>`;
    }).join('')}</div>`;
  }

  /** Molde da resposta: um quadradinho por letra. @param {string} pattern */
  pattern(pattern) {
    return `<div class="pattern">${pattern.split(' ').map((w) => `<span class="pw">${[...w].map((ch, i) => (ch === '_' ? `<span class="lt" style="--i:${i}"></span>` : `<span class="pc">${this.esc(ch)}</span>`)).join('')}</span>`).join('')}</div>`;
  }

  /** Dicas reveladas (todos veem). @param {TurnView} v */
  hintsBlock(v) {
    const { t } = this.tr;
    return `<div class="hints">
      ${v.hints.map((h, i) => `<div class="hint-card" data-key="h${i}"><span class="hint-n">💡 ${t('Dica {n}', { n: i + 1 })}</span><span>${this.esc(h)}</span></div>`).join('')}
    </div>`;
  }

  /** Quanto vale um acerto agora. @param {TurnView} v */
  worthBadge(v) {
    return `<div class="worth"><span class="badge worth-badge ${v.hints.length ? 'cut' : ''}"><span class="bump" data-noout data-key="w${v.worth}">${this.tr.t('Acerto vale {n} pts', { n: v.worth })}</span></span></div>`;
  }

  /**
   * Painel de dicas de quem imita/desenha: o que já foi revelado e o botão para dar a próxima.
   * @param {TurnView} v
   * @param {boolean} prep preparação (antes de começar)
   */
  performerHints(v, prep) {
    const { t } = this.tr;
    const all = v.allHints || [];
    if (!all.length) return `<p class="muted small">${t('Esta palavra não tem dicas cadastradas.')}</p>`;
    const shown = prep ? 0 : v.hints.length;
    const left = all.length - shown;
    const nextWorth = Math.round(v.worth / 2);
    const list = `<ol class="ph-list">${all.map((h, i) => `<li class="${i < shown ? 'shown' : ''}" data-key="ph${i}-${i < shown}">${this.esc(h)}${i < shown ? ` <span class="ph-tag">${t('revelada')}</span>` : ''}</li>`).join('')}</ol>`;
    if (prep) {
      return `<div class="perf-hints">
        <div class="ph-title">💡 ${t('Dicas que você poderá dar')}</div>${list}
        <p class="muted small">${t('Durante a vez, se ninguém estiver acertando, use “Dar dica”. Cada dica deixa o acerto valendo a metade.')}</p>
      </div>`;
    }
    return `<div class="perf-hints">
      <div class="ph-head">
        <span class="ph-title">💡 ${t('Dicas')} <span class="muted small">${shown}/${all.length}</span></span>
        ${left ? `<button class="btn sm yellow" data-act="hint" data-key="hb">${t('Dar dica · acerto vale {n}', { n: nextWorth })}</button>` : `<span class="muted small" data-key="nohints">${t('todas dadas')}</span>`}
      </div>
      ${list}
    </div>`;
  }

  /**
   * Botões de ligar/desligar categorias (modal de criar e sala de espera).
   * @param {readonly Category[]} active
   * @param {string | null} act ação ao clicar; sem ação (quem não é dono) aparecem só para leitura
   */
  categoryPills(active, act) {
    return `<div class="cat-pills">${CATEGORIES.map((k) => {
      const on = active.includes(k), c = this.categories[k];
      return act
        ? `<button class="cat-pill ${on ? 'on' : ''}" data-act="${act}" data-arg="${k}" aria-pressed="${on}">${c.emoji} ${c.short}</button>`
        : `<span class="cat-pill ${on ? 'on' : ''} readonly">${c.emoji} ${c.short}</span>`;
    }).join('')}</div>`;
  }

  /**
   * Número com botões − / + (sem teclado no celular).
   * @param {{ key: string, label: string, value: number, min: number, max: number, step: number, suffix: string, act: string, off?: boolean, readOnly?: boolean, lessLabel?: string, moreLabel?: string }} o
   */
  stepper(o) {
    const { t } = this.tr;
    return `<div class="time-chip ${o.off ? 'off' : ''}">
      <span class="tc-label">${o.label}</span>
      <span class="tc-ctrl">
        ${o.readOnly ? '' : `<button class="btn sm purple"  data-act="${o.act}" data-arg="${o.key}:${-o.step}" ${o.off || o.value <= o.min ? 'disabled' : ''} aria-label="${o.lessLabel || t('Diminuir')}">−</button>`}
        <b class="bump" data-noout data-key="${o.key}${o.value}">${o.value}${o.suffix}</b>
        ${o.readOnly ? '' : `<button class="btn sm purple"  data-act="${o.act}" data-arg="${o.key}:${o.step}" ${o.off || o.value >= o.max ? 'disabled' : ''} aria-label="${o.moreLabel || t('Aumentar')}">+</button>`}
      </span>
    </div>`;
  }

  /**
   * Duração estimada da partida.
   * @param {number} players
   * @param {number} rounds
   * @param {Record<Category, number>} times
   * @param {readonly Category[]} categories
   */
  estimate(players, rounds, times, categories) {
    const { t, n } = this.tr;
    const txt = this.estimateCalc.format(this.estimateCalc.seconds(players, rounds, times, categories));
    return `<div class="estimate"><span class="est-icon">⏳</span><span>${t('Duração estimada:')} <b class="bump" data-noout data-key="est${txt}">≈ ${txt}</b></span><small>${t('com {n} jogadores', { n: players })} · ${n(rounds, '{n} rodada', '{n} rodadas')}</small></div>`;
  }
}
