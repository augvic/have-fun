// @ts-check
/** @typedef {import('express').Request} Request */
/** @typedef {import('express').Response} Response */
/** @typedef {import('../../../actions/index.js').ListQuestions} ListQuestions */
/** @typedef {import('../../../actions/index.js').AddQuestion} AddQuestion */
/** @typedef {import('../../../actions/index.js').UpdateQuestion} UpdateQuestion */
/** @typedef {import('../../../actions/index.js').RemoveQuestion} RemoveQuestion */
/** @typedef {import('../../../actions/index.js').ImportQuestions} ImportQuestions */
/** @typedef {import('../../responder/index.js').Responder} Responder */

/**
 * Cadastro de perguntas (/api/admin/…, só com sessão de administrador).
 * @typedef {{ list: ListQuestions, add: AddQuestion, update: UpdateQuestion, remove: RemoveQuestion, import: ImportQuestions }} QuestionActions
 */

export class QuestionRoutes {
  /**
   * @param {QuestionActions} actions
   * @param {Responder} responder
   */
  constructor(actions, responder) {
    this.actions = actions;
    this.responder = responder;
  }

  /** GET /api/admin/questions */
  list() {
    /** @param {Request} req @param {Response} res */
    return (req, res) => this.responder.json(res, () => this.actions.list.execute());
  }

  /** POST /api/admin/questions */
  add() {
    /** @param {Request} req @param {Response} res */
    return (req, res) => this.responder.json(res, () => this.actions.add.execute(req.body));
  }

  /** PUT /api/admin/questions/:id */
  update() {
    /** @param {import('express').Request<{ id: string }>} req @param {Response} res */
    return (req, res) => this.responder.json(res, () => this.actions.update.execute(req.params.id, req.body));
  }

  /** DELETE /api/admin/questions/:id */
  remove() {
    /** @param {import('express').Request<{ id: string }>} req @param {Response} res */
    return (req, res) => this.responder.json(res, () => { this.actions.remove.execute(req.params.id); });
  }

  /** GET /api/admin/export: baixa todas como arquivo. */
  exportFile() {
    /** @param {Request} req @param {Response} res */
    return (req, res) => this.responder.json(res, () => {
      res.setHeader('Content-Disposition', 'attachment; filename="perguntas.json"');
      return this.actions.list.execute();
    });
  }

  /** POST /api/admin/import { questions, mode: 'replace' | 'merge' } → { imported } */
  importFile() {
    /** @param {Request} req @param {Response} res */
    return (req, res) => this.responder.json(res, () => ({
      imported: this.actions.import.execute(req.body?.questions, req.body?.mode === 'replace'),
    }));
  }
}
