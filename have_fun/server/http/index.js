// @ts-check
import path from 'node:path';
import express from 'express';

/** @typedef {import('express').Request} Request */
/** @typedef {import('express').Response} Response */
/** @typedef {import('./routes/index.js').SessionRoutes} SessionRoutes */
/** @typedef {import('./routes/index.js').QuestionRoutes} QuestionRoutes */
/** @typedef {import('./routes/index.js').InfoRoute} InfoRoute */
/** @typedef {import('./routes/index.js').LanguageRoute} LanguageRoute */
/** @typedef {import('./admin_guard/index.js').AdminGuard} AdminGuard */

/**
 * @typedef {{
 *   app: string,           // páginas do navegador (have_fun/app)
 *   translations: string,  // traduções, usadas também pelas páginas
 *   rules: string,         // regras do jogo, usadas também pelas páginas
 * }} PublicDirectories
 */

/**
 * O lado HTTP do servidor: a lista completa de endereços (páginas, API do administrador,
 * arquivos estáticos) registrada num lugar só.
 */
export class Http {
  /**
   * @param {{ session: SessionRoutes, questions: QuestionRoutes, info: InfoRoute, language: LanguageRoute }} routes
   * @param {AdminGuard} guard
   * @param {PublicDirectories} directories
   */
  constructor(routes, guard, directories) {
    const app = express();
    app.use(express.json({ limit: '5mb' }));

    // Páginas: o jogo em "/" e a área do administrador em "/admin" (pública: mostra o login).
    app.get('/', this.page(path.join(directories.app, 'game', 'index.html')));
    app.get(['/admin', '/admin/'], this.page(path.join(directories.app, 'admin', 'index.html')));
    app.get('/lang.js', routes.language.handler());

    // Sessão do administrador.
    app.post('/api/login', routes.session.logIn());
    app.post('/api/logout', routes.session.logOut());
    app.get('/api/session', routes.session.session());

    // Dados do administrador: exigem sessão.
    app.use('/api/admin', guard.handler());
    app.get('/api/admin/questions', routes.questions.list());
    app.post('/api/admin/questions', routes.questions.add());
    app.put('/api/admin/questions/:id', routes.questions.update());
    app.delete('/api/admin/questions/:id', routes.questions.remove());
    app.get('/api/admin/export', routes.questions.exportFile());
    app.post('/api/admin/import', routes.questions.importFile());

    app.get('/api/info', routes.info.handler());

    // Código e arquivos das páginas (módulos ES carregados direto pelo navegador).
    app.use('/translations', express.static(directories.translations));
    app.use('/rules', express.static(directories.rules));
    app.use(express.static(directories.app));

    this.app = app;
  }

  /**
   * @param {string} file
   * @returns {(req: Request, res: Response) => void}
   */
  page(file) {
    return (req, res) => res.sendFile(file);
  }
}
