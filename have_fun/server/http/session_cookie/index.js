// @ts-check
/** @typedef {import('express').Request} Request */
/** @typedef {import('express').Response} Response */

const NAME = 'havefun_admin';

/** O cookie que guarda o token da sessão do administrador. */
export class SessionCookie {
  /** @param {number} maxAgeMs duração da sessão */
  constructor(maxAgeMs) {
    this.maxAgeMs = maxAgeMs;
  }

  /**
   * @param {Request} req
   * @returns {string | null}
   */
  read(req) {
    for (const part of (req.headers.cookie || '').split(';')) {
      const i = part.indexOf('=');
      if (i > 0 && part.slice(0, i).trim() === NAME) return decodeURIComponent(part.slice(i + 1).trim());
    }
    return null;
  }

  /**
   * @param {Response} res
   * @param {string} token
   */
  set(res, token) {
    res.set('Set-Cookie', `${NAME}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${Math.round(this.maxAgeMs / 1000)}`);
  }

  /** @param {Response} res */
  clear(res) {
    res.set('Set-Cookie', `${NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
  }
}
