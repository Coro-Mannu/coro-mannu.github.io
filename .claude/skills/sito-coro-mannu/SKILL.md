---
name: sito-coro-mannu
description: Aggiorna il sito del Coro Mannu (coro-mannu.github.io, repository Coro-Mannu/coro-mannu.github.io), l'archivio del repertorio del coro maschile sardo con spartiti digitali ascoltabili per voce, testi, tracce audio e storie dei brani. Usala ogni volta che l'utente manda uno spartito (PDF, foto, scansione) da trascrivere e mettere online, chiede di aggiungere o correggere il testo, il sottotitolo o gli autori di un brano, di collegare tracce audio per voce (file o link), un PDF o le indicazioni, di sostituire una versione di uno spartito, di correggere note, oppure di cambiare come funziona il lettore degli spartiti (voci, tasti di ascolto, velocità). Vale anche se l'utente non nomina il sito ma parla del coro, del repertorio, di "metti questa", "procedi con questa", "carica lo spartito", "sostituisci con questa versione" mandando musica corale.
---

# Sito del Coro Mannu

Il sito è un archivio statico (GitHub Pages) che il coro usa per studiare: ogni brano ha testo da cantare, spartito digitale che si legge e si ascolta voce per voce, tracce audio, indicazioni e una "storia del brano". Chi lo usa sono coristi, non musicisti di professione: lo spartito deve essere **identico al PDF del maestro**, perché è su quello che si prova, e ogni dubbio va detto chiaramente invece di essere "aggiustato".

L'utente scrive in italiano, informale, e vuole che il lavoro sia portato a termine fino alla pubblicazione online senza lasciargli passaggi manuali (commit, PR, unione, verifica che sia online). Non chiedere conferme intermedie per questi passaggi; chiedi solo prima di cancellare qualcosa (un brano, una traccia, uno spartito esistente che non è una sostituzione richiesta).

## Dove si lavora

- Serve il repository `Coro-Mannu/coro-mannu.github.io` clonato (in Claude Code di solito è la cartella di lavoro; altrimenti aggiungilo alla sessione e clonalo). Lavora sul ramo indicato dalla sessione, mai direttamente su `main`.
- Se sei in una chat **senza** accesso al repository e senza terminale, fai comunque il lavoro di contenuto: trascrivi lo spartito in un file `.abc`, prepara il blocco del catalogo e il testo, e consegnali come file; spiega che per pubblicarli serve una sessione di Claude Code sul repository del sito (basta incollare lì la richiesta: questa skill farà il resto).
- Gli script di questa skill stanno in `scripts/` accanto a questo file (qui sotto `<skill>` è la cartella di questo SKILL.md: nel repository è `.claude/skills/sito-coro-mannu`). Lanciali dalla radice del repository con il percorso completo. Servono Python 3 con Pillow e numpy, Node con Playwright e Chromium (già presenti nelle sessioni cloud di Claude Code), `pdftoppm` per i PDF, `ffmpeg` per l'audio e `gh` per pubblicare. Su un computer (anche per Qwen Code, che legge `QWEN.md` nella radice) li installa e li controlla `bash <skill>/installa.sh` (`--controlla` per il solo controllo).

- Qwen Code usa una copia completa e autosufficiente di questo metodo, in `.qwen/skills/sito-coro-mannu/SKILL.md` (con `abc.md` per la scrittura ABC). Se cambi una regola o una procedura qui o nei `references/`, aggiorna anche quella.

Struttura del sito (dettagli in `references/sito.md`):

```
index.html            pagina principale (carica assets/archivio.js?v=N e assets/stile.css?v=N)
radici.html           "Le radici": storie dei brani, una <article id="..."> per brano
data/catalogo.json    elenco dei brani: la fonte di tutto
spartiti/<id>.abc     spartiti in notazione ABC (disegnati e suonati con abcjs)
media/                tracce audio (.m4a) e PDF
assets/archivio.js    logica: elenco, scheda brano, lettore spartiti
```

## Che cosa fare, in base alla richiesta

**Nuovo spartito o nuova versione** (il caso più frequente, e il più delicato):
0. **La fonte giusta.** Lo spartito da trascrivere è quello del maestro, da cui sono state registrate le tracce del coro. Se non l'hai e lo cerchi in rete, o se il brano ha già le tracce per voce, controlla prima che la partitura corrisponda alle tracce: `python3 <skill>/scripts/note_audio.py media/<id>-<voce>.m4a --italiano` stampa le note cantate. Deve tornare chi canta la melodia, il profilo delle prime battute di ogni voce e la tonalità (anche trasportata). Se non torna è un altro arrangiamento: **non trascriverlo né pubblicarlo**, di' all'utente cosa non corrisponde (es. "nelle tracce la melodia è ai tenori secondi in Sol, nella partitura trovata ai baritoni in Re") e chiedi lo spartito del maestro.
1. Leggi `references/trascrizione.md` (metodo per leggere la scansione) e `references/abc.md` (come scrivere il file).
2. Converti e ingrandisci: PDF → `pdftoppm -r 300 -png file.pdf pagina`; poi `scripts/righi.py` per trovare i righi e `scripts/note.py` per ingrandire ogni sistema con i nomi delle note scritti su linee e spazi. Leggi battuta per battuta, voce per voce: non tirare a indovinare dalle immagini piccole.
3. Scrivi `spartiti/<id>.abc` (stesso id del brano nel catalogo; se il brano non c'è ancora, crea un id nuovo: minuscole e trattini). Una riga ABC per ogni sistema del PDF, con le stesse battute.
4. Collega lo spartito e aggiorna i dati con `scripts/catalogo.py` (vedi `references/catalogo.md`).
5. **Verifica nota per nota** (sezione sotto): non si pubblica uno spartito che non l'ha superata.
6. Pubblica (sotto), manda all'utente il foglio di confronto per il maestro e fai il resoconto con i punti dubbi.

Per una **sostituzione** ("sostituisci X con questa versione") riscrivi il file `.abc` dello stesso brano da zero sulla nuova fonte, aggiorna sottotitolo/autori/testo se la nuova versione li cambia, e di' cosa è cambiato rispetto a prima.

**Testo, sottotitolo, autori, storia** → `scripts/catalogo.py` con `--testo-file`, `--sottotitolo`, `--radici`; regole di scrittura in `references/catalogo.md`. Se il testo è anche sotto le note dello spartito, tienili coerenti.

**Tracce audio o PDF** → file in `media/` (preferibile) oppure link `https://` diretto; voci ammesse e trappole dei link (Google Drive, Dropbox, WhatsApp) in `references/catalogo.md`. Controlla che il link risponda con un file audio vero (`curl -sIL <link>` → `Content-Type: audio/...`) prima di collegarlo. Se l'utente dà l'ordine delle voci («in ordine tenore primo, secondo, baritono, basso»), rispettalo e nominale `media/<id>-tenori-primi.m4a` ecc.

**Testo cercato in rete** (quando l'utente non ce l'ha) → usa una fonte affidabile e citala nel resoconto (articolo, libro, sito del comune o del coro), copiane la grafia, verifica che l'autore del testo sia morto da più di 70 anni o che il testo sia già pubblico, e di' quali strofe hai messo: il coro spesso ne canta solo alcune. Non inventare autori né armonizzatori: se non li sai, lasciali fuori e chiedili.

**Elenco dei brani** → il sito lo mostra sempre in ordine alfabetico per titolo (lo fa `assets/archivio.js`): l'utente lo vuole così, non toglierlo.

**Parti separate e lettore** → ogni brano con spartito ha una pagina per voce (`#brano/<id>/parte/<voce>`), fatta da sola da `assets/parti.js`; in cima alla scheda Spartito c'è sempre «Scegli lo spartito» con «Completo · tutte le voci» per primo e poi le parti; i suoni del lettore stanno nel sito (`assets/suoni/`). L'utente vuole tutte e tre le cose così: dettagli in `references/sito.md`.

**Lettore degli spartiti o aspetto del sito** → leggi `references/sito.md`; dopo ogni modifica a `assets/archivio.js` o `assets/stile.css` aumenta il numero `?v=` in `index.html` (altrimenti i telefoni tengono la versione vecchia), poi prova con `scripts/prova_lettore.js <id>` e `scripts/verifica_spartito.js` su almeno due brani diversi (uno con solista, uno a quattro voci).

## Verifica nota per nota

Un corista che impara una nota sbagliata dallo spartito digitale la canta sbagliata per mesi: per questo la trascrizione si verifica su quattro livelli, tutti obbligatori per uno spartito nuovo o sostituito (per una correzione di poche note bastano 1, 3 e 4 sulle battute toccate).

1. **Controlli automatici** — `node <skill>/scripts/verifica_spartito.js <id> --note`. Deve dare: nessun avviso ABC; durata delle battute tutta giusta (se una voce ha un tempo in più o in meno lo dice con battuta e voce); un nome in `% voci` per ogni voce; audio presente per ogni voce. I **controlli musicali** (`??`) non sono per forza errori ma vanno guardati tutti sulla scansione: note fuori dall'estensione della voce (spesso un rigo letto con la chiave sbagliata o un'ottava sbagliata), le due voci di un rigo che si incrociano (spesso gambi in su/in giù scambiati), salti oltre l'ottava (spesso una nota letta una riga sopra o sotto), voci maschili in chiave di violino senza 8 che suonerebbero un'ottava sopra. Poi `node <skill>/scripts/verifica_parti.js <id>`: le pagine delle parti singole (una per voce, fatte in automatico dal sito) devono dare «nessun problema».
2. **Doppia lettura indipendente** — trascrivi il brano una seconda volta in un file a parte (es. nella cartella temporanea, `seconda.abc`), **senza guardare la prima trascrizione**: solo la scansione ingrandita con `note.py`. Se puoi avviare un sottoagente, affida a lui la seconda lettura (dagli le immagini dei sistemi, `references/trascrizione.md` e `references/abc.md`, non il primo file): è la lettura più indipendente. Poi `node <skill>/scripts/confronta_spartiti.js spartiti/<id>.abc seconda.abc`: elenca ogni battuta in cui le due letture differiscono, con i nomi delle note. Per ogni differenza ingrandisci quella battuta sulla scansione e decidi; correggi il file giusto e ripeti il confronto finché coincidono.
3. **Rilettura contro la scansione** — con l'elenco delle note di `--note` (nome scritto e nome reale per ogni battuta e voce) e le immagini di `note.py`, ripassa sistema per sistema: alterazioni (anche quelle che valgono per tutta la battuta), legature, punti, terzine, pause, corone, dinamiche, testo sotto le note. Poi guarda la foto dello spartito digitale accanto alla scansione.
4. **Foglio di confronto per il maestro** — `node <skill>/scripts/foglio_confronto.js <id> --sistema pagina-1.png:y0:y1 --sistema ... --uscita <cartella>` produce un PDF in cui ogni sistema dell'originale ha sotto lo stesso sistema digitale. Mandalo all'utente (con lo strumento per inviare file, se c'è) dicendo che serve al maestro per l'ultima conferma: è l'unico controllo fatto da chi conosce il brano.

Nel resoconto di' quali livelli sono stati fatti e con che esito (es. "le due letture coincidevano tranne 3 battute, risolte sulla scansione: …"), e che lo spartito resta da confermare dal maestro col foglio di confronto.

## Pubblicare

Dopo aver verificato:

```bash
git add <file toccati>          # mai "git add -A": nel repo non devono finire file di lavoro
git commit -F messaggio.txt     # messaggio in italiano: cosa e perché; aggiungi le righe di
                                # attribuzione che la sessione richiede, se le richiede
<skill>/scripts/pubblica.sh --titolo "Aggiunge lo spartito di X" --corpo corpo_pr.md \
    --controlla spartiti/x.abc --cerca "T:X"
```

`pubblica.sh` allinea il ramo a `main`, fa il push (con nuovi tentativi), apre la PR come bozza, la segna pronta, la unisce e aspetta che il file sia davvero online su `https://coro-mannu.github.io/`. Il corpo della PR: un elenco breve in italiano di cosa cambia e come è stato verificato (più le righe finali che la sessione eventualmente richiede). Se la sessione riceve notifiche della PR dopo l'unione, non c'è altro da fare.

Se un passo fallisce (conflitto, unione rifiutata, sito che non si aggiorna), risolvi la causa e rilancia; non lasciare il lavoro a metà senza dirlo.

## Resoconto all'utente

Breve, in italiano, senza gergo tecnico:
- cosa è ora online (brano, cosa contiene: spartito, testo, autori, tracce), e il fatto che hai verificato che si vede e si sente;
- **punti dubbi da far verificare al maestro**, ognuno con battuta, voce e cosa hai scritto (es. "battuta 10, bassi: stampati due diesis, ho messo Sol# ai baritoni e Mi ai bassi"); comprendi passaggi illeggibili, alterazioni strane, testo poco chiaro, scelte tue (a chi hai dato un "Solo", come hai reso un "Da Capo");
- se serve, ricorda di ricaricare la pagina.

Non elencare comandi, file o numeri di PR se non servono all'utente.
