// @ts-check
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const LIFETIME_MS = 12 * 60 * 60 * 1000; // 12 horas

/** Sessões da área do administrador: confere a senha e guarda quem está logado (por um token). */
export class AdminSessions {
  /**
   * @param {string} password senha definida ao iniciar o servidor
   * @param {() => number} now relógio, como Date.now
   */
  constructor(password, now) {
    this.password = password;
    this.now = now;
    this.lifetimeMs = LIFETIME_MS;
    /** @type {Map<string, number>} token -> expira em */
    this.sessions = new Map();
  }

  /**
   * Compara em tempo constante (não dá pistas da senha pelo tempo de resposta).
   * @param {string} attempt
   */
  passwordMatches(attempt) {
    /** @param {string} s */
    const sha = (s) => createHash('sha256').update(s).digest();
    return timingSafeEqual(sha(attempt), sha(this.password));
  }

  /** Abre uma sessão e devolve o token dela. */
  open() {
    const token = randomBytes(32).toString('hex');
    this.sessions.set(token, this.now() + this.lifetimeMs);
    return token;
  }

  /** @param {string | null} token */
  close(token) {
    if (token) this.sessions.delete(token);
  }

  /** @param {string | null} token */
  isValid(token) {
    const expires = token ? this.sessions.get(token) : undefined;
    if (!token || !expires) return false;
    if (expires < this.now()) { this.sessions.delete(token); return false; }
    return true;
  }
}
