"use strict";
// Parte singola: dallo spartito completo (ABC) ricava lo spartito di una sola voce, con il suo testo.
// indice = posizione della voce nell'ordine di "% voci:" (che è lo stesso di %%score).
// Se in una riga la voce non ha testo proprio, il testo si ricava da UNA voce del coro che ce l'ha
// (la più vicina), mettendo ogni sillaba sotto la nota che comincia nello stesso istante.
// Il solista non è mai usato come fonte: mentre canta lui, il coro spesso fa il "coro muto".
function parteAbc(testo, indice, ABCJS) {
  const righe = testo.replace(/\r/g, "").split("\n");
  const inizioCorpo = righe.findIndex((r) => /^\[V:/.test(r));
  if (inizioCorpo < 0) return null;
  const testa = righe.slice(0, inizioCorpo);
  const corpo = righe.slice(inizioCorpo);
  const definite = testa.filter((r) => /^V:/.test(r)).map((r) => /^V:\s*(\S+)/.exec(r)[1]);
  const score = testa.find((r) => /^%%(score|staves)/.test(r));
  const ordine = score ? score.replace(/^%%\S+/, "").replace(/[[\](){}|]/g, " ").trim().split(/\s+/) : definite;
  const id = ordine[indice];
  if (!id) return null;

  const mie = [];      // righe musicali della voce, ciascuna con i suoi w:
  const strofe = [];   // W: = testo stampato in fondo
  let corrente = null;
  for (const r of corpo) {
    const v = /^\[V:\s*([^\]\s]+)\]/.exec(r);
    if (v) { corrente = v[1]; if (corrente === id) mie.push({ musica: pauseVisibili(r), w: [] }); continue; }
    if (/^w:/.test(r)) { if (corrente === id && mie.length) mie.at(-1).w.push(r); continue; }
    if (/^W:/.test(r)) strofe.push(r);
  }
  let ricavato = false;
  if (mie.some((m) => !m.w.length)) {
    const nomi = /^% voci: (.+)$/m.exec(testo)?.[1].split("|").map((v) => v.trim()) || [];
    const solisti = nomi.map((n, i) => (/^(solista|solo)\b/i.test(n) && !/ e /i.test(n) ? i : -1)).filter((i) => i >= 0);
    testoRicavato(testo, indice, ABCJS, solisti).forEach((ws, i) => {
      if (mie[i] && !mie[i].w.length && ws.length) { mie[i].w = ws; ricavato = true; }
    });
  }
  const nuovaTesta = testa
    .filter((r) => !/^%%(score|staves|stretchlast)/.test(r) && (!/^V:/.test(r) || /^V:\s*(\S+)/.exec(r)[1] === id))
    .map((r) => (/^V:/.test(r) ? r.replace(/\s(sub)?name=("[^"]*"|\S+)/g, "").replace(/\sstem=\S+/g, "") : r));
  nuovaTesta.splice(nuovaTesta.findIndex((r) => /^K:/.test(r)), 0, "%%score " + id, "%%barnumbers 1");
  return { abc: [...nuovaTesta, ...mie.flatMap((m) => [m.musica, ...m.w]), ...strofe].join("\n"), ricavato };
}

// Nello spartito completo le pause "x" sono invisibili (per non affollare il rigo condiviso);
// nella parte singola devono vedersi. Si toccano solo le note, non testi tra virgolette, !...! e [campi].
function pauseVisibili(riga) {
  return riga.split(/("[^"]*"|![^!]*!|\[[A-Za-z]:[^\]]*\])/).map((pezzo, i) => (i % 2 ? pezzo : pezzo.replace(/x/g, "z"))).join("");
}

function testoRicavato(testo, indice, ABCJS, esclusi) {
  const [brano] = ABCJS.parseOnly(testo);
  const risultato = [];
  for (const linea of brano.lines.filter((l) => l.staff)) {
    const vociRiga = [];
    linea.staff.forEach((st) => st.voices.forEach((v) => {
      let t = 0, molt = 1;
      const eventi = [];
      for (const e of v) {
        if (e.el_type !== "note") continue;
        if (e.startTriplet) molt = e.tripletMultiplier || 1;
        const dur = (e.duration || 0) * molt;
        if (e.endTriplet) molt = 1;
        if (dur <= 0) continue;
        eventi.push({ t, dur, pausa: !!e.rest, legata: (e.pitches || []).some((p) => p.endTie), sillabe: e.lyric || null });
        t += dur;
      }
      vociRiga.push(eventi);
    }));
    const mie = vociRiga[indice];
    const fonte = vociRiga
      .map((eventi, i) => ({ eventi, i }))
      .filter((f) => f.i !== indice && !esclusi.includes(f.i) && f.eventi.some((e) => e.sillabe))
      .sort((a, b) => Math.abs(a.i - indice) - Math.abs(b.i - indice) || a.i - b.i)[0];
    if (!mie || !fonte) { risultato.push([]); continue; }
    const numeroStrofe = Math.max(...fonte.eventi.map((e) => e.sillabe?.length || 0));
    const ws = [];
    for (let s = 0; s < numeroStrofe; s++) {
      // Un simbolo per ogni nota E per ogni pausa: abcjs assegna anche alle pause i "*".
      const pezzi = [];
      let ultimo = "salta";
      for (const n of mie) {
        if (n.pausa || n.legata) { pezzi.push("*"); ultimo = n.pausa ? "salta" : ultimo; continue; }
        const insieme = fonte.eventi.find((x) => !x.pausa && Math.abs(x.t - n.t) < 1e-6);
        const sillaba = insieme?.sillabe?.[s];
        if (sillaba && sillaba.syllable !== "") {
          pezzi.push(sillaba.syllable.replace(/\s+/g, "~") + (sillaba.divider === "-" ? "-" : ""));
          ultimo = "sillaba";
          continue;
        }
        const tiene = fonte.eventi.some((x) => !x.pausa && x.t < n.t - 1e-6 && x.t + x.dur > n.t + 1e-6);
        if (tiene && ultimo === "sillaba") pezzi.push("_");
        else { pezzi.push("*"); ultimo = "salta"; }
      }
      // "Sil-" seguita da altro va unita senza spazio: in ABC "na-tu" è una parola su due note.
      const riga = pezzi.map((p, i) => (p.endsWith("-") && !/^[*_]$/.test(pezzi[i + 1] || "*") ? p : p + " ")).join("").trim();
      if (/[^*_\s-]/.test(riga)) ws.push("w: " + riga);
    }
    risultato.push(ws);
  }
  return risultato;
}

if (typeof module !== "undefined") module.exports = { parteAbc };
