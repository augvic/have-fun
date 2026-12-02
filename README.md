# 🎉 Have Fun

Jogo multijogador de perguntas, imitações e desenhos para jogar na rede local.

## Como rodar

O jeito mais fácil é usar o script de inicialização. Ele pergunta o **idioma** (Português ou English), confere o Node.js, instala as dependências na primeira vez, pede a senha do admin (sem mostrar na tela) e sobe o servidor:

- **Linux / Mac:** `./init.sh`
- **Windows:** dois cliques em `init.bat` (ou rode `init.bat` no terminal)

Ou manualmente:

```bash
npm install
ADMIN_PASSWORD=minhasenha npm start
```

Ao clonar o repositório, traga também o submódulo da arquitetura (`git clone --recurse-submodules`, ou `git submodule update --init` depois).

O terminal mostra o endereço da rede (ex.: `http://192.168.100.253:3000`). Todos que estiverem no mesmo Wi-Fi/rede acessam esse endereço pelo celular ou computador.

- **Porta**: `PORT=4000 ./init.sh` (Windows: `set PORT=4000` antes de rodar o `init.bat`); padrão 3000
- **Senha do admin**: pedida pelo script; rodando manualmente sem `ADMIN_PASSWORD`, a senha é `admin`
- **Idioma**: escolhido no script (vale para o jogo, o admin e as mensagens do servidor). Manualmente: `HAVEFUN_LANG=en npm start` (`pt` é o padrão). As perguntas cadastradas não são traduzidas; na primeira execução em inglês, as perguntas de exemplo já vêm em inglês. Os textos ficam em `have_fun/translations/`.
- Se outros aparelhos não conseguirem acessar, libere a porta no firewall (ex.: `sudo ufw allow 3000/tcp`).

## Gerenciar perguntas

Acesse `/admin` e digite a senha do admin (a sessão fica salva por 12 horas; botão *Sair* no topo). Ali dá para criar, editar, excluir, exportar e importar perguntas.
Elas ficam num banco SQLite (`have-fun.db`, usando o SQLite que já vem com o Node — não precisa instalar nada) fora do projeto, na pasta de dados do usuário de cada sistema:

| Sistema | Pasta |
|---|---|
| Linux | `~/.local/share/have-fun/` (ou `$XDG_DATA_HOME/have-fun/`) |
| Windows | `%APPDATA%\Have Fun\` (`C:\Users\<você>\AppData\Roaming\Have Fun`) |
| Mac | `~/Library/Application Support/Have Fun/` |

Outra pasta: `DATA_DIR=/caminho`. Na primeira execução o banco é criado com perguntas de exemplo no idioma escolhido.

| Tipo | Como funciona |
|---|---|
| 🔤 Múltipla escolha | 2 a 6 alternativas, uma correta. |
| ✍️ Complete a frase | Use `___` no texto para cada lacuna. Respostas alternativas separadas por `;`. Acentos, maiúsculas e pequenos erros de digitação são tolerados. |
| 🎭 Imitação | Cada jogador, na sua vez, recebe em segredo algo para imitar; os outros escrevem palpites. |
| 🎨 Desenho | Cada jogador, na sua vez, recebe em segredo algo para desenhar num quadro que todos veem ao vivo; os outros escrevem palpites. |

## Regras

- **Lobby**: alguém cria a partida (nº de jogadores, rodadas, quais categorias entram e o tempo de cada uma). Quando a sala enche e todos clicam em *Pronto*, o jogo começa. Na sala de espera, o dono pode ajustar o nº de jogadores, ligar/desligar categorias (pelo menos uma fica ativa) e os tempos. O modal de criar e a sala de espera mostram a **duração estimada** da partida (rodadas × tempos de cada categoria; nas rodadas de imitação/desenho cada jogador tem sua vez).
- **Menu ⋮ da partida**: todos podem *Sair da partida*; só o dono pode *Encerrar* (na sala de espera fecha a sala; durante o jogo vai direto para o resultado final).
- **Rodadas**: cada rodada sorteia uma das categorias ativas (nunca a mesma duas vezes seguidas, se houver outra).
- **Pontos**: acerto = **+100**; o primeiro a acertar ganha **+25** ⚡.
- **Imitação e Desenho**: o palpite precisa ser **exatamente** a resposta (só maiúsculas, acentos, pontuação e espaços extras são ignorados). Quem acerta pontua na hora. Palpites parecidos mostram “🔥 Você está perto!”. Quem imita/desenha ganha **+50** por pessoa que acertou. Quem adivinha vê um molde com a quantidade de letras.
- **Dicas**: cada imitação/desenho pode ter uma ou mais dicas (cadastradas no admin, em ordem). Se ninguém estiver acertando, quem está na vez clica em *Dar dica* e a próxima dica aparece para todos. Cada dica revelada corta os pontos pela metade: sem dica 100 (+25 para o primeiro), 1 dica 50, 2 dicas 25… (os pontos de quem imita/desenha também caem pela metade).
- **Prêmios finais** (+150 cada): 🧠 Gênio, ⚡ Relâmpago, 🎭 Estrela do Teatro, 🎨 Grande Artista.

Tema claro/escuro: botão 🌙/☀️ no topo (fica salvo no navegador).

Sons: efeitos sintetizados no navegador (sem arquivos de áudio) para cliques, contagem regressiva, início de rodada, acerto/erro, "está perto", dicas, placar e fim de jogo. Botão 🔊/🔇 no topo liga/desliga (fica salvo no navegador).

Dica para testar sozinho: abra `http://localhost:3000/?jogador=2` em outra aba para ter um segundo jogador.

## Desenvolvimento

O código segue a [Fractal Component Architecture](fractal-component-architecture/README.md) (submódulo `fractal-component-architecture/`): cada componente é uma pasta com seu `index.js`, e a árvore de pastas é a arquitetura. JavaScript puro (módulos ES, sem etapa de build), com tipos em JSDoc checados pelo TypeScript em modo estrito.

```text
have-fun/                 nível de desenvolvimento (scripts, package.json, tsconfig, testes)
├── tests/bot_players/    jogadores automáticos para testar partidas
└── have_fun/             o software
    ├── server/           servidor Node (index.js = raiz de composição): partidas, perguntas, admin, HTTP e socket.io
    ├── app/              páginas do navegador (index.js = raiz de composição): game/ (jogo) e admin/
    ├── translations/     textos em português (chave) e inglês — usados pelo servidor e pelas páginas
    ├── rules/            regras do jogo (tempos, pontos, categorias) — usadas pelo servidor e pelas páginas
    └── entities/         formatos dos dados trocados entre servidor e páginas (só tipos)
```

- `npm run check` — checa os tipos do servidor e das páginas.
- `npm run bots` — dois bots entram na primeira partida aberta e jogam sozinhos. `npm run bots -- --host 3 --rounds 4 --categories multiple,draw` cria uma partida de 3 bots.
