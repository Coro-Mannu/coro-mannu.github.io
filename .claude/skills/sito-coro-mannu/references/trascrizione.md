# Leggere una partitura scansionata

L'obiettivo è uno spartito digitale **identico** alla copia cartacea del maestro: stesse note, ritmi, alterazioni, legature, dinamiche, corone, ritornelli, testo sotto le note, e stessa divisione in sistemi (righe). Il coro confronta le due copie: un "miglioramento" diventa un errore. Dove la fonte è ambigua o sembra sbagliata, trascrivi quello che si legge e annota il dubbio per il resoconto.

## 1. Preparare le immagini

- PDF: `pdftoppm -r 300 -png partitura.pdf pagina` (una PNG per pagina). Foto o screenshot: usali così come sono.
- Guarda prima la pagina intera (Read sull'immagine) per capire: titolo, autori, quanti righi per sistema e quali voci, chiavi (violino, violino con l'8 sotto, basso), armatura, tempo, numero di sistemi, testo sotto le note, strofe stampate a parte.
- `python3 scripts/righi.py pagina-1.png` elenca i righi con il centro. Raggruppali in sistemi guardando la pagina (i righi di un sistema sono uniti dalla graffa/stanghetta a sinistra; tra un sistema e l'altro c'è più spazio).
- Righi curvi o storti (foto di un libro): `scripts/raddrizza.py pagina.png dritta.png c1,c2,...` e lavora sull'immagine raddrizzata.

## 2. Leggere le note

- Per ogni sistema: `python3 scripts/note.py pagina-1.png sis1.png --righi 410:g,520:g,640:f --zoom 2.5` (aggiungi `--x0/--x1` per ingrandire mezzo sistema o poche battute se le note sono fitte). Le etichette rosse/blu danno il nome di ogni linea e spazio, in ABC e in notazione scientifica; in alto in verde le coordinate x della pagina per ritagliare.
- Leggi **battuta per battuta e voce per voce**, con ritagli piccoli (3-4 battute) quando serve: le immagini intere ridimensionate ingannano sulle posizioni delle teste.
- Due voci sullo stesso rigo (Tenori I-II, Baritoni-Bassi): gambi in su = voce superiore (T1, B1/Baritoni), gambi in giù = voce inferiore (T2, B2/Bassi). Una sola testa con due gambi = unisono, va scritta in entrambe le voci. Pause sopra/sotto il rigo appartengono alla voce di quella parte.
- Accordi con un solo gambo su un rigo a due voci: la nota alta alla voce superiore, la bassa all'inferiore.
- Chiave di violino con l'8 sotto (tenori): in ABC si scrive la nota come appare sul rigo e si dichiara `clef=treble-8`; il lettore la suona un'ottava sotto. Chiave di violino senza 8 per tenori o solista (il coro è maschile): tieni la chiave come stampata e aggiungi `transpose=-12`, così la stampa resta uguale e il suono è all'ottava giusta (vedi `abc.md`).
- Alterazioni: valgono fino alla fine della battuta per quella nota e ottava, come in ABC. Scrivi l'alterazione dove è stampata; se dentro la stessa battuta compare un bequadro, scrivi `=`. Le alterazioni di cortesia stampate vanno messe (non cambiano il suono).
- Ritmo: conta i valori di ogni battuta rispetto al tempo in chiave; terzine `(3`, punti, legature di valore. La verifica automatica segnala le battute in cui le voci non tornano, ma non trova una nota sbagliata della stessa durata: quella la trovi solo leggendo.
- Testo sotto le note: annota sotto quale rigo/voce è stampato, come sono divise le sillabe, dove ci sono melismi (una sillaba su più note) e legature di valore.
- Segni: dinamiche (p, pp, f, mf, crescendo/diminuendo a forcella), corone, accenti, "Solo", "Tutti", "Coro", "a bocca chiusa"/"coro muto", tempo/metronomo, "D.C.", "Fine", segno, ritornelli e prime/seconde volte.

## 3. Quando la fonte è difficile

- Scansione a bassa risoluzione: ingrandisci di più e usa l'armonia **solo per scegliere tra due letture possibili**, mai per inventare. Segna il dubbio.
- Note che sembrano sbagliate (es. una dissonanza strana): trascrivi quello che è stampato e segnalalo ("battuta 11, Ten. I: Fa# sopra un accordo di Do, suona strano").
- Due diesis o segni sovrapposti, macchie, pieghe: scegli la lettura più probabile e segnalala.
- Testo illeggibile o dialetto incerto: copia le lettere come sono stampate, non "correggere" il sardo; segnala.
- Più pagine: controlla che le battute si colleghino (legature a cavallo di pagina, ritornelli che iniziano in una pagina e finiscono nell'altra).

## 4. Prima di scrivere il file

Annota, per ogni sistema, il numero di battute per ciascun rigo: è il riscontro che la verifica automatica stampa ("battute per riga") e deve coincidere. Tieni una lista dei dubbi con battuta e voce: finirà nel resoconto all'utente.
