// @ts-check

/** @typedef {Navigator & { audioSession?: { type: string } }} NavigatorWithAudioSession */

/**
 * Faz o som tocar mesmo com o iPhone no silencioso.
 * Por padrão o Safari do iOS trata som de página como "ambiente" e obedece a chave de silencioso.
 * Declarando a sessão de áudio como "playback" (mídia), ele toca mesmo no silencioso — mas pausa
 * música de outros apps enquanto isso. Safari 16.4+/17 tem navigator.audioSession; nos mais
 * antigos, o truque é manter um <audio> mudo tocando em loop, que coloca a página no modo mídia.
 */
export class PlaybackSession {
  /** @param {Window} window */
  constructor(window) {
    this.document = window.document;
    this.navigator = /** @type {NavigatorWithAudioSession} */ (window.navigator);
    const nav = this.navigator;
    this.ios = /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
    /** @type {HTMLAudioElement | null} */
    this.keepAlive = null;
  }

  /** @param {boolean} on true = modo mídia; false = volta ao normal (não pausa música de outros apps) */
  set(on) {
    try {
      if (this.navigator.audioSession) { this.navigator.audioSession.type = on ? 'playback' : 'auto'; return; }
    } catch { /* ignora */ }
    if (!this.ios) return;
    if (!on) { this.keepAlive?.pause(); return; }
    if (!this.keepAlive) {
      const el = this.document.createElement('audio');
      el.src = this.silentWav();
      el.loop = true;
      el.setAttribute('playsinline', '');
      el.setAttribute('x-webkit-airplay', 'deny');
      el.preload = 'auto';
      this.keepAlive = el;
    }
    if (this.keepAlive.paused) this.keepAlive.play().catch(() => {});
  }

  /** Aba escondida: para o áudio mudo (não fica "tocando" na tela de bloqueio). */
  pause() {
    this.keepAlive?.pause();
  }

  /** 0,5 s de silêncio (WAV 8 kHz, 8 bits, mono) como data URL. */
  silentWav() {
    const n = 4000, b = new Uint8Array(44 + n);
    const v = new DataView(b.buffer);
    /** @param {number} o @param {string} s */
    const str = (o, s) => [...s].forEach((ch, i) => { b[o + i] = ch.charCodeAt(0); });
    str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVEfmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    str(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    let s = '';
    b.forEach((x) => { s += String.fromCharCode(x); });
    return 'data:audio/wav;base64,' + btoa(s);
  }
}
