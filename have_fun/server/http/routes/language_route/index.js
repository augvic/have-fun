// @ts-check
/** @typedef {import('express').Request} Request */
/** @typedef {import('express').Response} Response */
/** @typedef {import('../../../../translations/index.js').Language} Language */

/**
 * GET /lang.js: script curto que as páginas carregam antes de tudo, marcando no <html> o idioma
 * escolhido ao iniciar o servidor (lang e data-language).
 */
export class LanguageRoute {
  /** @param {Language} language */
  constructor(language) {
    this.language = language;
  }

  handler() {
    const html = JSON.stringify(this.language === 'en' ? 'en' : 'pt-BR');
    const script = `document.documentElement.lang = ${html}; document.documentElement.dataset.language = ${JSON.stringify(this.language)};`;
    /** @param {Request} req @param {Response} res */
    return (req, res) => {
      res.set('Cache-Control', 'no-store').type('application/javascript').send(script);
    };
  }
}
