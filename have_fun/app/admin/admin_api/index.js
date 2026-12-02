// @ts-check

/** @typedef {import('../../../entities/question/index.js').Question} Question */
/** @typedef {import('../../../translations/index.js').Translations} Translations */

/** Conversa com a API do administrador. Em falha, lança Error com a mensagem do servidor. */
export class AdminApi {
  /**
   * @param {typeof fetch} fetch
   * @param {string} origin endereço da página (location.origin)
   * @param {Translations} tr
   */
  constructor(fetch, origin, tr) {
    this.fetch = fetch;
    this.origin = origin;
    this.tr = tr;
    /** Chamado quando a sessão expira no meio do uso. @type {() => void} */
    this.onExpired = () => {};
  }

  /**
   * @param {string} method
   * @param {string} url
   * @param {unknown} [body]
   * @returns {Promise<Record<string, unknown> | unknown[]>}
   */
  async request(method, url, body) {
    // origin nunca contém usuário/senha (fetch recusa URLs com credenciais embutidas)
    const res = await this.fetch(new URL(url, this.origin), {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    /** @type {unknown} */
    const raw = await res.json().catch(() => ({}));
    const data = raw && typeof raw === 'object' ? /** @type {Record<string, unknown> | unknown[]} */ (raw) : {};
    if (res.status === 401 && url.startsWith('/api/admin')) {
      this.onExpired();
      throw new Error(this.tr.t('Sessão expirada, entre novamente'));
    }
    const error = !Array.isArray(data) && typeof data.error === 'string' ? data.error : '';
    if (!res.ok) throw new Error(error || this.tr.t('Erro {n}', { n: res.status }));
    return data;
  }

  /** @returns {Promise<boolean>} */
  async isLoggedIn() {
    const data = await this.request('GET', '/api/session');
    return !Array.isArray(data) && data.admin === true;
  }

  /** @param {string} password */
  logIn(password) {
    return this.request('POST', '/api/login', { password });
  }

  logOut() {
    return this.request('POST', '/api/logout');
  }

  /** @returns {Promise<Question[]>} */
  async list() {
    const data = await this.request('GET', '/api/admin/questions');
    return Array.isArray(data) ? /** @type {Question[]} */ (data) : [];
  }

  /** @param {Record<string, unknown>} body */
  add(body) {
    return this.request('POST', '/api/admin/questions', body);
  }

  /**
   * @param {string} id
   * @param {Record<string, unknown>} body
   */
  update(id, body) {
    return this.request('PUT', `/api/admin/questions/${encodeURIComponent(id)}`, body);
  }

  /** @param {string} id */
  remove(id) {
    return this.request('DELETE', `/api/admin/questions/${encodeURIComponent(id)}`);
  }

  /**
   * @param {unknown} questions
   * @param {boolean} replace
   * @returns {Promise<{ imported: number }>}
   */
  async importMany(questions, replace) {
    const data = await this.request('POST', '/api/admin/import', { questions, mode: replace ? 'replace' : 'merge' });
    return { imported: !Array.isArray(data) && typeof data.imported === 'number' ? data.imported : 0 };
  }
}
