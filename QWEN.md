# Sito del Coro Mannu — istruzioni per Qwen Code

Questo repository è il sito del Coro Mannu (https://coro-mannu.github.io/), l'archivio del repertorio
di un coro maschile sardo: per ogni brano testo, spartito digitale da leggere e ascoltare voce per voce,
tracce audio per voce e storia del brano. Lo usano i coristi per studiare.

Il metodo di lavoro completo è nella skill `sito-coro-mannu` (la stessa che usa Claude), importata qui sotto.
Seguila alla lettera: i file in `.claude/skills/sito-coro-mannu/references/` leggili quando la skill lo dice,
gli script sono in `.claude/skills/sito-coro-mannu/scripts/` (qui `<skill>` = `.claude/skills/sito-coro-mannu`).

@.claude/skills/sito-coro-mannu/SKILL.md

## Prima volta su questo computer

`bash .claude/skills/sito-coro-mannu/installa.sh` installa e controlla tutto (Python con numpy e Pillow,
Node con Playwright e Chromium, pdftoppm, ffmpeg, gh, Qwen Code). Se un controllo dice NO, sistemalo prima
di lavorare. `gh auth login` va fatto una volta con un account che può scrivere sul repository del sito.

## Come lavorare con chi ti scrive

- Rispondi in italiano, diretto e informale. Vai al punto ed esegui.
- Porta il lavoro fino in fondo, cioè fino a quando è online e l'hai visto online: commit, PR, unione e
  controllo li fai tu con `pubblica.sh`, senza chiedere conferme intermedie.
- Chiedi **prima** di cancellare qualcosa: un brano, una traccia o uno spartito che non è una sostituzione
  richiesta. Se una richiesta di cancellare è ambigua («cancellalo»), cancella solo la cosa di cui si stava
  parlando e chiedi conferma per il resto.
- I dati personali di chi ti scrive non vanno nel repository (è pubblico), né in commit, PR o servizi esterni.
- Il resoconto finale va fatto come dice la skill: breve, senza gergo tecnico, con i punti dubbi da far
  controllare al maestro.

## Differenze rispetto a Claude

- **Ramo**: parti da `main` aggiornato (`git fetch origin main && git switch -c qwen/<argomento> origin/main`)
  e lavora su quel ramo, mai su `main`. Non servono righe di attribuzione nei commit.
- **Immagini delle partiture**: per trascrivere devi vedere le immagini tu stesso, quindi serve un modello Qwen
  con visione (VL) come modello principale. Se il modello è solo testo e le immagini ti arrivano come
  descrizione dal "vision model", **non trascrivere**: di' che per gli spartiti serve un modello con visione
  (`/model`) e fermati. Uno spartito letto da una descrizione è sbagliato di sicuro.
- **Seconda lettura indipendente**: affidala a un sottoagente (strumento dei subagent di Qwen Code) dandogli
  solo le immagini dei sistemi, `references/trascrizione.md` e `references/abc.md`, non la prima trascrizione.
  Se non puoi, falla in una sessione nuova senza aprire il primo file.
- **File da mandare** (foglio di confronto per il maestro): non hai uno strumento per inviarli. Scrivi il
  percorso completo del PDF nel resoconto.
- **Pubblicare**: `pubblica.sh` funziona anche qui, perché usa `gh pr ready` per togliere la bozza.

## Regole imparate lavorando con il coro

- **Spartito**: si trascrive quello del maestro, cioè quello delle tracce. Una partitura trovata in rete può
  essere un altro arrangiamento, quindi prima confrontala con le tracce (`scripts/note_audio.py`). Se non
  corrisponde non si pubblica.
  Esempio (Notte de Chelu, dicembre 2026): nelle tracce la melodia ce l'hanno i tenori secondi in Sol, nella
  partitura trovata in rete i baritoni in Re. Era un altro arrangiamento e l'utente l'ha fatto cancellare.
- **Elenco dei brani**: il sito lo ordina sempre alfabeticamente da solo, e l'ordinamento non va tolto.
- **Testi**: vanno presi da fonti affidabili, da citare nel resoconto. Autori e armonizzatori non si
  inventano: se mancano, lasciali fuori e chiedili.
- **File da aggiungere**: mai `git add -A`. Aggiungi solo i file toccati, niente file di lavoro nel repository.
