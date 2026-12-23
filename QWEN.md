# Sito del Coro Mannu — istruzioni per Qwen Code

Questo repository è il sito del Coro Mannu (https://coro-mannu.github.io/), l'archivio del repertorio
di un coro maschile sardo: per ogni brano testo, spartito digitale da leggere e ascoltare voce per voce,
tracce audio per voce e storia del brano. Lo usano i coristi per studiare.

Il metodo di lavoro completo è nella skill `sito-coro-mannu` per Qwen
(`.qwen/skills/sito-coro-mannu/SKILL.md`), importata qui sotto: strumenti, comandi, procedure per ogni
richiesta, verifica degli spartiti, pubblicazione, resoconto. Seguila alla lettera. Gli script sono in
`.claude/skills/sito-coro-mannu/scripts/`.

@.qwen/skills/sito-coro-mannu/SKILL.md

## Prima volta su questo computer

`bash .claude/skills/sito-coro-mannu/installa.sh` installa e controlla tutto (Python con numpy e Pillow,
Node con Playwright e Chromium, pdftoppm, ffmpeg, gh, Qwen Code). Se un controllo dice NO, sistemalo prima
di lavorare. `gh auth login` va fatto una volta con un account che può scrivere sul repository del sito.

Come comportarsi con chi ti scrive, regole permanenti ed errori da non ripetere: sezioni 2, 8.1 e 13 della skill.
