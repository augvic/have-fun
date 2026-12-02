// @ts-check
import { ANSWER_TIMES, CATEGORIES, MATCH_LIMITS } from '../../../rules/index.js';

/** @typedef {import('../../../rules/index.js').Category} Category */
/** @typedef {import('../../../entities/act_reply/index.js').ActReply} ActReply */
/** @typedef {import('../../../translations/index.js').Translations} Translations */
/** @typedef {import('../game_state/index.js').GameState} GameState */
/** @typedef {import('../drawing_board/index.js').DrawingBoard} DrawingBoard */
/** @typedef {import('../sound/index.js').Sound} Sound */
/** @typedef {import('../profile_store/index.js').ProfileStore} ProfileStore */

/**
 * O que os controles pedem à página.
 * @typedef {{
 *   render(): void,
 *   toast(message: string): void,
 *   act(type: string, payload?: Record<string, unknown>): Promise<ActReply>,
 *   connect(): void,
 *   connected(): boolean,
 * }} PageActions
 */
/** @typedef {(arg: string) => void} Handler */

/**
 * Cliques e teclas da página do jogo: cada botão tem data-act="nome" (e data-arg), e o Enter
 * nos campos com data-enter="nome" faz o mesmo que o botão.
 */
export class Controls {
  /**
   * @param {Document} document
   * @param {Translations} tr
   * @param {GameState} state
   * @param {DrawingBoard} board
   * @param {Sound} sound
   * @param {ProfileStore} profileStore
   * @param {PageActions} page
   */
  constructor(document, tr, state, board, sound, profileStore, page) {
    this.document = document;
    this.tr = tr;
    this.state = state;
    this.board = board;
    this.sound = sound;
    this.profileStore = profileStore;
    this.page = page;
    /** @type {Record<string, Handler>} */
    this.handlers = {
      avatar: (a) => { this.state.ui.avatarPick = a; this.page.render(); },
      saveProfile: () => this.saveProfile(),
      editProfile: () => { this.state.ui.editingProfile = true; this.state.ui.avatarPick = this.state.profile.avatar; this.page.render(); },
      toggleCreate: () => {
        const ui = this.state.ui;
        ui.creating = !ui.creating;
        if (ui.creating) ui.createForm = this.state.newCreateForm();
        this.page.render();
      },
      closeModal: () => {
        const ui = this.state.ui;
        ui.creating = false;
        ui.editingProfile = false;
        ui.confirm = null;
        this.page.render();
      },
      create: () => this.createMatch(),
      cstep: (arg) => this.createStep(arg),
      ccat: (k) => {
        const cf = this.state.ui.createForm;
        const cats = cf && this.toggleCategory(cf.cats, k);
        if (cf && cats) { cf.cats = cats; this.page.render(); }
      },
      cat: (k) => {
        const cats = this.state.match && this.toggleCategory(this.state.match.settings.categories, k);
        if (cats) this.page.act('settings', { categories: cats });
      },
      join: (id) => { this.page.act('join', { id }); },
      leave: () => this.askLeave(),
      menu: () => { this.state.ui.menu = !this.state.ui.menu; this.page.render(); },
      askLeave: () => this.askLeave(),
      askEnd: () => { this.state.ui.menu = false; this.state.ui.confirm = 'end'; this.page.render(); },
      confirmYes: () => {
        const kind = this.state.ui.confirm;
        this.state.ui.confirm = null;
        this.page.render();
        this.page.act(kind === 'end' ? 'end' : 'leave');
      },
      time: (arg) => {
        const [k, d] = arg.split(':');
        const m = this.state.match;
        if (m && this.isCategory(k)) this.page.act('settings', { times: { [k]: m.settings.times[k] + Number(d) } });
      },
      ready: () => { this.page.act('ready', { ready: !this.state.me()?.ready }); },
      maxPlayers: (d) => {
        const m = this.state.match;
        if (m) this.page.act('settings', { maxPlayers: m.settings.maxPlayers + Number(d) });
      },
      answer: (i) => { this.page.act('answer', { value: Number(i) }); },
      answerComplete: () => this.answerComplete(),
      perform: (cmd) => { this.page.act('perform', { cmd }); },
      hint: () => { this.page.act('hint'); },
      guess: () => this.guess(),
      color: (c) => { this.board.pickColor(c); this.page.render(); },
      size: (s) => { this.board.pickSize(Number(s)); this.page.render(); },
      undo: () => this.board.undo(),
      clearBoard: () => this.board.clear(),
      skip: () => { this.page.act('skip'); },
      again: () => { this.page.act('again'); },
    };
  }

  start() {
    // Som de clique em qualquer botão (antes das ações, que podem trocar a tela).
    this.document.addEventListener('click', (e) => {
      const b = e.target instanceof Element ? e.target.closest('button') : null;
      if (!b || b.disabled) return;
      if (b.matches('[data-sound-toggle]')) {
        // Ao desligar, o "plim" toca antes de silenciar; ao ligar, toca depois.
        this.sound.play('toggle');
        this.sound.toggle();
        this.page.render();
        return;
      }
      this.sound.play(b.matches('[data-theme-toggle]') ? 'toggle' : 'click');
    }, true);

    this.document.addEventListener('click', (e) => {
      const target = e.target instanceof Element ? e.target : null;
      // Clique fora do menu fecha o menu.
      if (this.state.ui.menu && !target?.closest('.match-menu, .menu-btn')) { this.state.ui.menu = false; this.page.render(); }
      const el = target?.closest('[data-act]');
      if (!(el instanceof HTMLElement) || (el instanceof HTMLButtonElement && el.disabled) || el.closest('[data-leaving]')) return;
      e.preventDefault();
      this.handlers[el.dataset.act || '']?.(el.dataset.arg || '');
    });
    this.document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.state.ui.menu) { this.state.ui.menu = false; this.page.render(); return; }
      if (e.key !== 'Enter') return;
      const el = e.target instanceof Element ? e.target.closest('[data-enter]') : null;
      if (!(el instanceof HTMLElement)) return;
      e.preventDefault();
      this.handlers[el.dataset.enter || '']?.(el.dataset.arg || '');
    });
  }

  /**
   * @param {string} id
   * @returns {string}
   */
  inputValue(id) {
    const el = this.document.getElementById(id);
    return el instanceof HTMLInputElement ? el.value : '';
  }

  /**
   * @param {string} k
   * @returns {k is Category}
   */
  isCategory(k) {
    return /** @type {readonly string[]} */ (CATEGORIES).includes(k);
  }

  saveProfile() {
    const name = this.inputValue('pname').replace(/\s+/g, ' ').trim().slice(0, 20);
    if (!name) { this.page.toast(this.tr.t('Digite seu nome')); return; }
    const { profile, ui } = this.state;
    profile.name = name;
    profile.avatar = ui.avatarPick;
    this.profileStore.save(name, profile.avatar);
    ui.editingProfile = false;
    if (this.page.connected()) this.page.act('profile', { name, avatar: profile.avatar });
    else this.page.connect();
    this.page.render();
  }

  async createMatch() {
    const cf = this.state.ui.createForm;
    if (!cf) return;
    const res = await this.page.act('create', { name: this.inputValue('c_name'), maxPlayers: cf.players, rounds: cf.rounds, times: cf.times, categories: cf.cats });
    if (res.ok) this.state.ui.creating = false;
  }

  /** −/+ do modal de nova partida ("players:-1", "draw:5"…). @param {string} arg */
  createStep(arg) {
    const cf = this.state.ui.createForm;
    if (!cf) return;
    const [key, d] = arg.split(':');
    const n = Number(d);
    const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));
    const { players, rounds } = MATCH_LIMITS;
    if (key === 'players') cf.players = clamp(cf.players + n, players.min, players.max);
    else if (key === 'rounds') cf.rounds = clamp(cf.rounds + n, rounds.min, rounds.max);
    else if (this.isCategory(key)) cf.times[key] = clamp(cf.times[key] + n, ANSWER_TIMES[key].min, ANSWER_TIMES[key].max);
    this.page.render();
  }

  /**
   * Liga/desliga uma categoria mantendo pelo menos uma ativa (null = não pode).
   * @param {readonly Category[]} cats
   * @param {string} k
   * @returns {Category[] | null}
   */
  toggleCategory(cats, k) {
    if (!this.isCategory(k)) return null;
    if (!cats.includes(k)) return CATEGORIES.filter((x) => x === k || cats.includes(x));
    if (cats.length === 1) { this.page.toast(this.tr.t('Pelo menos uma categoria precisa ficar ativa')); return null; }
    return cats.filter((x) => x !== k);
  }

  askLeave() {
    const m = this.state.match;
    this.state.ui.menu = false;
    // Na sala de espera ou no final não há o que perder: sai direto.
    if (!m || m.phase === 'lobby' || m.phase === 'countdown' || m.phase === 'final') { this.page.render(); this.page.act('leave'); return; }
    this.state.ui.confirm = 'leave';
    this.page.render();
  }

  answerComplete() {
    const inputs = [...this.document.querySelectorAll('.blank-input')].filter((el) => el instanceof HTMLInputElement);
    const empty = inputs.findIndex((el) => !el.value.trim());
    if (empty >= 0) { inputs[empty].focus(); return; }
    this.page.act('answer', { value: inputs.map((el) => el.value) });
  }

  guess() {
    const el = this.document.getElementById('guess');
    if (!(el instanceof HTMLInputElement)) return;
    const text = el.value.trim();
    if (!text) return;
    el.value = '';
    el.focus();
    this.page.act('guess', { text });
  }
}
