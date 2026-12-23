#!/usr/bin/env bash
# Pubblica sul sito del Coro Mannu i commit già fatti sul ramo corrente:
# allinea a main, fa il push, apre la PR (bozza -> pronta), la unisce e aspetta che sia online.
#
# uso (dalla radice del repository, dopo git commit):
#   pubblica.sh --titolo "Aggiunge lo spartito di X" --corpo corpo_pr.md \
#               --controlla spartiti/x.abc [--cerca "testo atteso nel file online"] [--non-unire]
#
# --controlla  percorso del sito da verificare online (es. spartiti/x.abc o data/catalogo.json)
# --cerca      testo che deve comparire in quel file online (es. il nome del nuovo spartito)
# --non-unire  si ferma alla PR pronta (per quando l'utente vuole guardarla prima)
# Usa solo "gh api" REST. Il proprietario del sito ha chiesto di portare sempre a termine
# push, PR e unione senza lasciargli passaggi manuali.
set -euo pipefail
REPO=Coro-Mannu/coro-mannu.github.io
SITO=https://coro-mannu.github.io
TITOLO=""; CORPO=""; CONTROLLA=""; CERCA=""; UNISCI=1
while [ $# -gt 0 ]; do
  case "$1" in
    --titolo) TITOLO=$2; shift 2;;
    --corpo) CORPO=$2; shift 2;;
    --controlla) CONTROLLA=$2; shift 2;;
    --cerca) CERCA=$2; shift 2;;
    --non-unire) UNISCI=0; shift;;
    *) echo "opzione sconosciuta: $1"; exit 2;;
  esac
done
[ -n "$TITOLO" ] && [ -f "$CORPO" ] || { echo "servono --titolo e --corpo <file>"; exit 2; }
RAMO=$(git rev-parse --abbrev-ref HEAD)
[ "$RAMO" != main ] || { echo "sei su main: lavora su un ramo"; exit 2; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "ci sono modifiche non committate"; git status --short; exit 2; }

git fetch -q origin main
git merge -q --no-edit origin/main || { echo "conflitto con main: risolvilo e rilancia"; exit 1; }
for i in 1 2 3 4; do
  git -c push.negotiate=true push -q -u origin "$RAMO" && break
  [ $i = 4 ] && { echo "push fallito"; exit 1; }
  sleep $((2 ** i))
done

N=$(gh api "repos/$REPO/pulls?head=${REPO%%/*}:$RAMO&state=open" --jq '.[0].number // empty')
if [ -z "$N" ]; then
  N=$(gh api "repos/$REPO/pulls" -X POST -f title="$TITOLO" -f head="$RAMO" -f base=main -F draft=true -F body=@"$CORPO" --jq .number)
  echo "PR #$N aperta"
else
  echo "PR #$N già aperta: aggiornata col push"
fi
[ $UNISCI = 1 ] || { echo "https://github.com/$REPO/pull/$N"; exit 0; }
# "pronta per la revisione": nelle sessioni cloud di Claude c'è l'indirizzo ccr/, su un computer
# normale (es. Qwen Code) si usa "gh pr ready". Una PR in bozza non si può unire.
gh api -X POST "repos/$REPO/pulls/$N/ccr/ready_for_review" >/dev/null 2>&1 \
  || gh pr ready "$N" -R "$REPO" >/dev/null 2>&1 || true
sleep 3
for i in 1 2 3 4 5; do
  if [ "$(gh api -X PUT "repos/$REPO/pulls/$N/merge" -f merge_method=merge --jq .merged 2>/dev/null)" = true ]; then
    echo "PR #$N unita"; break
  fi
  [ $i = 5 ] && { echo "unione non riuscita: guarda https://github.com/$REPO/pull/$N"; exit 1; }
  sleep $((3 * i))
done

if [ -n "$CONTROLLA" ]; then
  echo "attendo che $SITO/$CONTROLLA sia online…"
  for i in $(seq 1 60); do
    if curl -sf "$SITO/$CONTROLLA?nocache=$RANDOM" -o "${TMPDIR:-/tmp}/pubblica_$$" && { [ -z "$CERCA" ] || grep -qF -- "$CERCA" "${TMPDIR:-/tmp}/pubblica_$$"; }; then
      echo "online: $SITO/$CONTROLLA"; rm -f "${TMPDIR:-/tmp}/pubblica_$$"; exit 0
    fi
    sleep 10
  done
  echo "dopo 10 minuti non risulta ancora online: controlla GitHub Pages"; exit 1
fi
