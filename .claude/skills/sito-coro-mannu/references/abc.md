# Scrivere lo spartito in ABC per il sito

Gli spartiti sono file `spartiti/<id>.abc` disegnati e suonati nel browser da abcjs 6. Il lettore del sito legge due commenti speciali nell'intestazione: senza di essi i tasti delle voci e la velocità non funzionano bene.

## Intestazione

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

- `T:` e `C:` come stampati sul PDF (titolo, sottotitolo, autori, armonizzatore, date). Più righe `C:` vanno bene.
- `% voci:` i nomi dei tasti di ascolto, **uno per ogni voce `V:` e nello stesso ordine** in cui le voci compaiono nel file. Nomi usuali: Solista, Tenori primi, Tenori secondi, Baritoni, Bassi. Se il solo è cantato dai tenori primi sulla stessa voce, usa un nome che lo dica ("Solista e Tenori primi").
- `% velocita:` il metronomo in semiminime al minuto: quello stampato, oppure una velocità ragionevole per il carattere del brano (il lettore la usa come "Normale"; "Media" e "Lenta" sono l'80% e il 60%). Tieni `Q:` allo stesso valore.
- `%%printtempo false` nasconde il metronomo disegnato; `%%stretchlast 1` allarga l'ultima riga come le altre.
- `L:` la durata base più comoda (1/8 per crome, 1/16 se ci sono molte semicrome, 1/4 per brani lenti).
- `K:` armatura di chiave stampata (K:G = un diesis, K:F = un bemolle, K:Am = La minore senza alterazioni…).

## Disposizioni delle voci

Rispetta i righi del PDF:

| PDF | `%%score` | Voci |
|---|---|---|
| 2 righi: Tenori I-II / Baritoni-Bassi | `%%score (T1 T2) (B1 B2)` | T1, T2 `clef=treble-8`; B1, B2 `clef=bass` |
| 4 righi, una voce ciascuno | `%%score [T1 T2 B1 B2]` | come sopra, ognuna col suo `name` |
| Solista + 2 righi del coro | `%%score S (T1 T2) (B1 B2)` | S `clef=treble-8` o `treble` come stampato |

**Chiave di violino senza 8 per voci maschili.** Molte partiture stampano tenori e solista in chiave di violino semplice, intendendo che si cantano un'ottava sotto. In ABC copia la chiave com'è stampata ma aggiungi `transpose=-12`: la stampa resta identica al PDF e il lettore suona all'ottava giusta (`V:T1 clef=treble transpose=-12 name="TEN.I-II"`). Senza, il lettore fa sentire ai tenori le note un'ottava sopra. `clef=treble-8` invece è già all'ottava giusta e non va trasposto. La verifica segnala le voci in chiave di violino senza 8 e senza trasposizione.

Le parentesi tonde mettono due voci sullo stesso rigo (gambi in su la prima, in giù la seconda); le quadre uniscono i righi con una graffa. `name` è l'etichetta del primo sistema, `subname` quella dei sistemi successivi: copiale dal PDF ("Ten. I", "Bar. Bass"…).

## Corpo

Una riga ABC per voce **per ogni sistema del PDF**, con le stesse battute: così le righe dello spartito digitale coincidono con quelle della carta.

```abc
[V:S] z2 z2 z !p!c | cc cc B2 | B3/2B/2 B3/2B/2 cB | A2 A^G AB |
w: O Bab-bu so-be-ra-nu chin sos che-los i-sta-des e sem-per
[V:T1] z6 | z4 "^Coro muto"B2 | B2 B2 B2 | c2 c2 c2 |
[V:T2] z6 | z4 ^G2 | ^G2 G2 G2 | A2 A2 A2 |
[V:B1] z6 | z4 E,2 | E,2 E,2 E,2 | E,2 E,2 E,2 |
[V:B2] z6 | z4 B,,2 | B,,2 B,,2 B,,2 | A,,2 A,,2 A,,2 |
```

- Altezze: `C D E F G A B` = ottava del Do centrale (C4…B4); `c d e f g a b` = C5…B5; `c'` = C6; `C,` = C3, `C,,` = C2. Diesis `^`, bemolle `_`, bequadro `=`.
- Durate (multipli di `L:`): `A2` doppio, `A/` o `A/2` metà, `A3/2` = L col punto, `A3` = tre volte L (con L:1/8 è una semiminima puntata), `A6` = minima puntata. Pause `z`; `x` = pausa invisibile (per una voce che tace dentro un rigo condiviso, se il PDF non disegna la pausa).
- Legatura di valore `A2-|A2`; legatura di portamento `(AB)`; terzina `(3ABc` (di crome con L:1/8), `(3B/c/B/` per semicrome.
- Accordo in una voce (raro: preferisci voci separate) `[CEG]`.
- Ritornelli `|: ... :|`, prima e seconda volta `[1 ... :|[2 ...`, doppia stanghetta `||`, fine `|]`.
- Decorazioni prima della nota: `!p!`, `!pp!`, `!f!`, `!mf!`, `!fermata!`, `!>!` (accento), `!<(!` … `!<)!` crescendo, `!>(!` … `!>)!` diminuendo.
- Indicazioni di testo sopra il rigo: `"^Solo"`, `"^Tutti"`, `"^Coro"`, `"^rit."`, `"^Da Capo per tre volte"`. Il "Da Capo" e il "Dal segno" restano scritti: il lettore suona il brano una volta sola; i ritornelli `|: :|` invece vengono ripetuti.
- Cambi di tempo in mezzo: `[M:2/4]` e `[Q:1/4=104]` dentro la riga.

## Testo sotto le note

- `w:` subito dopo la riga della voce che porta il testo nel PDF (di solito la prima voce, o il solista). Vale **solo per quella riga**: ogni sistema ha la sua `w:`.
- Sillabe separate da `-` (stessa parola) o spazio (parole diverse). Ogni sillaba va su una nota; le pause non prendono sillabe.
- `_` prolunga la sillaba precedente sulla nota successiva (melisma); `*` salta una nota (usalo per le note legate di valore e per le note senza testo); `~` unisce due parole sotto una nota (`e~in`); `|` salta alla battuta successiva (utile quando la voce entra dopo molte battute: `w: | | | O su-pre-mu Sen-`).
- Più strofe sotto le stesse note: più righe `w:` consecutive.
- Le strofe complete che il PDF stampa a parte vanno in fondo come `W:` (una riga per verso, `W:` vuota tra le strofe, eventuali intestazioni "Solista"/"Coro"); il testo stesso va anche nel catalogo (vedi `catalogo.md`).

## Controllo

`node scripts/verifica_spartito.js <id>` dalla radice del repository. Deve dire: avvisi ABC nessuno; durata delle battute tutte giuste; `% voci` con un nome per voce; audio con picco > 0 per ogni voce; nessun errore. Poi apri la foto e confrontala col PDF: testo allineato alle note giuste, chiavi, alterazioni, segni. Se una sillaba scivola, conta le note di quella riga (le legate vogliono `*`).
