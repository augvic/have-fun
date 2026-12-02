// @ts-check
/** @typedef {import('../../admin_sessions/index.js').AdminSessions} AdminSessions */

/** Diz se o token é de uma sessão de administrador válida. */
export class CheckSession {
  /** @param {AdminSessions} sessions */
  constructor(sessions) {
    this.sessions = sessions;
  }

  /** @param {string | null} token */
  execute(token) {
    return this.sessions.isValid(token);
  }
}
