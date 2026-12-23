---
name: sito-coro-mannu
description: "Gestisce tutto il sito del Coro Mannu (coro-mannu.github.io, repository Coro-Mannu/coro-mannu.github.io), l'archivio del repertorio del coro maschile sardo. Usala ogni volta che si parla del coro, del repertorio o del sito, per esempio nuovo brano, spartito da trascrivere (PDF, foto, scansione), nuova versione o correzione di note, testo da cantare (anche da cercare in rete), sottotitolo e autori, tracce audio per voce, PDF, indicazioni per il coro, storia del brano, cancellazione di un brano, lettore degli spartiti, aspetto del sito, pubblicazione. Vale anche per richieste brevi come «metti questa», «carica lo spartito», «sostituisci con questa versione», «aggiungi le tracce»."
---

# Skill completa: gestire il sito del Coro Mannu

Questa skill descrive per intero come si lavora sul sito: con quali strumenti, con quali comandi
e in quale ordine, quali controlli fare e quali errori non ripetere. È autosufficiente: tutto quello
che serve è qui. Le stesse regole ci sono anche nella skill di Claude, divise in più file
(`.claude/skills/sito-coro-mannu/`, con `SKILL.md` e `references/`): se ne cambi una, aggiorna anche
l'altra. Gli **script** sono lì: `.claude/skills/sito-coro-mannu/scripts/`.

In tutta la skill:
- `S=.claude/skills/sito-coro-mannu/scripts` indica la cartella degli script;
- tutti i comandi si lanciano **dalla radice del repository** (`~/coro-mannu.github.io` sul Mac);
- `<id>` è l'identificativo del brano (minuscole e trattini, es. `notte-de-chelu`).

---

## 1. Lo scopo e chi usa il sito

Il sito è un archivio statico (GitHub Pages) che i coristi usano per **studiare**. Per ogni brano ci sono:
- il testo da cantare;
- lo spartito digitale, che si legge e si ascolta voce per voce;
- le tracce audio registrate per voce;
- le indicazioni per il coro;
- la «storia del brano», nella pagina Le radici.

I coristi non sono musicisti di professione e provano sullo spartito del maestro. Per questo lo spartito
digitale deve essere **identico al foglio del maestro**: un errore sul sito diventa una nota sbagliata
cantata per mesi. Ogni dubbio va detto chiaramente, non «aggiustato».

## 2. Come comportarsi con l'utente

- **Lingua**: italiano, diretto e informale. Niente giri di parole: vai al punto ed esegui.
- **Porta il lavoro fino in fondo**: salva, pubblica, unisci e controlla online senza chiedere conferme
  intermedie. L'utente non vuole passaggi manuali.
- **Chiedi prima di cancellare** qualcosa che non sia una sostituzione richiesta (un brano, una traccia,
  uno spartito). Se «cancellalo» è ambiguo, cancella solo l'ultima cosa di cui si parlava (per esempio
  un file scaricato che non era stato pubblicato) e chiedi per il resto.
- **Non chiedere ciò che puoi trovare**: se manca il testo, cercalo (sezione 8.3). Chiedi solo ciò che
  solo l'utente o il maestro sanno: armonizzatore, quali strofe canta il coro, lo spartito del maestro.
- **Dati riservati**: il repository e il sito sono pubblici. Nessun dato personale dell'utente o dei
  coristi va in file, commit, PR o richieste a servizi esterni.
- **Quando sbagli** (una scelta sbagliata, una cartella sbagliata), ammettilo in una riga e correggi.
  Niente giustificazioni lunghe.
- **Quando l'utente dice "sempre fai così"**, è una regola permanente: scrivila in questa skill
  (sezione 13) e pubblicala, così vale anche per le prossime volte.

## 3. Gli strumenti che si usano

### 3.1 Programmi sul computer
Si installano e si controllano tutti con `bash .claude/skills/sito-coro-mannu/installa.sh`
(`--controlla` per il solo controllo).

| Programma | A cosa serve |
|---|---|
| `git` | salvare le modifiche, rami, commit |
| `gh` (GitHub CLI, collegato con `gh auth login`) | aprire e unire le PR (fa tutto `pubblica.sh`) |
| `python3` con `numpy` e `Pillow` | script delle immagini, del catalogo e dell'audio |
| `node` 22+ con **Playwright** e **Chromium** | provare gli spartiti nel browser come li vedranno i coristi |
| `pdftoppm` (poppler) | trasformare i PDF in immagini a 300 dpi |
| `ffmpeg` / `ffprobe` | controllare e convertire l'audio |
| `curl` | controllare link e file online |

### 3.2 Gli script del sito (in `$S`)

| Script | Uso |
|---|---|
| `catalogo.py` | aggiunge o modifica un brano in `data/catalogo.json`, controllando campi e file e cambiando solo quel brano |
| `righi.py pagina.png [--x0 --x1]` | trova i righi di una pagina scansionata e ne stampa i centri |
| `note.py pagina.png uscita.png --righi y:g,y:f,... [--x0 --x1] [--zoom 2.5]` | ingrandisce un sistema e scrive su ogni linea e spazio il nome della nota (`g` = chiave di violino, `f` = chiave di basso) |
| `raddrizza.py pagina.png uscita.png c1,c2,...` | raddrizza i righi curvi (foto di libri) |
| `verifica_spartito.js <id> [--note] [--foto cartella]` | controlli automatici di uno spartito nel browser: sintassi, durate, voci, audio, controlli musicali, elenco delle note, foto |
| `confronta_spartiti.js prima.abc seconda.abc` | confronta due trascrizioni nota per nota (doppia lettura) |
| `foglio_confronto.js <id> --sistema pag.png:y0:y1 ... --uscita cartella` | crea il PDF di confronto per il maestro: originale sopra, digitale sotto |
| `note_audio.py media/<id>-<voce>.m4a [--italiano] [--da s] [--a s]` | legge le note cantate in una traccia (controllo spartito ↔ tracce) |
| `prova_lettore.js <id> [voce]` | prova i tasti di ascolto del lettore |
| `verifica_parti.js [<id> ...]` | controlla le pagine delle parti singole (una voce per pagina): note uguali allo spartito completo, sillabe al posto giusto |
| `pubblica.sh --titolo ... --corpo file --controlla percorso [--cerca testo]` | allinea a main, push, PR, unione, attesa finché è online |

### 3.3 Gli strumenti di Qwen Code
- **Leggere file e immagini**: per le partiture serve un **modello con visione** (VL) come modello
  principale (`/model`). Se le immagini ti arrivano come descrizione di un altro modello, non trascrivere:
  dillo e fermati.
- **Terminale (shell)**: per tutti i comandi di questa skill.
- **Ricerca web**: per testi e notizie sui brani (sezione 8.3).
- **Sottoagenti**: per la seconda lettura indipendente degli spartiti (sezione 10, livello 2).
- **Nessuno strumento per inviare file**: per il foglio di confronto scrivi il percorso completo del PDF.

## 4. Com'è fatto il sito

```
index.html            pagina dell'archivio (carica assets/parti.js?v=N, assets/archivio.js?v=N e assets/stile.css?v=N)
radici.html           "Le radici": storie dei brani, una <article id="..." class="radici-scheda"> per brano
data/catalogo.json    elenco dei brani: la fonte di tutto
spartiti/<id>.abc     spartiti in notazione ABC (disegnati e suonati nel browser da abcjs 6)
media/                tracce audio (.m4a) e PDF
assets/archivio.js    elenco, ricerca, filtri, scheda del brano, lettore delle tracce e degli spartiti
assets/parti.js       ricava la parte di una voce sola dallo spartito completo (pagine delle parti singole)
assets/stile.css      grafica
assets/abcjs-basic-min.js   libreria abcjs
assets/suoni/          suoni del coro del lettore (choir_aahs, C1-C6): mai da server esterni
QWEN.md, .qwen/       istruzioni per Qwen Code
.claude/skills/sito-coro-mannu/   skill di Claude, script, installa.sh
```

- Non c'è build e non c'è CI: si pubblica unendo su `main` e GitHub Pages aggiorna in 1-3 minuti.
- Indirizzi delle schede: `#brano/<id>`, `#brano/<id>/<sezione>` (testo, spartito, tracce, indicazioni) e
  `#brano/<id>/parte/<voce>` (pagina di una voce sola).
- **Parti singole.** Ogni brano con spartito ha anche una pagina per voce, `#brano/<id>/parte/<voce>` (es. `parte/tenori-secondi`; la voce è il nome in `% voci` in minuscolo, senza accenti, con i trattini). La ricava da sola `assets/parti.js` dallo spartito completo: solo il rigo di quella voce, con il suo testo, a capo secondo la larghezza dello schermo (si legge col telefono in verticale) e ascoltabile da sola. Se una voce non ha testo suo, il testo si prende da una voce del coro (mai dal solista) sillaba per sillaba, sotto le note che cominciano nello stesso istante. L'utente l'ha chiesta per tutti i brani: non va mai tolta e non richiede lavoro a mano. In cima alla scheda Spartito, sempre (sia nello spartito completo sia nelle parti), c'è il riquadro «Scegli lo spartito»: per primo «Completo · tutte le voci», poi «Parti separate» con una voce per tasto; quello aperto è evidenziato. L'utente vuole che la scelta tra spartito unico e per parti si veda subito: non spostarlo sotto lo spartito. Sotto, i tasti di ascolto hanno l'etichetta «Voci da ascoltare».
- **L'elenco dei brani è sempre in ordine alfabetico per titolo.** Lo ordina `assets/archivio.js` quando
  carica il catalogo (`ordineTitoli`), senza contare accenti, maiuscole e apostrofi. L'utente lo vuole
  così: non togliere l'ordinamento e controlla che ogni brano nuovo compaia al suo posto.

## 5. Il catalogo: `data/catalogo.json`

`{ "brani": [ { ... }, ... ] }`. Si modifica **solo** con `catalogo.py`, che riscrive soltanto il blocco
di quel brano (così le modifiche restano pulite e leggibili).

```bash
python3 $S/catalogo.py --id <id> [--titolo "..."] [--sottotitolo "..."] [--testo-file strofe.txt] \
   [--spartito spartiti/<id>.abc] [--pdf media/<id>.pdf] [--radici <id>] \
   [--traccia tenori-primi=media/<id>-tenori-primi.m4a] [--traccia "insieme=media/x.m4a|Solista"] \
   [--togli-tracce] [--togli CAMPO] [--prova]
python3 -c "import json;json.load(open('data/catalogo.json'))"   # controllo che il file sia valido
```
`--prova` mostra il risultato senza scrivere. Un brano nuovo si crea passando `--titolo`.

| Campo | Obbligatorio | Contenuto |
|---|---|---|
| `id` | sì | minuscole, cifre, trattini; non cambia più (è nell'indirizzo). Di solito uguale al nome dello spartito |
| `titolo` | sì | come lo scrive il coro, con apostrofi tipografici (`Naschid’Este`, `Su Bolu e S’Astore`) |
| `sottotitolo` | no | autori e provenienza, parti separate da ` · ` |
| `testo` | no | testo da cantare |
| `spartito` | no | `spartiti/<id>.abc` |
| `pdf` | no | `media/<nome>.pdf` oppure link `https://` |
| `tracce` | no | `[{"voce": "...", "file": "...", "titolo": "..."}]` (titolo facoltativo) |
| `note` | no | indicazioni: `[{"testo": "...", "titolo": "...", "occasione": "..."}]` |
| `occasioni` | no | programmi/occasioni in cui si canta: diventano un filtro nell'elenco |
| `radici` | no | id della scheda in `radici.html`, solo se `<article id="...">` esiste davvero |

### 5.1 Sottotitolo: lo stile del sito
Per i brani sardi il sottotitolo è **in sardo**, con queste formule:
- `Paràgulas de X · Mùsica de Y`, oppure `Paràgulas e mùsica de X`;
- `Cantu populare`, oppure `Cantu populare · Armonizassione de X`;
- `Dae una melodia tradissionale de Orune · Adattamentu poèticu e mùsica de X`;
- con un titolo alternativo in testa: `Non potto reposare · Paràgulas de …`;
- con le date: `Paràgulas de Pietro Casu (1927) · Mùsica de Antonio Sanna`;
- arrangiamento: `Arrangiamentu de X`; arrangiamento per coro virile:
  `Arrangiamentu pro coro virile de X`.

Per i brani in italiano il sottotitolo è in italiano, per esempio
`Parole e musica di Giuseppe “Bepi” De Marzi · Versione per coro maschile`.
Usa i nomi completi quando li conosci. **Non inventare autori**: se il PDF dice «Popolare», scrivi
`Cantu populare`. Se non sai chi ha armonizzato, lascialo fuori e chiedilo.

### 5.2 Testo da cantare
- Strofe separate da una riga vuota, un verso per riga.
- I ritornelli si scrivono **per intero ogni volta che si cantano**.
- Apostrofi tipografici `’` (lo script converte `'`), virgolette `« »` o `“ ”`.
- Copia la grafia della fonte: il sardo ha varianti e non si normalizza.
- Se il testo sotto le note del PDF e il foglio delle parole differiscono, nel catalogo va il foglio
  delle parole, e la differenza va segnalata nel resoconto.
- Passa sempre il testo da un file: scrivilo in un file di lavoro **fuori dal repository** e usa
  `--testo-file`.

### 5.3 Tracce audio
- Voci ammesse, le stesse dei filtri del sito: `tenori-primi`, `tenori-secondi`, `baritoni`, `bassi`,
  `insieme` (coro intero). Non esiste la voce «solista»: una traccia del solo va su `insieme` con titolo
  `Solista` (`--traccia "insieme=media/x-solista.m4a|Solista"`), oppure sulla voce che lo canta.
- Nome dei file: `media/<id>-<voce>.m4a`.
- **Ordine dato dall'utente**: se scrive «in ordine tenore primo, tenore secondo, baritono, basso», il
  primo file allegato è il tenore primo e così via. Se i nomi non lo chiariscono, l'orario nel nome
  (es. `AUDIO-2026-12-14-19-13-15`) di solito conferma l'ordine.
- Controlla ogni file: `ffprobe -v error -show_entries format=duration:stream=codec_name,channels,bit_rate -of compact file.m4a`.
  Va bene AAC mono fra 60 e 96 kbps (pochi MB); un file già così si copia com'è. Un altro formato si
  converte: `ffmpeg -i in.mp3 -ac 1 -c:a aac -b:a 80k media/<id>-<voce>.m4a`.
- Il sito è pubblico: metti solo registrazioni che il coro può diffondere.
- Un link `https://` diretto si può usare al posto del file, ma prima controllalo:
  `curl -sIL "<link>" | grep -i content-type` deve dare `audio/...`. Link che non funzionano così:
  - Google Drive `.../file/d/<ID>/view` è una pagina, non un file: scarica il file e mettilo in `media/`;
  - Dropbox: cambia `?dl=0` in `?raw=1`;
  - WhatsApp, iCloud, anteprime: scarica il file e mettilo in `media/`.

### 5.4 PDF
Un PDF collegato compare come «PDF» nell'elenco e nella scheda: file in `media/` con nome in minuscole e
trattini, oppure link https. Collega solo PDF che il coro può diffondere (quello del maestro, se lo dà).

### 5.5 Storia del brano (Le radici)
Una scheda nuova si aggiunge **solo se l'utente la chiede**, con fonti verificabili e citate, sul modello
delle altre `<article class="radici-scheda">` di `radici.html`. Poi si collega con `--radici <id>`.
Senza scheda non si mette `radici`, perché il link porterebbe a una pagina inesistente.

## 6. Prima di ogni lavoro: il ramo

```bash
cd ~/coro-mannu.github.io
git fetch origin main
git status                                   # niente modifiche lasciate a metà?
git switch -c qwen/<argomento> origin/main   # es. qwen/notte-de-chelu-spartito
```
- Mai lavorare direttamente su `main`.
- Se il ramo esiste già ed è stato unito, ripartilo da main: `git switch -C qwen/<argomento> origin/main`.
  Se ci sono modifiche non salvate, prima `git stash -u`, poi `git stash pop`.
- I file di lavoro (immagini delle pagine, seconda trascrizione, testi, messaggi) vanno in una cartella
  temporanea fuori dal repository, es. `L=$(mktemp -d)`.

## 7. Procedura: nuovo brano senza spartito (testo e tracce)

È quello che si fa, per esempio, quando l'utente manda le tracce delle quattro voci e chiede di creare il
brano cercando il testo.

1. Ramo (sezione 6). Controlla che il brano non esista già:
   `grep -n -i "<parola del titolo>" data/catalogo.json radici.html`.
2. Tracce: copia i file in `media/<id>-<voce>.m4a` nell'ordine dato e controllali con `ffprobe`
   (sezione 5.3).
3. Testo: se non c'è, cercalo (sezione 8.3) e scrivilo in un file di lavoro.
4. Catalogo:
   ```bash
   python3 $S/catalogo.py --id <id> --titolo "Titolo" --sottotitolo "Paràgulas de … · Mùsica de …" \
     --testo-file $L/testo.txt \
     --traccia tenori-primi=media/<id>-tenori-primi.m4a --traccia tenori-secondi=media/<id>-tenori-secondi.m4a \
     --traccia baritoni=media/<id>-baritoni.m4a --traccia bassi=media/<id>-bassi.m4a
   ```
5. Prova in locale (sezione 11): la scheda si apre, il testo è giusto, le quattro tracce ci sono, il
   brano è al suo posto in ordine alfabetico, non ci sono errori.
6. Pubblica (sezione 12) con `--controlla media/<id>-bassi.m4a`, poi controlla che anche il catalogo
   online contenga il brano:
   `curl -s "https://coro-mannu.github.io/data/catalogo.json?x=$RANDOM" | grep -c '"<id>"'`
   e che ogni traccia risponda con `audio/mp4`:
   `curl -sIL https://coro-mannu.github.io/media/<id>-bassi.m4a | grep -i content-type`.
7. Resoconto (sezione 14): cosa c'è online, la fonte del testo, cosa resta da chiedere al maestro
   (quali strofe si cantano, armonizzatore, spartito).

## 8. Procedura: spartito nuovo o nuova versione

### 8.1 Passo 0: la fonte giusta (obbligatorio)
Si trascrive lo spartito **del maestro**, quello da cui sono state registrate le tracce del coro.
- Se l'utente manda il PDF del maestro, usa quello.
- Se lo cerchi in rete, o se il brano ha già le tracce per voce, controlla **prima** che la partitura
  corrisponda alle tracce:
  ```bash
  python3 $S/note_audio.py media/<id>-tenori-primi.m4a --italiano --a 20
  python3 $S/note_audio.py media/<id>-tenori-secondi.m4a --italiano --a 20
  python3 $S/note_audio.py media/<id>-baritoni.m4a --italiano --a 20
  python3 $S/note_audio.py media/<id>-bassi.m4a --italiano --a 20
  ```
  Confronta con la partitura: chi canta la **melodia**, il **profilo** delle prime battute di ogni
  voce, la **tonalità** (anche trasportata: conta gli intervalli, non i nomi). Lo script è affidabile sul
  profilo e sulle note tenute, meno sulle note brevi.
- Se non corrisponde, è un altro arrangiamento: **non trascriverlo e non pubblicarlo**. Di' all'utente
  cosa non torna, con le note, e chiedi lo spartito del maestro. Non tenere copie di partiture altrui
  nel repository.

> **Errore da non ripetere** (Notte de Chelu, dicembre 2026): in rete c'era una partitura per coro virile
> (TTBB) dello stesso brano. Nelle tracce la melodia ce l'hanno i tenori secondi in Sol
> (Re-Do-Si-La-Do | Si-Sol-La-Do | Si), i bassi tengono un Re, i tenori primi alternano Si-Do. Nella
> partitura la melodia ce l'hanno i baritoni in Re e i tenori primi alternano Re-Do#: un altro
> arrangiamento. Non si pubblica, e l'utente ha chiesto di cancellarla.

### 8.2 Preparare le immagini
```bash
L=$(mktemp -d)
pdftoppm -r 300 -png spartito.pdf $L/pagina      # → pagina-1.png, pagina-2.png …
python3 $S/righi.py $L/pagina-1.png              # centri dei righi
```
- Guarda prima la pagina intera e annota: titolo, autori, quanti righi per sistema e quali voci, chiavi
  (violino, violino con l'8 sotto, basso), armatura, tempo, numero di sistemi, testo sotto le note,
  strofe stampate a parte, ritornelli, segni, prima e seconda volta.
- Raggruppa i righi in sistemi: i righi di un sistema sono uniti dalla graffa o stanghetta a sinistra, e
  fra un sistema e l'altro c'è più spazio.
- Per le foto storte: `python3 $S/raddrizza.py pagina.png dritta.png c1,c2,...`, poi lavora sull'immagine
  dritta.
- Ingrandisci ogni sistema con i nomi delle note:
  `python3 $S/note.py $L/pagina-1.png $L/sis1.png --righi 410:g,520:g,640:f --zoom 2.5`
  Con `--x0/--x1` ingrandisci mezzo sistema o 3-4 battute quando le note sono fitte. Le etichette rosse
  e blu danno il nome di ogni linea e spazio (in ABC e in notazione scientifica); in alto, in verde, le
  coordinate x per ritagliare.

### 8.3 Cercare il testo in rete (quando l'utente non ce l'ha)
- Cerca titolo e incipit, poi verifica la fonte: articolo di giornale, libro, sito del comune, del coro o
  del museo. Scarica la pagina e copia il testo **così com'è**:
  `curl -sL -A "Mozilla/5.0" "<url>" -o $L/pagina.html`, poi estrai il testo togliendo i tag.
- Controlla che il testo si possa pubblicare: autore morto da più di 70 anni (es. Pietro Casu, morto nel
  1954) oppure testo tradizionale o popolare. Altrimenti chiedi all'utente.
- Confronta, se puoi, con una seconda fonte. Se la trovi solo in una, dillo nel resoconto.
- Di' quali strofe hai messo: il coro spesso ne canta solo alcune, e la durata delle tracce aiuta a
  capirlo (circa un minuto = una strofa e il ritornello).
- Se la partitura del maestro stampa un testo diverso (grafia, strofe), segnalalo.

### 8.4 Leggere le note
- Leggi **battuta per battuta e voce per voce**, su ritagli piccoli: le immagini intere rimpicciolite
  ingannano sulla posizione delle teste.
- **Due voci sullo stesso rigo** (Tenori I-II, Baritoni-Bassi): gambi in su = voce superiore (T1,
  Baritoni), gambi in giù = voce inferiore (T2, Bassi). Una testa con due gambi = unisono, da scrivere in
  entrambe le voci. Le pause sopra o sotto il rigo sono di quella voce. Accordo con un solo gambo: nota
  alta alla voce superiore, bassa all'inferiore.
- **Chiave di violino con l'8 sotto** (tenori): scrivi la nota com'è sul rigo e dichiara
  `clef=treble-8`, che suona un'ottava sotto. **Chiave di violino senza 8** per tenori o solista (il coro
  è maschile): tieni la chiave com'è stampata e aggiungi `transpose=-12`.
- **Alterazioni**: valgono fino alla fine della battuta per quella nota e quell'ottava. Scrivi
  l'alterazione dove è stampata; un bequadro nella stessa battuta si scrive `=`. Metti anche quelle di
  cortesia.
- **Ritmo**: conta i valori di ogni battuta rispetto al tempo (terzine, punti, legature di valore).
- **Testo**: sotto quale rigo è stampato, come sono divise le sillabe, dove ci sono melismi.
- **Segni**: dinamiche, forcelle, corone, accenti, «Solo», «Tutti», «a bocca chiusa», metronomo, D.C.,
  Fine, segno, ritornelli, prima e seconda volta.
- **Fonte difficile**: ingrandisci di più. Usa l'armonia solo per scegliere fra due letture possibili,
  mai per inventare. Trascrivi quello che è stampato anche se sembra sbagliato, e segnalalo. Il sardo
  illeggibile si copia lettera per lettera, senza correggerlo.
- Prima di scrivere il file annota quante battute ha ogni sistema (servirà al controllo) e la lista dei
  dubbi, con battuta e voce.

### 8.5 Scrivere il file ABC: `spartiti/<id>.abc`
Intestazione (esempio):
```abc
X:1
T:Babbu Nostru
C:Testo di Don Giovanni Cabiddu
C:Musica di Salvatore Nuvoli
% voci: Solista | Tenori primi | Tenori secondi | Baritoni | Bassi
% velocita: 72
%%printtempo false
%%stretchlast 1
M:3/4
L:1/8
Q:1/4=72
%%score S (T1 T2) (B1 B2)
V:S clef=treble-8 name="Voce solista" subname="Solo"
V:T1 clef=treble-8 name="Tenori 1° 2°" subname="T"
V:T2 clef=treble-8
V:B1 clef=bass name="Baritoni Bassi" subname="B"
V:B2 clef=bass
K:C
```
- `T:` e `C:` come sono stampati: titolo, autori, armonizzatore, date (anche più righe `C:`).
- `% voci:` sono i nomi dei tasti di ascolto: **uno per ogni `V:`, nello stesso ordine**. Se il solo lo
  cantano i tenori primi sulla stessa voce, scrivilo nel nome («Solista e Tenori primi»).
- `% velocita:` il metronomo in semiminime al minuto: quello stampato, oppure uno adatto al brano.
  Il lettore lo usa come «Normale», mentre «Media» e «Lenta» valgono l'80% e il 60%. `Q:` ha lo stesso
  valore.
- `L:` è la durata base: 1/8 di solito, 1/16 con molte semicrome, 1/4 per i brani lenti.
- `K:` è l'armatura stampata: `K:G` = un diesis, `K:D` = due, `K:F` = un bemolle, `K:Am` = La minore.

Disposizione delle voci, come nel PDF:

| PDF | `%%score` | Voci |
|---|---|---|
| 2 righi: Tenori I-II / Baritoni-Bassi | `%%score (T1 T2) (B1 B2)` | T1, T2 `clef=treble-8`; B1, B2 `clef=bass` |
| 4 righi, una voce ciascuno | `%%score [T1 T2 B1 B2]` | ognuna con il suo `name` |
| Solista + 2 righi del coro | `%%score S (T1 T2) (B1 B2)` | S `clef=treble-8` oppure `treble transpose=-12` |

Le parentesi tonde mettono due voci sullo stesso rigo, le quadre uniscono i righi con una graffa.
`name` è l'etichetta del primo sistema, `subname` quella dei successivi: copiale dal PDF.

Corpo: **una riga ABC per voce per ogni sistema del PDF**, con le stesse battute.
```abc
[V:S] z2 z2 z !p!c | cc cc B2 | B3/2B/2 B3/2B/2 cB | A2 A^G AB |
w: O Bab-bu so-be-ra-nu chin sos che-los i-sta-des e sem-per
[V:T1] z6 | z4 "^Coro muto"B2 | B2 B2 B2 | c2 c2 c2 |
[V:T2] z6 | z4 ^G2 | ^G2 G2 G2 | A2 A2 A2 |
[V:B1] z6 | z4 E,2 | E,2 E,2 E,2 | E,2 E,2 E,2 |
[V:B2] z6 | z4 B,,2 | B,,2 B,,2 B,,2 | A,,2 A,,2 A,,2 |
```
- **Altezze**: `C D E F G A B` = C4…B4 (ottava del Do centrale); `c … b` = C5…B5; `c'` = C6;
  `C,` = C3; `C,,` = C2. Diesis `^`, bemolle `_`, bequadro `=`.
- **Durate** (multipli di `L:`): `A2` doppio, `A/` metà, `A3/2` con il punto, `A3` (con L:1/8 è una
  semiminima puntata), `A6` (minima puntata). Pausa `z`; `x` è una pausa invisibile.
- **Legature**: di valore `A2-|A2`, di portamento `(AB)`; terzina `(3ABc`, oppure `(3B/c/B/`.
- **Ritornelli**: `|: … :|`, prima e seconda volta `[1 … :|[2 …`, doppia stanghetta `||`, fine `|]`.
- **Segni**: `!p! !pp! !mf! !f! !fermata! !>!`; crescendo `!<(! … !<)!`, diminuendo `!>(! … !>)!`.
- **Indicazioni sopra il rigo**: `"^Solo"`, `"^Tutti"`, `"^rit."`, `"^Da Capo per tre volte"`. D.C. e
  Dal segno restano scritti (il lettore suona il brano una volta), mentre i ritornelli `|: :|` si ripetono.
- **Cambi di tempo**: `[M:2/4]` e `[Q:1/4=104]` dentro la riga.
- **Testo `w:`**: subito dopo la riga della voce che lo porta nel PDF, e vale solo per quella riga. Le
  sillabe si separano con `-` (stessa parola) o con lo spazio. `_` prolunga la sillaba (melisma), `*`
  salta una nota (legate di valore, note senza testo), `~` unisce due parole sotto una nota, `|` salta
  alla battuta dopo. Più strofe sotto le stesse note vogliono più righe `w:`.
- **Strofe stampate a parte**: in fondo, come righe `W:` (una per verso, una `W:` vuota fra le strofe).
  Lo stesso testo va anche nel catalogo.

### 8.6 Collegare e verificare
```bash
python3 $S/catalogo.py --id <id> --spartito spartiti/<id>.abc [--sottotitolo ...] [--testo-file ...]
```
Poi la **verifica nota per nota** (sezione 10), tutti e quattro i livelli. Solo dopo, la pubblicazione
(sezione 12).

### 8.7 Sostituzione e correzione
- **Sostituzione** («sostituisci X con questa versione»): riscrivi il file `.abc` da zero sulla nuova
  fonte (non correggere quello vecchio). Aggiorna sottotitolo, autori e testo se cambiano, rifai tutta
  la verifica e nel resoconto di' cosa è cambiato rispetto a prima.
- **Correzione di poche note**: correggi le battute indicate, poi rifai i livelli 1, 3 e 4 della
  verifica su quelle battute.

## 9. Altre richieste

- **Testo, sottotitolo, autori**: `catalogo.py` con `--testo-file` o `--sottotitolo`. Se il testo è anche
  sotto le note dello spartito, tieni coerenti le due versioni.
- **Indicazioni per il coro**: aggiungile nel campo `note` del brano, modificando il JSON con attenzione
  e controllando che resti valido. Se valgono per un concerto, metti `occasione`. Se nascono programmi
  nuovi, aggiorna anche `occasioni`.
- **Cancellare un brano**: chiedi prima conferma, dicendo cosa sparisce (voce del catalogo, spartito,
  tracce, scheda delle radici). Togli il blocco dal catalogo e i file con `git rm`, prova e pubblica.
- **Lettore degli spartiti** (in `assets/archivio.js`, funzione `schedaSpartito`):
  - legge `% voci:` e `% velocita:` dal file ABC;
  - le voci si combinano: nessuna accesa = tutto il coro, quelle spente vanno a `voicesOff` di abcjs;
  - il volume dipende da quante voci sono accese (1 voce ×3, 2 ×2,4, 3 o più ×1,8), perché a volume
    pieno il suono gracchia;
  - tasti: ↺ 5 s, Ascolta/Pausa/Riprendi, Stop, 5 s ↻, velocità (Lenta 0,6 · Media 0,8 · Normale 1),
    barra di posizione, tocco su una nota per partire da lì;
  - i suoni si preparano in anticipo e un tocco su Ascolta durante la preparazione viene ignorato;
  - su iPhone l'audio si sblocca dentro il tocco (`sbloccaAudio`);
  - la preparazione ha un limite di 40 s.
- **Aspetto**: colori in `:root` di `stile.css` (`--vino`, `--vino-scuro`, `--avorio`, `--bordo`,
  `--secondario`…), caratteri DM Sans e Instrument Serif, tasti alti almeno 44 px (il sito si usa dal
  telefono), testi dell'interfaccia in italiano semplice.
- **Dopo ogni modifica** a `assets/archivio.js` o `assets/stile.css`: aumenta il `?v=` in `index.html`,
  altrimenti i telefoni tengono la versione vecchia. Poi prova con `prova_lettore.js` e
  `verifica_spartito.js` su almeno due brani (uno con solista, uno a quattro voci, es. `babbu-nostru` e
  `naschid-este`) e guarda le foto a 1280 px e su iPhone.

## 10. Verifica nota per nota (obbligatoria per ogni spartito nuovo o sostituito)

1. **Controlli automatici**: `node $S/verifica_spartito.js <id> --note --foto $L`. Il risultato deve
   essere:
   - nessun avviso ABC;
   - durata giusta di tutte le battute (se una voce ha un tempo in più o in meno lo dice, con battuta e
     voce);
   - un nome in `% voci` per ogni voce;
   - audio presente per ogni voce (picco maggiore di 0);
   - battute per riga uguali a quelle che hai annotato per ogni sistema.

   I **controlli musicali** (`??`) vanno guardati tutti sulla scansione:
   - nota fuori estensione: spesso chiave o ottava sbagliata;
   - voci che si incrociano: spesso gambi su/giù scambiati;
   - salto oltre l'ottava: spesso una nota letta una riga sopra o sotto;
   - voci maschili in chiave di violino senza 8 e senza `transpose=-12`.

   Poi `node $S/verifica_parti.js <id>`: le parti singole (una pagina per voce, fatte dal sito) devono
   dare «nessun problema».
2. **Doppia lettura indipendente**: trascrivi tutto una seconda volta in `$L/seconda.abc` **senza
   guardare la prima**. Meglio ancora: affidala a un sottoagente e dagli solo le immagini dei sistemi e
   le sezioni 8.4-8.5 di questa skill, non il primo file. Poi
   `node $S/confronta_spartiti.js spartiti/<id>.abc $L/seconda.abc`, che elenca ogni battuta diversa con
   i nomi delle note. Per ogni differenza ingrandisci quella battuta e decidi sulla scansione. Ripeti
   finché coincidono.
3. **Rilettura contro la scansione**: con l'elenco di `--note` (nome scritto e nome reale per ogni battuta
   e voce) e le immagini di `note.py`, ripassa sistema per sistema alterazioni, legature, punti,
   terzine, pause, corone, dinamiche e testo. Poi guarda la foto dello spartito digitale accanto alla
   scansione.
4. **Foglio di confronto per il maestro**:
   ```bash
   node $S/foglio_confronto.js <id> --sistema $L/pagina-1.png:y0:y1 --sistema $L/pagina-1.png:y0:y1 ... --uscita $L
   ```
   Metti un `--sistema` per ogni sistema, in ordine, da poco sopra il primo rigo al fondo del testo
   sotto l'ultimo. Il numero dei sistemi deve coincidere con le righe digitali. Produce
   `$L/<id>-confronto.pdf`: scrivi il percorso completo nel resoconto e di' che serve al maestro per
   l'ultima conferma.
5. **Se ci sono le tracce**: controlla anche con `note_audio.py` che le prime battute di ogni voce
   tornino con lo spartito digitale.

Nel resoconto di' quali livelli hai fatto e con che esito (es. «le due letture coincidevano tranne 3
battute, risolte sulla scansione: …»), e che lo spartito resta da confermare dal maestro.

## 11. Prova in locale prima di pubblicare

Per spartiti: `verifica_spartito.js` (sezione 10). Per testo, tracce ed elenco, una prova rapida con
Playwright, da scrivere nella cartella di lavoro (es. `$L/prova.js`) e lanciare dalla radice del sito:
```js
const { chromium } = require('playwright');   // se non lo trova: NODE_PATH=.claude/skills/sito-coro-mannu/node_modules
const { spawn } = require('child_process');
const porta = 8950, id = process.argv[2];
const server = spawn('python3', ['-m', 'http.server', String(porta), '--bind', '127.0.0.1'], { stdio: 'ignore' });
const attesa = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${porta}/`); break; } catch { await attesa(200); } }
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 1400 } });
  const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(`http://127.0.0.1:${porta}/`); await p.waitForSelector('.brano-riga');
  console.log((await p.$$eval('.brano-riga h3', (h) => h.map((x) => x.textContent))).join(' | '));
  await p.goto(`http://127.0.0.1:${porta}/#brano/${id}`); await attesa(2000);
  console.log('tracce:', await p.$$eval('button.traccia', (t) => t.map((x) => x.textContent)));
  await p.screenshot({ path: `${process.env.L || '.'}/scheda.png` });
  console.log('errori:', err); await b.close(); server.kill(); process.exit(0);
})();
```
Controlla:
- l'elenco è in ordine alfabetico e il brano è al suo posto;
- la scheda mostra titolo, sottotitolo, testo e tracce;
- non ci sono errori.

Guarda la foto `scheda.png`.

## 12. Pubblicare

```bash
git add <solo i file toccati>     # mai "git add -A": nel repository non vanno i file di lavoro
git commit -F $L/messaggio.txt    # in italiano: prima riga breve, poi cosa e perché
bash $S/pubblica.sh --titolo "Aggiunge lo spartito di X" --corpo $L/corpo_pr.md \
     --controlla spartiti/<id>.abc --cerca "T:X"
```
- `pubblica.sh`:
  - allinea il ramo a `main`;
  - fa il push, con altri tentativi se non riesce;
  - apre la PR come bozza e la segna pronta (`gh pr ready`);
  - la unisce e aspetta finché il file è davvero online su `https://coro-mannu.github.io/`.
- **`--controlla`** è il file da cercare online, **`--cerca`** è un testo che deve esserci dentro: per
  esempio `data/catalogo.json` e `"<id>"`, oppure `assets/archivio.js` e il nome di una funzione nuova.
- **Corpo della PR**: un elenco breve in italiano di cosa cambia e di come l'hai verificato.
- **Dopo**: controlla online come nella sezione 7.6. Se il messaggio dice che il sito non si aggiorna,
  aspetta e ricontrolla.
- **Se un passo fallisce**, risolvi la causa e rilancia:
  - conflitto con main: `git merge origin/main`, risolvi, commit;
  - unione rifiutata: guarda la PR;
  - push rifiutato: `git fetch` e `git merge`.

  Mai forzare il push sul ramo di altri, e non lasciare il lavoro a metà senza dirlo.
- Dopo l'unione, per un lavoro nuovo riparti da un ramo nuovo (sezione 6).

## 13. Regole permanenti decise dall'utente

- Il lavoro si porta sempre fino alla pubblicazione e al controllo online.
- L'elenco dei brani resta sempre in ordine alfabetico (dicembre 2026).
- Le tracce si nominano e si collegano nell'ordine delle voci dato dall'utente.
- Lo spartito digitale è sempre quello del maestro, e una partitura diversa dalle tracce non si pubblica.
- Si chiede prima di cancellare qualcosa che non sia una sostituzione richiesta.
- Il resoconto è in italiano semplice, senza gergo tecnico.

(Quando l'utente aggiunge una regola «da fare sempre», scrivila qui e pubblicala.)

## 14. Resoconto all'utente

Breve, in italiano, senza gergo tecnico. Non elencare comandi, file o numeri di PR, tranne il percorso
del foglio di confronto.
- **Cosa è online**: il brano e cosa contiene (spartito, testo, autori, tracce), e il fatto che hai
  controllato che si vede e si sente.
- **Fonti**: da dove viene il testo, con il link.
- **Punti dubbi per il maestro**, ognuno con battuta, voce e cosa hai scritto, per esempio «battuta 10,
  bassi: stampati due diesis, ho messo Sol#». Comprende passaggi illeggibili, alterazioni strane, testo
  poco chiaro e le tue scelte (a chi hai dato un «Solo», come hai reso un «Da Capo»).
- **Cosa manca** e cosa chiedere (quali strofe, armonizzatore, spartito).
- Se serve: «ricarica la pagina».

Esempio:
> Notte de Chelu è online: testo completo di Pietro Casu (5 strofe, ritornello per intero), sottotitolo
> «Paràgulas de Pietro Casu (1927) · Mùsica de Antonio Sanna» e le 4 tracce. Ho controllato che la
> scheda si apre e le tracce suonano. Testo da Avvenire (articolo di A. Sparagna, 21/12/2016).
> Da chiedere al maestro: quali strofe cantate (le tracce durano un minuto) e chi ha fatto
> l'armonizzazione. Lo spartito lo trascrivo appena mi mandi il PDF.

## 15. Lista di controllo finale

- [ ] Lavoro su un ramo `qwen/...` partito da `main` aggiornato
- [ ] Spartito: la fonte corrisponde alle tracce (8.1)
- [ ] Spartito: quattro livelli di verifica fatti, foglio di confronto creato (10)
- [ ] Catalogo modificato con `catalogo.py` e JSON valido
- [ ] Testo con fonte citata, strofe e ritornelli scritti per intero, grafia della fonte
- [ ] Tracce con il nome giusto, nell'ordine dato, controllate con `ffprobe`
- [ ] Prova in locale: elenco alfabetico, scheda, nessun errore (11)
- [ ] Se hai toccato `archivio.js` o `stile.css`: `?v=` aumentato in `index.html`
- [ ] Solo i file toccati nel commit, nessun dato personale
- [ ] Pubblicato con `pubblica.sh` e controllato online
- [ ] Resoconto con i dubbi per il maestro e le domande aperte
