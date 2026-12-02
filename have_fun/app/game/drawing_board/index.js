// @ts-check

/** @typedef {import('../../../entities/drawing_op/index.js').Stroke} Stroke */
/** @typedef {import('../../../entities/drawing_op/index.js').DrawingOp} DrawingOp */
/** @typedef {import('../../../entities/drawing_op/index.js').TurnDrawingOp} TurnDrawingOp */
/** @typedef {import('../connection/index.js').Connection} Connection */
/** @typedef {import('../game_state/index.js').GameState} GameState */

/** Cores do lápis. */
export const PALETTE = Object.freeze(['#1f1640', '#ef4060', '#f5a623', '#ffd43b', '#2fb85a', '#2f8cf0', '#8b5cf6', '#8b4513', '#f783ac', '#9aa5bd']);
/** Espessuras do lápis (rótulos traduzidos pelas telas). */
export const SIZES = Object.freeze([{ s: 4, label: 'Fino' }, { s: 10, label: 'Médio' }, { s: 22, label: 'Grosso' }]);
/** A borracha é um lápis branco mais grosso. */
export const ERASER = '#ffffff';

/**
 * O quadro de desenho (<canvas id="board">): mostra o desenho de quem está na vez e, para quem
 * desenha, captura o dedo/mouse e manda os traços (em lotes) ao servidor.
 */
export class DrawingBoard {
  /**
   * @param {Document} document
   * @param {Connection} connection
   * @param {GameState} state
   * @param {Window} window
   */
  constructor(document, connection, state, window) {
    this.document = document;
    this.connection = connection;
    this.state = state;
    this.window = window;
    /** @type {number | null} vez cujo desenho está no quadro */
    this.turn = null;
    /** @type {Stroke[]} */
    this.strokes = [];
    /** @type {HTMLCanvasElement | null} */
    this.el = null;
    /** @type {CanvasRenderingContext2D | null} */
    this.ctx = null;
    this.w = 0;
    this.h = 0;
    this.color = PALETTE[0];
    this.size = 10;
    /** @type {Stroke | null} traço sendo feito agora */
    this.current = null;
    /** @type {number[]} pontos ainda não enviados */
    this.buffer = [];
    /** @type {ReturnType<typeof setTimeout> | null} */
    this.timer = null;
  }

  /** Acompanha o quadro na tela a cada quadro de animação. */
  start() {
    const loop = () => { this.tick(); this.window.requestAnimationFrame(loop); };
    loop();
  }

  tick() {
    const el = this.document.getElementById('board');
    if (!(el instanceof HTMLCanvasElement)) { this.el = null; return; }
    const turn = Number(el.dataset.turn);
    if (this.turn !== turn) { this.turn = turn; this.strokes = []; this.current = null; this.sync(turn); }
    if (el !== this.el) {
      this.el = el;
      this.w = 0;
      this.ctx = el.getContext('2d');
      if (el.hasAttribute('data-perf')) this.bind(el);
    }
    const w = el.clientWidth;
    if (w && w !== this.w && this.ctx) {
      const dpr = this.window.devicePixelRatio || 1;
      this.w = w;
      this.h = el.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.redraw();
    }
  }

  /**
   * Busca o desenho inteiro da vez (entrou no meio, recarregou a página).
   * @param {number} turn
   */
  sync(turn) {
    this.connection.act('drawSync').then((r) => {
      if (r.ok && this.turn === turn && r.turn === turn) { this.strokes = r.strokes || []; this.redraw(); }
    });
  }

  redraw() {
    const { ctx, w, h } = this;
    if (!ctx || !w) return;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    for (const s of this.strokes) this.drawStroke(s, 0);
  }

  /**
   * Desenha um traço (ou só a parte nova dele, a partir do ponto `from`).
   * @param {Stroke} s
   * @param {number} from
   */
  drawStroke(s, from) {
    const { ctx, w, h } = this;
    if (!ctx || !w) return;
    ctx.strokeStyle = s.c;
    ctx.fillStyle = s.c;
    ctx.lineWidth = (s.s * w) / 500;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const p = s.p;
    if (p.length === 2) {
      ctx.beginPath();
      ctx.arc(p[0] * w, p[1] * h, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const start = Math.max(0, from - 2);
    ctx.beginPath();
    ctx.moveTo(p[start] * w, p[start + 1] * h);
    for (let i = start + 2; i < p.length; i += 2) ctx.lineTo(p[i] * w, p[i + 1] * h);
    ctx.stroke();
  }

  /**
   * Traço de quem desenha, chegando pelo servidor.
   * @param {TurnDrawingOp} op
   */
  apply(op) {
    if (op.turn !== this.turn) return;
    if (op.op === 'start') { const s = { c: op.c, s: op.s, p: [...op.p] }; this.strokes.push(s); this.drawStroke(s, 0); }
    else if (op.op === 'pts') {
      const s = this.strokes[this.strokes.length - 1];
      if (!s) return;
      const from = s.p.length;
      s.p.push(...op.p);
      this.drawStroke(s, from);
    } else if (op.op === 'undo') { this.strokes.pop(); this.redraw(); }
    else if (op.op === 'clear') { this.strokes = []; this.redraw(); }
  }

  /** @param {DrawingOp} op */
  send(op) {
    this.connection.send('draw', op);
  }

  /** Manda os pontos acumulados. */
  flush() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.buffer.length) { this.send({ op: 'pts', p: this.buffer }); this.buffer = []; }
  }

  undo() {
    this.strokes.pop();
    this.redraw();
    this.send({ op: 'undo' });
  }

  clear() {
    this.strokes = [];
    this.redraw();
    this.send({ op: 'clear' });
  }

  /** @param {string} color */
  pickColor(color) {
    this.color = color;
  }

  /** @param {number} size */
  pickSize(size) {
    this.size = size;
    if (this.color === ERASER) this.color = PALETTE[0];
  }

  /**
   * Captura o dedo/mouse de quem desenha.
   * @param {HTMLCanvasElement} el
   */
  bind(el) {
    /** @param {PointerEvent} e */
    const pos = (e) => {
      const r = el.getBoundingClientRect();
      const r3 = (/** @type {number} */ n) => Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;
      return [r3((e.clientX - r.left) / r.width), r3((e.clientY - r.top) / r.height)];
    };
    el.addEventListener('pointerdown', (e) => {
      if (this.state.match?.phase !== 'turn') return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const p = pos(e);
      this.current = { c: this.color, s: this.color === ERASER ? this.size * 2.5 : this.size, p };
      this.strokes.push(this.current);
      this.drawStroke(this.current, 0);
      this.send({ op: 'start', c: this.current.c, s: this.current.s, p });
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.current) return;
      const p = pos(e);
      const from = this.current.p.length;
      this.current.p.push(...p);
      this.drawStroke(this.current, from);
      this.buffer.push(...p);
      if (this.buffer.length >= 300) this.flush();
      else if (!this.timer) this.timer = setTimeout(() => this.flush(), 40);
    });
    const end = () => { if (this.current) { this.flush(); this.current = null; } };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
}
