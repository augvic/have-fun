// @ts-check
/** @typedef {import('../../admin_sessions/index.js').AdminSessions} AdminSessions */

/** Sai da área do administrador. */
export class LogOut {
  /** @param {AdminSessions} sessions */
  constructor(sessions) {
    this.sessions = sessions;
  }

  /** @param {string | null} token */
  execute(token) {
    this.sessions.close(token);
  }
}
