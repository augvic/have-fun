// @ts-check
import { PublicError } from '../../errors/index.js';

/** @typedef {import('../../admin_sessions/index.js').AdminSessions} AdminSessions */
/** @typedef {import('../../../translations/index.js').Translations} Translations */

/** Pequena espera em senha errada, para dificultar tentativas em massa. */
const WRONG_PASSWORD_DELAY_MS = 600;

/** Entra na área do administrador com a senha; devolve o token da sessão. */
export class LogIn {
  /**
   * @param {AdminSessions} sessions
   * @param {Translations} translations
   */
  constructor(sessions, translations) {
    this.sessions = sessions;
    this.translations = translations;
  }

  /** @param {unknown} password */
  async execute(password) {
    if (!this.sessions.passwordMatches(String(password ?? ''))) {
      await new Promise((resolve) => setTimeout(resolve, WRONG_PASSWORD_DELAY_MS));
      throw new PublicError(this.translations.t('Senha incorreta'), 401);
    }
    return this.sessions.open();
  }
}
