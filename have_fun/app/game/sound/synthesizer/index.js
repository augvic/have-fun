// @ts-check

/**
 * @typedef {'click' | 'toggle' | 'join' | 'leave' | 'ready' | 'tick' | 'tock' | 'go' | 'intro' | 'answer'
 *   | 'correct' | 'wrong' | 'close' | 'miss' | 'solved' | 'hint' | 'myTurn' | 'reveal' | 'score'
 *   | 'fanfare' | 'pop' | 'notice'} SoundName
 */
/** @typedef {{ type?: OscillatorType, vol?: number, to?: number | null, attack?: number, dur?: number }} ToneOptions */
/** @typedef {{ vol?: number, freq?: number, to?: number | null, q?: number }} NoiseOptions */

/** Nota MIDI -> Hz. @param {number} n */
const N = (n) => 440 * Math.pow(2, (n - 69) / 12);

/** Os efeitos sonoros do jogo, montados na hora com osciladores e ruído (sem arquivos de áudio). */
export class Synthesizer {
  /**
   * @param {AudioContext} ctx
   * @param {AudioNode} output onde os sons são ligados (volume geral + compressor)
   */
  constructor(ctx, output) {
    this.ctx = ctx;
    this.output = output;
    /** @type {Record<SoundName, () => void>} */
    this.recipes = {
      click: () => this.tone(N(84), 0, 0.06, { type: 'triangle', vol: 0.12 }),
      toggle: () => { this.tone(N(79), 0, 0.07, { type: 'triangle', vol: 0.14 }); this.tone(N(86), 0.05, 0.08, { type: 'triangle', vol: 0.12 }); },
      join: () => this.arp([72, 79], 0.08, { type: 'triangle', vol: 0.2, dur: 0.18 }),
      leave: () => this.arp([74, 67], 0.08, { type: 'triangle', vol: 0.16, dur: 0.18 }),
      ready: () => this.arp([76, 81, 88], 0.06, { type: 'sine', vol: 0.2, dur: 0.2 }),
      tick: () => this.tone(N(88), 0, 0.07, { type: 'square', vol: 0.06 }),
      tock: () => this.tone(N(81), 0, 0.12, { type: 'triangle', vol: 0.22 }),
      go: () => { this.arp([72, 76, 79], 0.07, { type: 'square', vol: 0.08, dur: 0.15 }); this.tone(N(84), 0.21, 0.45, { type: 'square', vol: 0.1 }); },
      intro: () => { this.noise(0, 0.45, { vol: 0.18, freq: 400, to: 3000 }); this.arp([67, 71, 74, 79], 0.07, { type: 'triangle', vol: 0.18, dur: 0.22 }); },
      answer: () => { this.tone(N(79), 0, 0.09, { type: 'triangle', vol: 0.18 }); this.tone(N(91), 0.06, 0.12, { type: 'sine', vol: 0.12 }); },
      correct: () => { this.arp([72, 76, 79, 84], 0.075, { type: 'triangle', vol: 0.22, dur: 0.3 }); this.tone(N(88), 0.3, 0.5, { type: 'sine', vol: 0.12 }); },
      wrong: () => { this.tone(N(55), 0, 0.22, { type: 'sawtooth', vol: 0.1, to: N(50) }); this.tone(N(50), 0.18, 0.35, { type: 'sawtooth', vol: 0.09, to: N(45) }); },
      close: () => { this.tone(N(76), 0, 0.12, { type: 'triangle', vol: 0.18 }); this.tone(N(78), 0.11, 0.18, { type: 'triangle', vol: 0.18 }); },
      miss: () => this.tone(N(60), 0, 0.12, { type: 'triangle', vol: 0.12, to: N(57) }),
      solved: () => { this.tone(N(84), 0, 0.15, { type: 'sine', vol: 0.15 }); this.tone(N(91), 0.07, 0.25, { type: 'sine', vol: 0.12 }); },
      hint: () => this.arp([88, 91, 96, 100], 0.045, { type: 'sine', vol: 0.1, dur: 0.18 }),
      myTurn: () => { this.arp([67, 72, 76, 79, 84], 0.06, { type: 'square', vol: 0.07, dur: 0.16 }); this.noise(0, 0.3, { vol: 0.08, freq: 2000, to: 6000 }); },
      reveal: () => { for (let i = 0; i < 6; i++) this.noise(i * 0.06, 0.06, { vol: 0.12, freq: 1800, q: 1.5 }); this.tone(N(60), 0.36, 0.3, { type: 'triangle', vol: 0.18 }); },
      score: () => this.arp([79, 84], 0.09, { type: 'sine', vol: 0.18, dur: 0.35 }),
      fanfare: () => {
        this.arp([67, 67, 67], 0.12, { type: 'square', vol: 0.08, dur: 0.18 });
        this.tone(N(72), 0.38, 0.5, { type: 'square', vol: 0.09 });
        this.tone(N(76), 0.38, 0.5, { type: 'triangle', vol: 0.12 });
        this.tone(N(79), 0.38, 0.7, { type: 'triangle', vol: 0.12 });
        this.tone(N(84), 0.38, 0.9, { type: 'sine', vol: 0.1 });
      },
      pop: () => { this.noise(0, 0.12, { vol: 0.25, freq: 900, to: 200, q: 2 }); this.tone(N(96), 0.02, 0.12, { type: 'sine', vol: 0.08, to: N(108) }); },
      notice: () => this.tone(N(69), 0, 0.18, { type: 'triangle', vol: 0.14, to: N(66) }),
    };
  }

  /** @param {SoundName} name */
  play(name) {
    this.recipes[name]();
  }

  /**
   * Uma nota com envelope rápido (ataque curto e decaimento suave).
   * @param {number} freq
   * @param {number} start segundos a partir de agora
   * @param {number} dur
   * @param {ToneOptions} [options]
   */
  tone(freq, start, dur, { type = 'sine', vol = 0.3, to = null, attack = 0.008 } = {}) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(), g = ctx.createGain();
    const t0 = ctx.currentTime + start;
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.output);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  /**
   * Ruído filtrado (para "whoosh" e caixa de bateria).
   * @param {number} start
   * @param {number} dur
   * @param {NoiseOptions} [options]
   */
  noise(start, dur, { vol = 0.2, freq = 1200, to = null, q = 0.8 } = {}) {
    const ctx = this.ctx;
    const len = Math.ceil(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    const t0 = ctx.currentTime + start;
    src.buffer = buf;
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t0);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(this.output);
    src.start(t0);
  }

  /**
   * Notas em sequência.
   * @param {number[]} notes notas MIDI
   * @param {number} step intervalo entre elas (s)
   * @param {ToneOptions} options
   */
  arp(notes, step, options) {
    notes.forEach((n, i) => this.tone(N(n), i * step, options.dur || 0.25, options));
  }
}
