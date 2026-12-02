// @ts-check
/** @typedef {import('node:os').NetworkInterfaceInfo} NetworkInterfaceInfo */
/** @typedef {() => NodeJS.Dict<NetworkInterfaceInfo[]>} InterfaceReader */

/** Endereços IPv4 deste computador na rede local (para os outros entrarem no jogo). */
export class LanAddresses {
  /** @param {InterfaceReader} readInterfaces como os.networkInterfaces */
  constructor(readInterfaces) {
    this.readInterfaces = readInterfaces;
  }

  /** @returns {string[]} */
  list() {
    /** @type {string[]} */
    const out = [];
    for (const list of Object.values(this.readInterfaces())) {
      for (const i of list || []) if (i.family === 'IPv4' && !i.internal) out.push(i.address);
    }
    return out;
  }
}
