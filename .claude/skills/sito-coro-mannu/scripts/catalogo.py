#!/usr/bin/env python3
"""Aggiunge o aggiorna un brano in data/catalogo.json senza riformattare il resto del file.

uso (dalla radice del repository del sito):
  catalogo.py --id babbu-nostru [--titolo "..."] [--sottotitolo "..."] [--testo-file strofe.txt]
              [--spartito spartiti/babbu-nostru.abc] [--pdf media/x.pdf | https://...]
              [--radici babbu-nostru] [--traccia tenori-primi=media/x.m4a] [--traccia bassi=https://...]
              [--traccia "insieme=media/x-solo.m4a|Solista"]   (dopo | un titolo per la traccia)
              [--togli-tracce] [--togli CAMPO] [--prova]

- Se l'id non esiste crea il brano in fondo (servono --titolo).
- Le tracce si aggiungono a quelle già presenti (stessa voce e file = non duplicata);
  --togli-tracce le azzera prima. Voci valide: tenori-primi, tenori-secondi, baritoni, bassi, insieme.
- I file locali (spartiti/, media/) devono esistere davvero; i link devono essere https://.
- Nel testo gli apostrofi diritti ' diventano tipografici ’.
- --prova mostra il risultato senza scrivere.
- "note" (indicazioni) e "occasioni" non hanno opzioni: si modificano a mano nel blocco del brano,
  poi si controlla con: python3 -c "import json;json.load(open('data/catalogo.json'))"
Il blocco del brano viene riscritto su più righe; il resto del file resta identico, così il diff è pulito.
"""
import argparse
import json
import os
import re
import sys

VOCI = {"tenori-primi", "tenori-secondi", "baritoni", "bassi", "insieme"}
ORDINE = ["id", "titolo", "spartito", "pdf", "radici", "sottotitolo", "testo", "tracce", "note", "occasioni"]

ap = argparse.ArgumentParser()
ap.add_argument("--file", default="data/catalogo.json")
ap.add_argument("--id", required=True)
ap.add_argument("--titolo")
ap.add_argument("--sottotitolo")
ap.add_argument("--testo-file")
ap.add_argument("--spartito")
ap.add_argument("--pdf")
ap.add_argument("--radici")
ap.add_argument("--traccia", action="append", default=[])
ap.add_argument("--togli-tracce", action="store_true")
ap.add_argument("--togli", action="append", default=[])
ap.add_argument("--prova", action="store_true")
a = ap.parse_args()

if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", a.id):
    sys.exit("id non valido: solo minuscole, cifre e trattini (es. su-bolu-e-s-astore)")
radice = os.path.dirname(os.path.abspath(a.file)).rsplit(os.sep + "data", 1)[0]
grezzo = open(a.file, encoding="utf-8").read()
dati = json.loads(grezzo)
brani = dati["brani"]


def controlla_file(percorso, cartella):
    if percorso.startswith("https://"):
        return
    if not percorso.startswith(cartella + "/"):
        sys.exit(f"{percorso}: deve stare in {cartella}/ oppure essere un link https://")
    if not os.path.exists(os.path.join(radice, percorso)):
        sys.exit(f"{percorso}: il file non esiste nel repository")


esistente = next((b for b in brani if b["id"] == a.id), None)
brano = dict(esistente) if esistente else {"id": a.id}
if not esistente and not a.titolo:
    sys.exit("brano nuovo: serve --titolo")
for campo in ("titolo", "sottotitolo", "radici"):
    if getattr(a, campo) is not None:
        brano[campo] = getattr(a, campo).strip()
if a.spartito:
    if not re.fullmatch(r"spartiti/[a-z0-9-]+\.abc", a.spartito):
        sys.exit("lo spartito deve essere spartiti/<nome>.abc (minuscole, cifre, trattini)")
    controlla_file(a.spartito, "spartiti")
    brano["spartito"] = a.spartito
if a.pdf:
    controlla_file(a.pdf, "media")
    brano["pdf"] = a.pdf
if a.testo_file:
    testo = open(a.testo_file, encoding="utf-8").read().replace("\r\n", "\n").strip()
    testo = re.sub(r"\n{3,}", "\n\n", testo).replace("'", "’")
    brano["testo"] = testo
if a.togli_tracce:
    brano.pop("tracce", None)
for t in a.traccia:
    voce, _, file = t.partition("=")
    file, _, titolo_traccia = file.partition("|")
    if voce not in VOCI:
        sys.exit(f"voce '{voce}' non valida: usa {', '.join(sorted(VOCI))}")
    controlla_file(file, "media")
    tracce = brano.setdefault("tracce", [])
    if not any(x["voce"] == voce and x["file"] == file for x in tracce):
        nuova = {"voce": voce, "file": file}
        if titolo_traccia:
            nuova["titolo"] = titolo_traccia.strip()
        tracce.append(nuova)
for campo in a.togli:
    if campo in ("id", "titolo"):
        sys.exit("id e titolo non si tolgono")
    brano.pop(campo, None)

ordinato = {k: brano[k] for k in ORDINE if k in brano}
ordinato.update({k: v for k, v in brano.items() if k not in ordinato})


def blocco(b):
    righe = []
    for k, v in b.items():
        if isinstance(v, list):
            interni = ",\n".join("        " + json.dumps(x, ensure_ascii=False) for x in v)
            righe.append(f'      {json.dumps(k)}: [\n{interni}\n      ]')
        else:
            righe.append(f"      {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}")
    return "    {\n" + ",\n".join(righe) + "\n    }"


def trova_oggetto(testo, id_):
    """Inizio (a capo incluso il rientro) e fine dell'oggetto del brano con quell'id.
    Scorre il file una volta, tenendo conto delle stringhe, e prende gli oggetti dentro "brani"."""
    profondita, in_str, esc, apertura = 0, False, False, None
    for i, c in enumerate(testo):
        if in_str:
            if esc:
                esc = False
            elif c == "\\":
                esc = True
            elif c == '"':
                in_str = False
            continue
        if c == '"':
            in_str = True
        elif c in "{[":
            profondita += 1
            if c == "{" and profondita == 3:
                apertura = i
        elif c in "}]":
            if c == "}" and profondita == 3 and apertura is not None:
                if json.loads(testo[apertura:i + 1]).get("id") == id_:
                    return testo.rfind("\n", 0, apertura) + 1, i + 1
            profondita -= 1
    return None


nuovo_blocco = blocco(ordinato)
if esistente:
    ini, fin = trova_oggetto(grezzo, a.id)
    risultato = grezzo[:ini] + nuovo_blocco + grezzo[fin:]
else:
    chiusura = grezzo.rstrip().rfind("]")
    prima = grezzo[:chiusura].rstrip()
    risultato = prima + ",\n" + nuovo_blocco + "\n  " + grezzo[chiusura:]

verifica = json.loads(risultato)
assert [b["id"] for b in verifica["brani"]].count(a.id) == 1
assert len(verifica["brani"]) == len(brani) + (0 if esistente else 1)
print(nuovo_blocco)
if a.prova:
    print("\n(prova: niente scritto)")
else:
    open(a.file, "w", encoding="utf-8").write(risultato)
    print(f"\n{'aggiornato' if esistente else 'aggiunto'} {a.id} in {a.file}")
