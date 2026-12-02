// @ts-check

/**
 * Erro cuja mensagem é segura para mostrar a quem fez o pedido (regra do jogo violada, dado
 * inválido…). Qualquer outro erro é registrado no log e trocado por uma mensagem genérica.
 */
export class PublicError extends Error {
  /**
   * @param {string} message já traduzida
   * @param {number} [status] status HTTP quando a falha chega por uma rota
   */
  constructor(message, status = 400) {
    super(message);
    this.name = 'PublicError';
    this.status = status;
  }
}
