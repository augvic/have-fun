#!/usr/bin/env bash
# Inicia o Have Fun / Starts Have Fun:
# escolhe o idioma, confere o Node.js, instala as dependências (1ª vez),
# pede a senha do admin e sobe o servidor.
#
# Uso / Usage:  ./init.sh
#               PORT=4000 ./init.sh          (outra porta / other port; padrão / default 3000)
#               HAVEFUN_LANG=en ./init.sh    (pula a pergunta de idioma / skips the language question)
set -e
cd "$(dirname "$0")"

echo ""
echo "🎉 Have Fun"
echo ""

# Idioma / Language
if [ "$HAVEFUN_LANG" != "pt" ] && [ "$HAVEFUN_LANG" != "en" ]; then
  echo "🌐 Idioma / Language:"
  echo "   1) Português"
  echo "   2) English"
  while true; do
    read -r -p "   > " opt
    case "$opt" in
      ""|1) HAVEFUN_LANG=pt; break ;;
      2) HAVEFUN_LANG=en; break ;;
      *) echo "   1 ou/or 2" ;;
    esac
  done
  echo ""
fi
export HAVEFUN_LANG

if [ "$HAVEFUN_LANG" = "en" ]; then
  MSG_NO_NODE="❌ Node.js not found. Install it from https://nodejs.org and run this script again."
  MSG_INSTALL="📦 Installing dependencies (first run only)..."
  MSG_PASS="🔒 Admin password: "
  MSG_EMPTY="   The password can't be empty."
else
  MSG_NO_NODE="❌ Node.js não encontrado. Instale em https://nodejs.org e rode este script de novo."
  MSG_INSTALL="📦 Instalando dependências (só na primeira vez)..."
  MSG_PASS="🔒 Senha do admin: "
  MSG_EMPTY="   A senha não pode ficar vazia."
fi

if ! command -v node >/dev/null 2>&1; then
  echo "$MSG_NO_NODE"
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "$MSG_INSTALL"
  npm install --no-fund --no-audit
  echo ""
fi

# Senha do admin (não aparece na tela enquanto digita) / Admin password (hidden while typing)
while true; do
  read -r -s -p "$MSG_PASS" ADMIN_PASSWORD
  echo ""
  if [ -n "$ADMIN_PASSWORD" ]; then break; fi
  echo "$MSG_EMPTY"
done

export ADMIN_PASSWORD
exec node have_fun/server/index.js
