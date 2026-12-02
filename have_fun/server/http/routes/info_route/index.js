// @ts-check
/** @typedef {import('express').Request} Request */
/** @typedef {import('express').Response} Response */
/** @typedef {import('../../../lan_addresses/index.js').LanAddresses} LanAddresses */
/** @typedef {import('../../responder/index.js').Responder} Responder */

/** GET /api/info → { urls }: endereços para os outros entrarem pela rede local. */
export class InfoRoute {
  /**
   * @param {LanAddresses} lanAddresses
   * @param {number} port
   * @param {Responder} responder
   */
  constructor(lanAddresses, port, responder) {
    this.lanAddresses = lanAddresses;
    this.port = port;
    this.responder = responder;
  }

  handler() {
    /** @param {Request} req @param {Response} res */
    return (req, res) => this.responder.json(res, () => ({ urls: this.lanAddresses.list().map((ip) => `${ip}:${this.port}`) }));
  }
}
