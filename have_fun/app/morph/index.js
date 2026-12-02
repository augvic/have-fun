// @ts-check

/** @typedef {import('../scroll_lock/index.js').ScrollLock} ScrollLock */
/** @typedef {HTMLElement & { _heightAnim?: Animation }} SwapElement */

const LEAVE_MS = 300;

/**
 * Atualiza o DOM a partir de um HTML novo, mantendo os elementos que continuam iguais
 * (inputs não perdem o que está sendo digitado) e animando o que entra e o que sai.
 *
 *  data-key="..."   identifica um elemento (listas, telas). Chave diferente = elemento novo.
 *  data-root        filhos diretos saem com fade cruzado (troca de tela).
 *  data-swap        igual ao data-root, e a altura do container anima suavemente.
 *  data-flip        filhos com data-key deslizam suavemente quando mudam de posição.
 *  data-live        o morph não mexe nesse elemento (ex.: canvas).
 *  data-noout       some na hora, sem animação de saída (idem para elementos com a classe .swap).
 */
export class Morph {
  /**
   * @param {Document} document
   * @param {ScrollLock} scrollLock trava/destrava a rolagem do fundo conforme há modal aberto
   */
  constructor(document, scrollLock) {
    this.document = document;
    this.scrollLock = scrollLock;
  }

  start() {
    // Animações de entrada não devem repetir se o elemento for movido no DOM.
    this.document.addEventListener('animationend', (e) => {
      const el = e.target;
      if (el instanceof Element && !getComputedStyle(el).animationFillMode.includes('forwards')) el.setAttribute('data-done', '');
    });
  }

  /**
   * @param {Element} root
   * @param {string} html
   */
  render(root, html) {
    const tpl = this.document.createElement('div');
    tpl.innerHTML = html;
    this.morph(root, tpl);
    this.scrollLock.sync();
  }

  /**
   * Tira o elemento com animação de saída.
   * @param {Element} el
   */
  leave(el) {
    // .swap = texto que só troca (ex.: "Esperando" → "Pronto"): sai na hora e o novo entra com fade,
    // senão os dois ocupariam espaço ao mesmo tempo e o layout daria um "pulinho".
    if (!(el instanceof HTMLElement) || !el.isConnected || el.hasAttribute('data-noout') || el.classList.contains('swap')) { el.remove(); return; }
    const parent = el.parentElement;
    if (!parent) { el.remove(); return; }
    const cs = getComputedStyle(el);
    let mode = 'fade';
    if (cs.position !== 'fixed' && (parent.hasAttribute('data-root') || parent.hasAttribute('data-swap'))) mode = 'screen';
    else if (cs.position !== 'fixed' && cs.position !== 'absolute' && !cs.display.startsWith('inline')) {
      const pcs = getComputedStyle(parent);
      const vertical = pcs.display === 'block' || pcs.display === 'flow-root'
        || (pcs.display === 'grid' && pcs.gridTemplateColumns.split(' ').length === 1)
        || (pcs.display === 'flex' && pcs.flexDirection.startsWith('column'));
      if (vertical) mode = 'collapse';
    }
    if (mode === 'screen') {
      const top = el.offsetTop, left = el.offsetLeft, width = el.offsetWidth;
      Object.assign(el.style, { position: 'absolute', top: top + 'px', left: left + 'px', width: width + 'px', margin: '0' });
    } else if (mode === 'collapse') {
      el.style.height = el.offsetHeight + 'px';
      el.style.overflow = 'hidden';
      void el.offsetHeight; // força o layout antes da transição
    }
    el.style.pointerEvents = 'none';
    el.setAttribute('data-leaving', mode);
    setTimeout(() => el.remove(), LEAVE_MS + 60);
  }

  /** @param {Node} n */
  isLeaving(n) {
    return n instanceof Element && n.hasAttribute('data-leaving');
  }

  /** @param {Node} n */
  keyOf(n) {
    return n instanceof Element ? n.getAttribute('data-key') : null;
  }

  /**
   * @param {Node} f nó atual
   * @param {Node} t nó novo
   */
  patch(f, t) {
    if (!(f instanceof Element) || !(t instanceof Element)) { if (f.nodeValue !== t.nodeValue) f.nodeValue = t.nodeValue; return; }
    if (f.hasAttribute('data-live')) return;
    // data-done e data-growing são estado da animação (não vêm do HTML): não podem ser apagados.
    for (const a of [...f.attributes]) if (!t.hasAttribute(a.name) && a.name !== 'data-done' && a.name !== 'data-growing') f.removeAttribute(a.name);
    for (const a of [...t.attributes]) if (f.getAttribute(a.name) !== a.value) f.setAttribute(a.name, a.value);
    if (f instanceof HTMLInputElement || f instanceof HTMLTextAreaElement || f instanceof HTMLSelectElement) {
      const disabled = /** @type {HTMLInputElement} */ (t).disabled;
      if (f.disabled !== disabled) f.disabled = disabled;
      return;
    }
    this.morph(f, t);
  }

  /**
   * @param {Node} from
   * @param {Node} to
   */
  morph(from, to) {
    const fc = [...from.childNodes].filter((n) => !this.isLeaving(n));
    const tc = [...to.childNodes];
    const el = from instanceof HTMLElement ? /** @type {SwapElement} */ (from) : null;
    const flip = !!el?.hasAttribute('data-flip');
    const swap = !!el?.hasAttribute('data-swap');
    const h0 = swap && el ? el.offsetHeight : 0;
    /** @type {Map<string, DOMRect>} */
    const rects = new Map();
    if (flip) fc.forEach((n) => { const k = this.keyOf(n); if (k != null && n instanceof Element) rects.set(k, n.getBoundingClientRect()); });

    /** @type {Map<string, Node>} */
    const keyed = new Map();
    fc.forEach((n) => { const k = this.keyOf(n); if (k != null && !keyed.has(k)) keyed.set(k, n); });

    /** @type {Set<Node>} */
    const used = new Set();
    /** @type {Node[]} */
    const result = [];
    let ptr = 0;
    for (const t of tc) {
      const k = this.keyOf(t);
      /** @type {Node | null} */
      let f = null;
      if (k != null) {
        const cand = keyed.get(k);
        if (cand && !used.has(cand) && cand.nodeName === t.nodeName) f = cand;
      } else {
        for (let j = ptr; j < fc.length; j++) {
          const n = fc[j];
          if (used.has(n) || this.keyOf(n) != null) continue;
          if (n.nodeType === t.nodeType && n.nodeName === t.nodeName) { f = n; ptr = j + 1; break; }
          // Texto (ex.: espaço entre tags) não pode "pular" um elemento para casar com um texto mais
          // adiante: isso desalinhava todos os elementos seguintes (eles eram recriados e "pulavam").
          if (t.nodeType !== Node.ELEMENT_NODE) break;
        }
      }
      if (f) { used.add(f); this.patch(f, t); result.push(f); } else result.push(t);
    }

    for (const n of fc) if (!used.has(n)) { if (n instanceof Element) this.leave(n); else n.parentNode?.removeChild(n); }

    /** @type {Node | null} */
    let prev = null;
    for (const n of result) {
      /** @type {Node | null} */
      let target = prev ? prev.nextSibling : from.firstChild;
      while (target && this.isLeaving(target)) target = target.nextSibling;
      if (n !== target) from.insertBefore(n, target);
      prev = n;
    }

    if (swap && el) {
      const h1 = el.offsetHeight;
      if (Math.abs(h1 - h0) > 1) {
        el.getAnimations().forEach((a) => a.cancel());
        const grow = h1 > h0;
        // Crescendo: esconde o que ainda não coube. Encolhendo: o que está saindo continua visível
        // (comprimindo por cima) e o deslize acelera/desacelera junto com ele.
        if (grow) el.setAttribute('data-growing', ''); // CSS esconde o que ainda não coube
        const anim = el.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 320, easing: grow ? 'cubic-bezier(.2,.8,.2,1)' : 'cubic-bezier(.45,0,.25,1)' });
        // Só a animação mais recente libera o overflow (cancelar uma anterior não pode soltar o da nova).
        el._heightAnim = anim;
        anim.onfinish = anim.oncancel = () => { if (el._heightAnim === anim) el.removeAttribute('data-growing'); };
      }
    }

    if (flip && rects.size) {
      for (const n of result) {
        const k = this.keyOf(n), r0 = k != null ? rects.get(k) : undefined;
        if (!r0 || !used.has(n) || !(n instanceof Element)) continue;
        const r1 = n.getBoundingClientRect();
        const dx = r0.left - r1.left, dy = r0.top - r1.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          n.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
      }
    }
  }
}
