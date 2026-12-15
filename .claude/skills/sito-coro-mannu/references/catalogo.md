# Il catalogo: data/catalogo.json

Tutto il sito si costruisce da `data/catalogo.json`: `{ "brani": [ { ... }, ... ] }`. Usa `scripts/catalogo.py` per aggiungere o modificare un brano: controlla i campi, verifica che i file esistano e riscrive solo il blocco di quel brano, lasciando il resto del file com'è (diff pulito).

## Campi di un brano

| Campo | Obbligatorio | Contenuto |
|---|---|---|
| `id` | sì | minuscole, cifre, trattini; stabile (è nell'indirizzo `#brano/<id>`). Di solito uguale al nome dello spartito |
| `titolo` | sì | come lo scrive il coro, con apostrofi tipografici (`Naschid’Este`, `Su Bolu e S’Astore`) |
| `sottotitolo` | no | autori e provenienza, parti separate da ` · ` |
| `testo` | no | testo da cantare (vedi sotto) |
| `spartito` | no | `spartiti/<id>.abc` |
| `pdf` | no | `media/<nome>.pdf` oppure link `https://` |
| `tracce` | no | `[{"voce": "...", "file": "..."}]`, eventuale `"titolo"` per distinguere due tracce della stessa voce |
| `note` | no | indicazioni per il coro: `[{"testo": "...", "titolo": "...", "occasione": "..."}]` (titolo e occasione facoltativi) |
| `occasioni` | no | elenco di programmi/occasioni in cui si canta il brano: compare come filtro nell'elenco |
| `radici` | no | id della scheda in `radici.html` ("Storia del brano"); mettilo solo se `<article id="...">` esiste davvero |

## Sottotitolo: lo stile del sito

Per i brani sardi il sottotitolo è in sardo, con queste formule (già usate nel catalogo):
- `Paràgulas de X · Mùsica de Y` (testo e musica di autori diversi); `Paràgulas e mùsica de X`
- `Cantu populare` / `Cantu populare · Armonizassione de X`
- `Dae una melodia tradissionale de Orune · Adattamentu poèticu e mùsica de X`
- titolo alternativo in testa: `Non potto reposare · Paràgulas de …`
- date tra parentesi: `Mùsica de Giuseppe Rachel (1922) · Armonizassione de B. Ruiu (1953)`

Per i brani in italiano il sottotitolo è in italiano: `Parole e musica di Giuseppe “Bepi” De Marzi · Versione per coro maschile`.

Usa i nomi completi quando sono noti (dal PDF o dalla fonte); non inventare autori: se il PDF dice solo "Popolare", scrivi `Cantu populare`.

## Testo da cantare

- Strofe separate da una riga vuota, versi a capo; ritornelli ripetuti scritti per intero dove si cantano.
- Apostrofi e virgolette tipografici: `’` (lo script converte `'`), `« »` o `“ ”`.
- Copia la grafia della fonte (il sardo ha varianti: non normalizzare). Se il testo nel PDF dello spartito e quello sul foglio delle parole differiscono, usa il foglio delle parole per il catalogo e segnala la differenza.
- Con `catalogo.py` passa il testo da un file: `--testo-file strofe.txt`.

## Tracce audio

Voci ammesse (le stesse dei filtri del sito): `tenori-primi`, `tenori-secondi`, `baritoni`, `bassi`, `insieme` (coro intero). Non esiste una voce "solista" per le tracce: una traccia del solo va su `insieme` con titolo "Solista" (`--traccia "insieme=media/x-solista.m4a|Solista"`), o sulla voce che lo canta.

Dove mettere l'audio, in ordine di preferenza:
1. **File nel repository**: `media/<id>-<voce>.m4a` (AAC, mono, 64-96 kbps bastano per studiare: pochi MB). Se arriva un altro formato: `ffmpeg -i in.mp3 -ac 1 -c:a aac -b:a 80k media/<id>-<voce>.m4a` (se ffmpeg c'è). Il sito è pubblico: metti solo registrazioni che il coro può diffondere.
2. **Link https diretto a un file audio** (`.mp3`, `.m4a`…): il lettore lo carica così com'è. Prima controlla che sia davvero un file audio: `curl -sIL "<link>" | grep -i content-type` deve dare `audio/...`.

Link che **non** funzionano così come arrivano:
- Google Drive `https://drive.google.com/file/d/<ID>/view?...` è una pagina, non un file. Il link diretto è `https://drive.google.com/uc?export=download&id=<ID>`, ma Drive a volte mostra una pagina di avviso per i file grandi e può bloccare la riproduzione: preferisci scaricare il file e metterlo in `media/`. Il file deve essere condiviso "chiunque abbia il link".
- Dropbox: cambia `?dl=0` in `?raw=1`.
- WhatsApp, iCloud, link di anteprima: scarica il file e mettilo in `media/`.

Esempio: `catalogo.py --id naschid-este --traccia bassi=media/naschid-este-bassi.m4a --traccia insieme=https://esempio.it/coro.mp3`

## PDF

Un PDF collegato compare come "PDF" nell'elenco e nella scheda del testo. File in `media/` (nome in minuscole con trattini) o link https.

## Brano nuovo

Se il brano non esiste nel catalogo, crealo con `--titolo` (finisce in fondo a `catalogo.json`, ma non importa: il sito mostra sempre i brani in **ordine alfabetico** per titolo, senza badare ad accenti, maiuscole e apostrofi; lo fa `assets/archivio.js` quando carica il catalogo). L'utente vuole l'elenco sempre in ordine alfabetico: non togliere quest'ordinamento e, dopo aver aggiunto un brano, controlla che compaia al suo posto. Se nella pagina `radici.html` non c'è una scheda per quel brano, non mettere `radici`: il link "Storia del brano" porterebbe a una scheda inesistente. Una nuova scheda di storia si aggiunge solo se l'utente la chiede, con fonti verificabili, sul modello delle altre `<article class="radici-scheda">`.
