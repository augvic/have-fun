// @ts-check
import { Translations } from '../../translations/index.js';

/** @typedef {import('../../translations/index.js').Language} Language */

/**
 * Configuração do servidor, lida uma única vez das variáveis de ambiente
 * (definidas pelo init.sh / init.bat ou à mão).
 */
export class Configuration {
  /** @param {Readonly<Record<string, string | undefined>>} env */
  constructor(env) {
    /** Porta HTTP (PORT, padrão 3000). */
    this.port = Number(env.PORT) || 3000;
    /** Senha da área do administrador (ADMIN_PASSWORD, padrão "admin"). */
    this.adminPassword = env.ADMIN_PASSWORD || 'admin';
    /** Idioma do app (HAVEFUN_LANG = "pt" ou "en", padrão "pt"). @type {Language} */
    this.language = Translations.isLanguage(env.HAVEFUN_LANG) ? env.HAVEFUN_LANG : 'pt';
    /** Pasta de dados escolhida à mão (DATA_DIR); vazio = pasta de dados do usuário no sistema. */
    this.dataDirectory = env.DATA_DIR || null;
  }
}
