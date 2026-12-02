// @ts-check
import { PublicError } from '../../errors/index.js';

/** @typedef {import('express').Request} Request */
/** @typedef {import('express').Response} Response */
/** @typedef {import('express').NextFunction} NextFunction */
/** @typedef {import('../../actions/index.js').CheckSession} CheckSession */
/** @typedef {import('../session_cookie/index.js').SessionCookie} SessionCookie */
/** @typedef {import('../responder/index.js').Responder} Responder */
/** @typedef {import('../../../translations/index.js').Translations} Translations */

/** Só deixa passar quem tem sessão de administrador (os dados em /api/admin). */
export class AdminGuard {
  /**
   * @param {CheckSession} checkSession
   * @param {SessionCookie} cookie
   * @param {Responder} responder
   * @param {Translations} translations
   */
  constructor(checkSession, cookie, responder, translations) {
    this.checkSession = checkSession;
    this.cookie = cookie;
    this.responder = responder;
    this.translations = translations;
  }

  /** Middleware do Express. @returns {(req: Request, res: Response, next: NextFunction) => void} */
  handler() {
    return (req, res, next) => {
      if (this.checkSession.execute(this.cookie.read(req))) return next();
      this.responder.fail(res, new PublicError(this.translations.t('Faça login para continuar'), 401));
    };
  }
}
