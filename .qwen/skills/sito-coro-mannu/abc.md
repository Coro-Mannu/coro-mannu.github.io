# Scrivere il file ABC di uno spartito del Coro Mannu

Parte della skill `sito-coro-mannu` (sezione 8.5): leggila tutta prima di scrivere o correggere un file in `spartiti/`.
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

