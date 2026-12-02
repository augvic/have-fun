// @ts-check
import { Connection } from './connection/index.js';
import { Controls } from './controls/index.js';
import { DrawingBoard } from './drawing_board/index.js';
import { GameState } from './game_state/index.js';
import { MatchEstimate } from './match_estimate/index.js';
import { ProfileStore } from './profile_store/index.js';
import { Sound } from './sound/index.js';
import { SoundCues } from './sound_cues/index.js';
import { AVATARS, CreateMatchView, Fragments, LobbyListView, MatchScreen, ProfileView } from './views/index.js';

/** @typedef {import('../../translations/index.js').Translations} Translations */
/** @typedef {import('../morph/index.js').Morph} Morph */
/** @typedef {import('../scroll_lock/index.js').ScrollLock} ScrollLock */
/** @typedef {import('../../entities/act_reply/index.js').ActReply} ActReply */
/** @typedef {import('socket.io-client').io} IoFactory */
/** @typedef {Window & { io: IoFactory }} GameWindow */

const TOAST_MS = 3000;

/**
 * A página do jogo: monta as partes (conexão, estado, som, quadro de desenho, telas, controles)
 * e redesenha a tela a cada mudança — e a cada 250 ms, por causa dos cronômetros.
 */
export class GamePage {
  /**
   * @param {GameWindow} window
   * @param {Translations} tr
   * @param {Morph} morph
   * @param {ScrollLock} scrollLock
   * @param {Storage | null} storage
   */
  constructor(window, tr, morph, scrollLock, storage) {
    const document = window.document;
    this.window = window;
    this.tr = tr;
    this.morph = morph;
    this.scrollLock = scrollLock;
    const root = document.getElementById('app');
    if (!root) throw new Error('#app não encontrado');
    root.setAttribute('data-root', '');
    this.root = root;

    // ?jogador=2 na URL permite abrir vários jogadores no mesmo navegador (útil para testar).
    const slot = new URLSearchParams(window.location.search).get('jogador') || '';
    const newId = () => (window.crypto.randomUUID ? window.crypto.randomUUID() : 'p' + Math.random().toString(36).slice(2) + Date.now().toString(36));
    this.profileStore = new ProfileStore(storage, slot, newId);
    this.state = new GameState(this.profileStore.load(AVATARS[Math.floor(Math.random() * AVATARS.length)]));
    this.connection = new Connection(window.io, window.fetch.bind(window));
    this.sound = new Sound(window, storage);
    this.soundCues = new SoundCues(this.sound, this.state);
    this.board = new DrawingBoard(document, this.connection, this.state, window);

    const fragments = new Fragments(tr, this.state, this.sound, new MatchEstimate());
    this.fragments = fragments;
    this.views = {
      profile: new ProfileView(tr, this.state, fragments),
      lobbyList: new LobbyListView(tr, this.state, fragments),
      createMatch: new CreateMatchView(tr, this.state, fragments),
      match: new MatchScreen(tr, this.state, fragments, this.board, (urls) => this.joinAddress(urls)),
    };
    this.controls = new Controls(document, tr, this.state, this.board, this.sound, this.profileStore, {
      render: () => this.render(),
      toast: (msg) => this.toast(msg),
      act: (type, payload) => this.act(type, payload),
      connect: () => this.connect(),
      connected: () => this.connection.open,
    });
    /** @type {string | undefined} */
    this.lastScreenKey = undefined;
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    this.toastTimer = undefined;
  }

  start() {
    this.sound.start();
    this.soundCues.start();
    this.controls.start();
    this.board.start();
    this.connection.lanUrls().then((urls) => { this.state.lanUrls = urls; });
    if (this.state.profile.name) this.connect();
    this.render();
    setInterval(() => this.render(), 250);
  }

  connect() {
    const state = this.state;
    this.connection.connect(state.profile, {
      connected: (on) => { state.connected = on; this.render(); },
      matches: (list) => { state.lobby = list; this.render(); },
      notice: (msg) => this.toast(msg),
      state: (s) => {
        if (s) state.offset = s.serverNow - Date.now();
        else { state.ui.menu = false; state.ui.confirm = null; }
        const prev = state.match;
        state.match = s;
        this.render();
        this.soundCues.changed(prev, s);
      },
      draw: (op) => this.board.apply(op),
    });
  }

  /**
   * Manda uma ação ao servidor; se for recusada, mostra o motivo.
   * @param {string} type
   * @param {Record<string, unknown>} [payload]
   * @returns {Promise<ActReply>}
   */
  async act(type, payload) {
    const res = await this.connection.act(type, payload);
    if (!res.ok && res.error) this.toast(res.error);
    return res;
  }

  /** @param {string} message */
  toast(message) {
    const ui = this.state.ui;
    ui.toast = message;
    ui.toastId++;
    this.render();
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { ui.toast = null; this.render(); }, TOAST_MS);
    this.sound.play('notice');
  }

  /**
   * Endereço para convidar: se aberto como localhost, mostra o IP da rede local.
   * @param {string[]} lanUrls
   */
  joinAddress(lanUrls) {
    const host = this.window.location.hostname;
    return ['localhost', '127.0.0.1', '[::1]'].includes(host) && lanUrls.length ? lanUrls.join(this.tr.t(' ou ')) : this.window.location.host;
  }

  render() {
    const { state, views } = this;
    const ui = state.ui;
    let html;
    if (!state.profile.name) html = views.profile.screen();
    else if (!state.match) html = views.lobbyList.screen() + (ui.creating ? views.createMatch.modal() : '') + (ui.editingProfile ? views.profile.modal() : '');
    else html = views.match.render(state.match);
    if (!state.connected && this.connection.open) html += '<div class="offline-bar" data-key="offline">' + this.tr.t('Reconectando ao servidor…') + '</div>';
    if (ui.toast) html += `<div class="toast" data-key="toast${ui.toastId}">${this.fragments.esc(ui.toast)}</div>`;
    this.morph.render(this.root, html);
    // Tela nova (outra fase, lobby, lista…) começa no topo.
    const screen = this.root.querySelector(':scope > .screen:not([data-leaving])');
    const screenKey = screen instanceof HTMLElement ? screen.dataset.key : undefined;
    if (screenKey !== this.lastScreenKey) { this.lastScreenKey = screenKey; this.scrollLock.toTop(); }
  }
}
