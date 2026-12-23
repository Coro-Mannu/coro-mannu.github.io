#!/usr/bin/env bash
# Installa sul computer tutto quello che serve per lavorare sul sito del Coro Mannu con un
# assistente da terminale (Qwen Code, o Claude Code in locale): programmi di sistema, librerie
# Python e Node, il browser per le prove, e (se manca) Qwen Code stesso.
#
# uso, dalla radice del repository clonato:
#   bash .claude/skills/sito-coro-mannu/installa.sh            # installa e controlla
#   bash .claude/skills/sito-coro-mannu/installa.sh --controlla # controlla soltanto
#
# Funziona su macOS (con Homebrew), Ubuntu/Debian, Fedora. Su Windows usalo dentro WSL (Ubuntu).
# Può chiedere la password (sudo) per i programmi di sistema. Si può rilanciare quante volte si vuole.
set -uo pipefail
SKILL="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$SKILL/../../.." && pwd)"
SOLO_CONTROLLO=0; [ "${1:-}" = "--controlla" ] && SOLO_CONTROLLO=1
ok()   { printf '  \033[32mOK\033[0m  %s\n' "$*"; }
male() { printf '  \033[31mNO\033[0m  %s\n' "$*"; PROBLEMI=$((PROBLEMI+1)); }
PROBLEMI=0

installa_sistema() {
  if [ "$(uname)" = Darwin ]; then
    command -v brew >/dev/null || { echo "Serve Homebrew: https://brew.sh (poi rilancia)"; exit 1; }
    brew install git gh node python poppler ffmpeg
  elif command -v apt-get >/dev/null; then
    sudo apt-get update
    sudo apt-get install -y git curl python3 python3-pip python3-venv python3-numpy python3-pil poppler-utils ffmpeg
    if ! command -v gh >/dev/null; then
      sudo apt-get install -y gh || {
        curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg
        echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
          | sudo tee /etc/apt/sources.list.d/github-cli.list >/dev/null
        sudo apt-get update && sudo apt-get install -y gh; }
    fi
    if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
      curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt-get install -y nodejs
    fi
  elif command -v dnf >/dev/null; then
    sudo dnf install -y git gh nodejs python3 python3-pip python3-numpy python3-pillow poppler-utils ffmpeg-free
  else
    echo "Sistema non riconosciuto: installa a mano git, gh, Node 22+, Python 3 con numpy e Pillow, poppler (pdftoppm), ffmpeg."
  fi
}

if [ $SOLO_CONTROLLO = 0 ]; then
  echo "== Programmi di sistema"; installa_sistema
  echo "== Librerie Python (numpy, Pillow)"
  python3 -c "import numpy, PIL" 2>/dev/null || python3 -m pip install --user numpy pillow \
    || python3 -m pip install --user --break-system-packages numpy pillow
  echo "== Playwright e Chromium (per le prove degli spartiti)"
  (cd "$SKILL" && npm install --no-audit --no-fund && npx playwright install chromium)
  [ "$(uname)" = Linux ] && (cd "$SKILL" && sudo npx playwright install-deps chromium) || true
  echo "== Qwen Code"
  command -v qwen >/dev/null || npm install -g @qwen-code/qwen-code@latest \
    || sudo npm install -g @qwen-code/qwen-code@latest
fi

echo; echo "== Controllo"
for p in git gh node python3 pdftoppm ffmpeg curl; do command -v $p >/dev/null && ok "$p" || male "$p mancante"; done
command -v node >/dev/null && { v=$(node -p 'process.versions.node.split(".")[0]'); [ "$v" -ge 22 ] && ok "Node $v" || male "Node $v: serve la 22 o più (per Qwen Code)"; }
python3 -c "import numpy, PIL" 2>/dev/null && ok "numpy e Pillow" || male "numpy/Pillow per python3"
(cd "$SKILL/scripts" && node -e "require('playwright').chromium.launch().then(b=>b.close())" >/dev/null 2>&1) \
  && ok "Playwright con Chromium" || male "Playwright/Chromium: rilancia senza --controlla"
command -v qwen >/dev/null && ok "Qwen Code ($(qwen --version 2>/dev/null | head -1))" || male "Qwen Code (npm install -g @qwen-code/qwen-code@latest)"
if gh auth status >/dev/null 2>&1; then
  gh api repos/Coro-Mannu/coro-mannu.github.io --jq '.permissions.push' 2>/dev/null | grep -q true \
    && ok "GitHub: accesso con permesso di scrittura al sito" || male "GitHub: l'account collegato non può scrivere su Coro-Mannu/coro-mannu.github.io"
else
  male "GitHub non collegato: esegui  gh auth login  (GitHub.com, HTTPS, accesso dal browser)"
fi
[ -n "$(git -C "$REPO" config user.name)" ] && [ -n "$(git -C "$REPO" config user.email)" ] \
  && ok "git: nome ed email impostati" || male "git: imposta  git config --global user.name \"Nome\"  e  user.email"
(cd "$REPO" && node .claude/skills/sito-coro-mannu/scripts/verifica_spartito.js babbu-nostru >/dev/null 2>&1) \
  && ok "prova completa: verifica di uno spartito del sito" || male "la verifica di prova (babbu-nostru) non funziona: rilancia e guarda gli errori"
echo
if [ $PROBLEMI = 0 ]; then
  echo "Tutto pronto. Apri il terminale nella cartella del sito e scrivi:  qwen"
  echo "Al primo avvio Qwen Code chiede l'accesso (account Qwen o chiave API) e un modello che veda le immagini."
else
  echo "$PROBLEMI cose da sistemare (sopra, con NO)."; exit 1
fi
