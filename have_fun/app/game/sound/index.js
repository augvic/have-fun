// @ts-check
import { PlaybackSession } from './playback_session/index.js';
import { Synthesizer } from './synthesizer/index.js';

/** @typedef {import('./synthesizer/index.js').SoundName} SoundName */
/** @typedef {Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext }} AudioWindow */

const KEY = 'havefun_sound';

/**
 * Efeitos sonoros do jogo (Web Audio). Liga/desliga com toggle(); a escolha fica salva no navegador.
 * Navegadores só liberam áudio dentro de um gesto do usuário: o primeiro toque/clique destrava.
 */
export class Sound {
  /**
   * @param {Window} window
   * @param {Storage | null} storage
   */
  constructor(window, storage) {
    this.window = /** @type {AudioWindow} */ (window);
    this.storage = storage;
    this.session = new PlaybackSession(window);
    this.muted = false;
    try { this.muted = storage?.getItem(KEY) === 'off'; } catch { /* sem storage */ }
    /** @type {AudioContext | null} */
    this.ctx = null;
    /** @type {Synthesizer | null} */
    this.synth = null;
    /** @type {Partial<Record<SoundName, number>>} */
    this.lastAt = {};
  }

  start() {
    // No Safari do iPhone, touchstart/pointerdown NÃO contam como gesto — só touchend, click e
    // teclas. mousedown: no computador já libera ao apertar o botão, antes do clique terminar.
    const unlock = () => this.unlock();
    for (const e of ['mousedown', 'touchend', 'pointerup', 'click', 'keydown']) this.window.addEventListener(e, unlock, { capture: true, passive: true });
    // Ao voltar para a aba, tenta retomar (no iOS o contexto pode ter sido interrompido).
    this.window.document.addEventListener('visibilitychange', () => {
      if (this.window.document.hidden) this.session.pause();
      else if (this.ctx && !this.muted) this.audio();
    });
  }

  /** O contexto de áudio (criado na primeira vez), já pedindo para retomar se estiver parado. */
  audio() {
    if (!this.ctx) {
      const AC = this.window.AudioContext || this.window.webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.5;
      // Compressor evita estouro quando vários sons tocam juntos.
      master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
      this.ctx = ctx;
      this.synth = new Synthesizer(ctx, master);
    }
    const ctx = this.ctx;
    // 'suspended' (ainda bloqueado) ou 'interrupted' (Safari/iOS após ligação, troca de app etc.)
    if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {});
    return ctx;
  }

  /** Destrava o áudio (dentro de um gesto). Toca um buffer mudo de 1 amostra: destrava o iOS mais antigo. */
  unlock() {
    if (this.muted) return;
    this.session.set(true); // antes de retomar o contexto, para já valer a categoria de "mídia"
    const ctx = this.audio();
    if (!ctx) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = ctx.createBuffer(1, 1, 22050);
      src.connect(ctx.destination);
      src.start(0);
    } catch { /* ignora */ }
  }

  /** @param {SoundName} name */
  play(name) {
    if (this.muted || this.window.document.hidden) return;
    const ctx = this.audio();
    const synth = this.synth;
    if (!ctx || !synth || ctx.state === 'closed') return;
    // Evita repetir o mesmo som várias vezes no mesmo instante (ex.: vários estados seguidos).
    const nowMs = performance.now();
    if (nowMs - (this.lastAt[name] || 0) < 60) return;
    this.lastAt[name] = nowMs;
    const fire = () => { try { synth.play(name); } catch { /* áudio indisponível */ } };
    if (ctx.state === 'running') { fire(); return; }
    // Ainda destravando (ex.: o primeiro clique da página): toca assim que liberar,
    // mas só se for logo em seguida — som de antes de qualquer clique é descartado.
    ctx.resume().then(() => { if (performance.now() - nowMs < 400) fire(); }).catch(() => {});
  }

  /** Liga/desliga; devolve se ficou mudo. */
  toggle() {
    this.muted = !this.muted;
    try { this.storage?.setItem(KEY, this.muted ? 'off' : 'on'); } catch { /* sem storage */ }
    // Desligado: volta ao modo normal do iPhone (não pausa a música de outros apps).
    this.session.set(!this.muted);
    if (!this.muted) { this.audio(); setTimeout(() => this.play('toggle'), 30); }
    return this.muted;
  }
}
