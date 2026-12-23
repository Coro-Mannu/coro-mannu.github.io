#!/usr/bin/env python3
"""Legge le note cantate in una traccia audio di una voce (es. media/x-tenori-secondi.m4a).

Serve a controllare che uno spartito corrisponda alle tracce del coro PRIMA di trascriverlo
o pubblicarlo: stessa melodia, stessa voce che la canta, stessa tonalità. Una partitura trovata
in rete può essere un altro arrangiamento (es. melodia ai baritoni invece che ai tenori secondi).

uso (dalla radice del repository):
  python3 <skill>/scripts/note_audio.py media/x-tenori-secondi.m4a [--voce tenori-secondi]
                                        [--da 0] [--a 30]

Stampa: quanto la registrazione è crescente/calante rispetto al La 440 (in cent), le note più
frequenti (indizio sulla tonalità) e la sequenza delle note "tempo:nota/durata" in notazione
scientifica (C4 = Do centrale), già corretta per l'intonazione. È una lettura automatica di una
voce sola: è affidabile sul profilo della melodia e sulle note tenute, meno su note brevi,
glissati e passaggi in cui si sentono altre voci. Usala per confrontare, non per trascrivere.
Serve ffmpeg (per convertire l'audio) e numpy.
"""
import argparse
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np

NOMI = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
ITA = {"C": "Do", "D": "Re", "E": "Mi", "F": "Fa", "G": "Sol", "A": "La", "B": "Si"}
# estensione approssimativa (Hz) per voce: limita gli errori d'ottava
ESTENSIONI = {
    "tenori-primi": (120, 600), "tenori-secondi": (100, 500),
    "baritoni": (75, 420), "bassi": (55, 330), "insieme": (55, 600),
}


def carica(percorso, sr=16000):
    with tempfile.TemporaryDirectory() as d:
        wav = os.path.join(d, "a.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", percorso, "-ac", "1", "-ar", str(sr), wav], check=True)
        with wave.open(wav) as w:
            x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
    return x, sr


def yin(fr, sr, fmin, fmax, soglia=0.15):
    tmin, tmax = int(sr / fmax), int(sr / fmin)
    n = len(fr) - tmax
    d = np.array([np.sum((fr[:n] - fr[t:t + n]) ** 2) for t in range(tmax)])
    c = np.cumsum(d[1:])
    dn = np.ones_like(d)
    dn[1:] = d[1:] * np.arange(1, tmax) / np.maximum(c, 1e-12)
    for t in range(max(tmin, 1), tmax - 1):
        if dn[t] < soglia:
            while t + 1 < tmax - 1 and dn[t + 1] < dn[t]:
                t += 1
            a, b, cc = dn[t - 1], dn[t], dn[t + 1]
            den = a - 2 * b + cc
            return sr / (t + (0.5 * (a - cc) / den if den else 0))
    return None


def nome(n, italiano=False):
    base = NOMI[n % 12]
    if italiano:
        base = ITA[base[0]] + ("#" if "#" in base else "")
    return f"{base}{n // 12 - 1}"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("audio")
    ap.add_argument("--voce", choices=sorted(ESTENSIONI), help="per scegliere l'estensione (dal nome del file se manca)")
    ap.add_argument("--da", type=float, default=0, help="secondo di inizio")
    ap.add_argument("--a", type=float, default=None, help="secondo di fine")
    ap.add_argument("--italiano", action="store_true", help="nomi Do Re Mi invece di C D E")
    a = ap.parse_args()
    voce = a.voce or next((v for v in ESTENSIONI if v in os.path.basename(a.audio)), "insieme")
    fmin, fmax = ESTENSIONI[voce]
    x, sr = carica(a.audio)
    x = x[int(a.da * sr): None if a.a is None else int(a.a * sr)]
    passo, finestra = 0.04, 1200
    hop = int(sr * passo)
    rms = np.sqrt(np.mean(x ** 2)) or 1
    p = []
    for i in range(0, max(len(x) - finestra, 0), hop):
        fr = x[i:i + finestra]
        f = yin(fr, sr, fmin, fmax) if np.sqrt(np.mean(fr ** 2)) >= 0.25 * rms else None
        p.append(np.nan if f is None else 12 * np.log2(f / 440) + 69)
    p = np.array(p)
    v = p[~np.isnan(p)]
    if not len(v):
        sys.exit("nessuna nota riconosciuta (traccia muta o troppo rumorosa)")
    scarto = np.angle(np.mean(np.exp(2j * np.pi * v))) / (2 * np.pi)
    q = np.round(p - scarto)
    print(f"voce: {voce} · intonazione {scarto * 100:+.0f} cent rispetto al La 440 · parti cantate {len(v) / len(p):.0%}")
    cont = np.bincount((q[~np.isnan(q)].astype(int)) % 12, minlength=12)
    ordine = np.argsort(-cont)[:7]
    print("note più frequenti:", " ".join(f"{NOMI[k]}({cont[k] / cont.sum():.0%})" for k in ordine))
    # segmenti di almeno 0,16 s, uniti se la stessa nota riprende subito
    segm, cur, ini = [], None, 0
    for k in range(len(q) + 1):
        n = None if k == len(q) or np.isnan(q[k]) else int(q[k])
        if n != cur:
            if cur is not None and k - ini >= 4:
                segm.append([ini * passo, (k - ini) * passo, cur])
            cur, ini = n, k
    uniti = []
    for t, d, n in segm:
        if uniti and uniti[-1][2] == n and t - (uniti[-1][0] + uniti[-1][1]) < 0.2:
            uniti[-1][1] = t + d - uniti[-1][0]
        else:
            uniti.append([t, d, n])
    print("note (secondo:nota/durata):")
    riga = [f"{t + a.da:.1f}:{nome(n, a.italiano)}/{d:.1f}" for t, d, n in uniti]
    for i in range(0, len(riga), 10):
        print("  " + "  ".join(riga[i:i + 10]))


if __name__ == "__main__":
    main()
