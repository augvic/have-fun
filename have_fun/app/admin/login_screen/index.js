// @ts-check

/** @typedef {import('../admin_api/index.js').AdminApi} AdminApi */

/** Troca entre o login (só senha) e a área principal, e cuida de entrar/sair. */
export class LoginScreen {
  /**
   * @param {Document} document
   * @param {AdminApi} api
   * @param {() => Promise<void>} onLoggedIn carrega a área principal
   */
  constructor(document, api, onLoggedIn) {
    this.document = document;
    this.api = api;
    this.onLoggedIn = onLoggedIn;
    /** @type {'login' | 'main' | null} */
    this.current = null;
  }

  /** @param {string} id */
  el(id) {
    const el = this.document.getElementById(id);
    if (!el) throw new Error(`#${id} não encontrado`);
    return el;
  }

  start() {
    this.el('loginView').addEventListener('submit', (e) => { e.preventDefault(); this.logIn(); });
    this.el('logout').addEventListener('click', async () => {
      await this.api.logOut().catch(() => {});
      this.show('login');
    });
  }

  /** @param {'login' | 'main'} name */
  show(name) {
    if (this.current === name) return;
    const show = name === 'login' ? this.el('loginView') : this.el('main');
    const hide = name === 'login' ? this.el('main') : this.el('loginView');
    const prev = this.current;
    this.current = name;
    this.el('logout').hidden = name !== 'main';
    const reveal = () => {
      hide.hidden = true;
      hide.classList.remove('out');
      show.hidden = false;
      show.style.animation = 'none'; void show.offsetHeight; show.style.animation = ''; // reinicia a animação
    };
    if (prev && !hide.hidden) { hide.classList.add('out'); setTimeout(reveal, 280); } else reveal();
  }

  async logIn() {
    const btn = /** @type {HTMLButtonElement} */ (this.el('loginBtn'));
    const password = /** @type {HTMLInputElement} */ (this.el('password'));
    const err = this.el('loginErr');
    btn.disabled = true;
    err.textContent = '';
    try {
      await this.api.logIn(password.value);
      password.value = '';
      await this.onLoggedIn();
    } catch (error) {
      err.textContent = /** @type {Error} */ (error).message;
      const card = this.el('loginCard');
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      password.select();
    } finally { btn.disabled = false; }
  }
}
