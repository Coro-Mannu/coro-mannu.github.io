# Come è fatto il sito (per modifiche al codice)

Sito statico su GitHub Pages: niente build, niente dipendenze. Si pubblica unendo su `main`; GitHub Pages aggiorna in 1-3 minuti.

## File

- `index.html` — pagina unica dell'archivio. Carica `assets/stile.css?v=N`, `assets/parti.js?v=N` e `assets/archivio.js?v=N`: **ogni volta che cambi uno di questi aumenta il suo N** (i telefoni dei coristi tengono a lungo in memoria la versione vecchia).
- `assets/archivio.js` — tutto il comportamento: legge `data/catalogo.json`, mostra elenco, ricerca, filtri voce/occasione, scheda brano (Testo, Spartito, Tracce audio, Indicazioni, link "Storia del brano"), lettore delle tracce, lettore degli spartiti. Indirizzi: `#brano/<id>`, `#brano/<id>/<sezione>` (testo, spartito, tracce, indicazioni) e `#brano/<id>/parte/<voce>` (pagina di una voce sola).
- `assets/parti.js` — ricava la parte singola di una voce dallo spartito completo (`parteAbc`). **Parti singole.** Ogni brano con spartito ha anche una pagina per voce, `#brano/<id>/parte/<voce>` (es. `parte/tenori-secondi`; la voce è il nome in `% voci` in minuscolo, senza accenti, con i trattini). La ricava da sola `assets/parti.js` dallo spartito completo: solo il rigo di quella voce, con il suo testo, a capo secondo la larghezza dello schermo (si legge col telefono in verticale) e ascoltabile da sola. Se una voce non ha testo suo, il testo si prende da una voce del coro (mai dal solista) sillaba per sillaba, sotto le note che cominciano nello stesso istante. L'utente l'ha chiesta per tutti i brani: non va mai tolta e non richiede lavoro a mano. In cima alla scheda Spartito, sempre (sia nello spartito completo sia nelle parti), c'è il riquadro «Scegli lo spartito»: per primo «Completo · tutte le voci», poi «Parti separate» con una voce per tasto; quello aperto è evidenziato. L'utente vuole che la scelta tra spartito unico e per parti si veda subito: non spostarlo sotto lo spartito. Sotto, i tasti di ascolto hanno l'etichetta «Voci da ascoltare».
- `assets/abcjs-basic-min.js` — libreria abcjs 6 (disegno e suono degli spartiti), caricata solo quando serve.
- `assets/suoni/choir_aahs-mp3/` — i suoni del coro usati dal lettore (note da C1 a C6, soundfont FluidR3_GM, licenza CC BY 3.0, vedi `assets/suoni/LEGGIMI.txt`). Il lettore li prende dal sito (`soundFontUrl: suoniCoro`): **niente suoni da server esterni**, con la rete lenta l'ascolto non partiva. Se un brano nuovo scende sotto C1 o sale sopra C6, aggiungi le note mancanti nella stessa cartella.
- `radici.html` + `assets/radici.css` — pagina "Le radici", storie dei brani con fonti.
- `media/` — audio e PDF; `indirizzoFile()` accetta solo `media/...` o link `https://`.
- Anteprima locale senza toccare il catalogo vero: `?anteprima=1` su localhost legge `../anteprima/catalogo.json`.

## Lettore degli spartiti (in `schedaSpartito`)

- Legge dal file ABC `% voci:` (nomi dei tasti, uno per voce) e `% velocita:` (semiminime al minuto).
- **Voci combinabili**: ogni tasto voce si accende/spegne; nessuna voce scelta = "Tutto il coro". Le voci spente vanno a `voicesOff` di abcjs (indici nell'ordine delle voci nel file).
- **Volume** secondo le voci accese (1 voce ×3, 2 voci ×2,4, 3 o più ×1,8): con più voci a volume pieno il suono satura e gracchia.
- **Tasti**: ↺ 5 s, ▶ Ascolta / ❚❚ Pausa / ▶ Riprendi, ■ Stop (torna all'inizio), 5 s ↻, velocità (Lenta 0,6 · Media 0,8 · Normale 1), barra di posizione con tempo, tocco su una nota per partire da lì (`currentTrackWholeNotes`, preparato con `setUpAudio` al caricamento).
- I suoni si preparano **in anticipo** (`prepara()` / `preparaInSilenzio()`): appena lo spartito è disegnato e ogni volta che si cambiano voci o velocità da fermo, così al tocco su ▶ Ascolta parte subito.
- Un tocco su ▶ Ascolta mentre sta preparando viene ignorato: non deve annullare (i coristi ritoccano se non sentono subito).
- Cambiare voci o velocità mentre suona riprepara i suoni e riparte dallo stesso punto.
- iPhone/iPad: l'audio si sblocca dentro il tocco dell'utente (`sbloccaAudio`: audioSession "playback" o un breve audio muto per superare l'interruttore silenzioso; contesto audio ripreso). Se il sistema sospende l'audio quando si torna sulla pagina, lo spartito va in pausa. Se l'audio resta bloccato compare un messaggio, invece di far scorrere le note in silenzio.
- La preparazione dei suoni ha un limite di 40 s (rete lenta), poi messaggio e tasto di nuovo disponibile.
- Dopo ogni modifica a `assets/archivio.js` o `assets/stile.css` alza il `?v=` in `index.html`, altrimenti i telefoni tengono la versione vecchia.

## Provare una modifica

1. `node <skill>/scripts/verifica_spartito.js <id> <id>` su almeno un brano con solista e uno a quattro voci.
2. `node <skill>/scripts/verifica_parti.js <id>` (senza id: tutti) controlla le parti singole: note identiche alla voce dello spartito completo e ogni sillaba sotto una nota in cui una voce del coro la canta davvero. Deve dire «nessun problema». Poi apri `#brano/<id>/parte/<voce>` con `devices['iPhone 13']` e guarda la foto: due battute per riga circa, testo sotto le note giuste.
3. `node <skill>/scripts/prova_lettore.js <id> [voce]` per i comandi di ascolto: il tempo deve avanzare mentre suona, stare fermo in pausa, tornare a 0:00 con Stop, e il tocco su una nota deve far partire da quella battuta.
4. Per l'aspetto, foto con Playwright a 1280 px e con `devices['iPhone 13']`, e guardale. Chromium e Playwright sono già installati nell'ambiente cloud (`require('playwright')`); su un computer li installa `bash <skill>/installa.sh`.
5. Non c'è CI: le prove sopra sono l'unico controllo prima della pubblicazione.

## Stile

Colori in `:root` di `stile.css` (`--vino`, `--vino-scuro`, `--avorio`, `--bordo`, `--secondario`…), caratteri DM Sans e Instrument Serif, tasti alti almeno 44 px (si usa dal telefono). Testi dell'interfaccia in italiano, semplici.
