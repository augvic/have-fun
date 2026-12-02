// @ts-check
import path from 'node:path';

/**
 * Pasta onde ficam os dados criados enquanto o jogo roda (o banco de perguntas): fora do
 * repositório, na pasta de dados do usuário de cada sistema.
 *   Windows: %APPDATA%\Have Fun (AppData\Roaming)   macOS: ~/Library/Application Support/Have Fun
 *   Linux:   $XDG_DATA_HOME/have-fun (ou ~/.local/share/have-fun)
 */
export class UserDataDirectory {
  /**
   * @param {NodeJS.Platform} platform
   * @param {Readonly<Record<string, string | undefined>>} env
   * @param {string} home pasta pessoal do usuário
   * @param {string | null} override pasta escolhida na configuração (tem prioridade)
   */
  constructor(platform, env, home, override) {
    this.platform = platform;
    this.env = env;
    this.home = home;
    this.override = override;
  }

  path() {
    if (this.override) return path.resolve(this.override);
    if (this.platform === 'win32') return path.join(this.env.APPDATA || path.join(this.home, 'AppData', 'Roaming'), 'Have Fun');
    if (this.platform === 'darwin') return path.join(this.home, 'Library', 'Application Support', 'Have Fun');
    return path.join(this.env.XDG_DATA_HOME || path.join(this.home, '.local', 'share'), 'have-fun');
  }
}
