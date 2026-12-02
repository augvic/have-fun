// @ts-check
/** @typedef {import('express').Request} Request */
/** @typedef {import('express').Response} Response */
/** @typedef {import('../../../actions/index.js').LogIn} LogIn */
/** @typedef {import('../../../actions/index.js').LogOut} LogOut */
/** @typedef {import('../../../actions/index.js').CheckSession} CheckSession */
/** @typedef {import('../../session_cookie/index.js').SessionCookie} SessionCookie */
/** @typedef {import('../../responder/index.js').Responder} Responder */

/** Login, logout e "estou logado?" da área do administrador. */
export class SessionRoutes {
  /**
   * @param {{ logIn: LogIn, logOut: LogOut, checkSession: CheckSession }} actions
   * @param {SessionCookie} cookie
   * @param {Responder} responder
   */
  constructor(actions, cookie, responder) {
    this.actions = actions;
    this.cookie = cookie;
    this.responder = responder;
  }

  /** POST /api/login { password } */
  logIn() {
    /** @param {Request} req @param {Response} res */
    return (req, res) => this.responder.json(res, async () => {
      const token = await this.actions.logIn.execute(req.body?.password);
      this.cookie.set(res, token);
    });
  }

  /** POST /api/logout */
  logOut() {
    /** @param {Request} req @param {Response} res */
    return (req, res) => this.responder.json(res, () => {
      this.actions.logOut.execute(this.cookie.read(req));
      this.cookie.clear(res);
    });
  }

  /** GET /api/session → { admin } */
  session() {
    /** @param {Request} req @param {Response} res */
    return (req, res) => this.responder.json(res, () => ({ admin: this.actions.checkSession.execute(this.cookie.read(req)) }));
  }
}
