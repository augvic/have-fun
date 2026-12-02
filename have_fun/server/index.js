// @ts-check
// Servidor do Have Fun: raiz de composição (constrói e liga todos os componentes).
// Rodar: node have_fun/server/index.js (npm start / init.sh / init.bat)
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server as SocketServer } from 'socket.io';
import { Translations } from '../translations/index.js';
import {
  AddQuestion, CheckSession, ConnectPlayer, CreateMatch, DisconnectPlayer, ImportQuestions, JoinMatch,
  LeaveMatch, ListQuestions, LogIn, LogOut, PlayMatch, RemoveQuestion, ResumeMatch, UpdateProfile, UpdateQuestion,
} from './actions/index.js';
import { AdminSessions } from './admin_sessions/index.js';
import { AnswerJudge } from './answer_judge/index.js';
import { Broadcaster } from './broadcaster/index.js';
import { Configuration } from './configuration/index.js';
import { Http } from './http/index.js';
import { AdminGuard } from './http/admin_guard/index.js';
import { Responder } from './http/responder/index.js';
import { InfoRoute, LanguageRoute, QuestionRoutes, SessionRoutes } from './http/routes/index.js';
import { SessionCookie } from './http/session_cookie/index.js';
import { LanAddresses } from './lan_addresses/index.js';
import { Matches } from './matches/index.js';
import { Awards } from './matches/match/awards/index.js';
import { MatchView } from './matches/match/match_view/index.js';
import { SettingsParser } from './matches/match/settings_parser/index.js';
import { Players } from './players/index.js';
import { QuestionBank } from './question_bank/index.js';
import { QuestionDatabase } from './question_bank/question_database/index.js';
import { QuestionValidator } from './question_bank/question_validator/index.js';
import { SAMPLE_QUESTIONS } from './question_bank/sample_questions/index.js';
import { Randomness } from './randomness/index.js';
import { Realtime } from './realtime/index.js';
import { UserDataDirectory } from './user_data_directory/index.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROGRAM = path.dirname(HERE);              // have_fun/

export class Server {
  /** @param {Readonly<Record<string, string | undefined>>} env */
  constructor(env) {
    // ---------- configuração ----------
    const configuration = new Configuration(env);
    const translations = new Translations(configuration.language);
    const dataDirectory = new UserDataDirectory(process.platform, env, os.homedir(), configuration.dataDirectory).path();
    this.configuration = configuration;
    this.translations = translations;

    // ---------- infraestrutura ----------
    const randomness = new Randomness(Math.random);
    const bank = new QuestionBank(
      new QuestionDatabase(path.join(dataDirectory, 'have-fun.db')),
      new QuestionValidator(translations),
      SAMPLE_QUESTIONS[configuration.language],
      randomness,
      translations,
      console,
    );
    const lanAddresses = new LanAddresses(os.networkInterfaces);
    const sessions = new AdminSessions(configuration.adminPassword, Date.now);
    const players = new Players();
    const judge = new AnswerJudge();
    this.bank = bank;
    this.lanAddresses = lanAddresses;

    // ---------- HTTP (páginas e área do administrador) ----------
    const checkSession = new CheckSession(sessions);
    const responder = new Responder(translations, console);
    const cookie = new SessionCookie(sessions.lifetimeMs);
    const http = new Http(
      {
        session: new SessionRoutes({ logIn: new LogIn(sessions, translations), logOut: new LogOut(sessions), checkSession }, cookie, responder),
        questions: new QuestionRoutes({
          list: new ListQuestions(bank), add: new AddQuestion(bank), update: new UpdateQuestion(bank),
          remove: new RemoveQuestion(bank), import: new ImportQuestions(bank),
        }, responder),
        info: new InfoRoute(lanAddresses, configuration.port, responder),
        language: new LanguageRoute(configuration.language),
      },
      new AdminGuard(checkSession, cookie, responder, translations),
      { app: path.join(PROGRAM, 'app'), translations: path.join(PROGRAM, 'translations'), rules: path.join(PROGRAM, 'rules') },
    );
    // O socket.io precisa ser criado depois: ele envolve o tratador HTTP que já existe.
    const httpServer = createServer(http.app);
    this.httpServer = httpServer;

    // ---------- tempo real (partidas) ----------
    const io = new SocketServer(httpServer);
    const broadcaster = new Broadcaster(io);
    const matches = new Matches(players, broadcaster, {
      bank, judge, randomness, translations,
      settingsParser: new SettingsParser(),
      awards: new Awards(translations),
      view: new MatchView(judge),
    });
    const realtimeActions = {
      connectPlayer: new ConnectPlayer(players, matches),
      resumeMatch: new ResumeMatch(players, matches),
      disconnectPlayer: new DisconnectPlayer(players, matches),
      updateProfile: new UpdateProfile(players, matches),
      createMatch: new CreateMatch(players, matches, translations),
      joinMatch: new JoinMatch(players, matches, translations),
      leaveMatch: new LeaveMatch(matches),
      playMatch: new PlayMatch(matches, translations),
    };
    this.realtime = new Realtime(io, broadcaster, realtimeActions, translations, console);
  }

  start() {
    this.bank.load();
    this.realtime.start();
    const { port, adminPassword, language } = this.configuration;
    this.httpServer.listen(port, '0.0.0.0', () => this.banner(port, adminPassword, language));
  }

  /**
   * Endereços para jogar e para o admin, no terminal.
   * @param {number} port
   * @param {string} adminPassword
   * @param {import('../translations/index.js').Language} language
   */
  banner(port, adminPassword, language) {
    const { t } = this.translations;
    /** @param {string} s */
    const col = (s) => s.padEnd(22);
    console.log(`\n${t('🎉 Have Fun rodando!')}\n`);
    console.log(`   ${col(t('Neste computador:'))}http://localhost:${port}`);
    for (const ip of this.lanAddresses.list()) console.log(`   ${col(t('Na rede local:'))}http://${ip}:${port}`);
    console.log(`\n   ${t('Gerenciar perguntas:')} /admin  (${t('senha')}: ${adminPassword === 'admin' ? t('admin — mude com ADMIN_PASSWORD=...') : t('definida em ADMIN_PASSWORD')})`);
    console.log(`   ${t('Idioma:')} ${language === 'en' ? 'English' : 'Português'}\n`);
  }
}

if (import.meta.main) new Server(process.env).start();
