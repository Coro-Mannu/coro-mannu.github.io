#!/usr/bin/env node
// Controlla le "parti singole" (pagina di una voce sola) ricavate da assets/parti.js.
// uso (dalla radice del repository del sito):
//   node <skill>/scripts/verifica_parti.js [<id> ...]      (senza id: tutti gli spartiti in spartiti/)
// Per ogni spartito e ogni voce controlla che:
//   - la parte non abbia errori ABC (avvisi di abcjs = 0);
//   - le note della parte siano IDENTICHE, nello stesso ordine e con le stesse durate, a quelle
//     della stessa voce nello spartito completo;
//   - ogni sillaba della parte stia sotto una nota che, nello spartito completo, comincia nello
//     stesso istante di quella sillaba in una voce del coro (o nella voce stessa): nessuna sillaba spostata.
// Stampa, per le voci senza testo proprio, quante sillabe sono state ricavate dalle altre voci.
// Esce con codice 1 se trova un problema.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const repo = process.cwd();
let ids = process.argv.slice(2);
if (!ids.length) ids = fs.readdirSync(path.join(repo, "spartiti")).filter((f) => f.endsWith(".abc")).map((f) => f.slice(0, -4)).sort();
if (!fs.existsSync(path.join(repo, "assets/parti.js"))) { console.error("lancialo dalla radice del sito (manca assets/parti.js)"); process.exit(2); }

function nelBrowser([testo]) {
  const pulisci = (s) => (s || "").replace(/[~\s]+/g, " ").trim();
  // eventi di ogni voce, riga per riga, con istante d'inizio (in interi) dall'inizio del brano
  function eventi(abc) {
    const [brano] = ABCJS.parseOnly(abc);
    const voci = [];
    let inizioRiga = 0;
    for (const linea of brano.lines.filter((l) => l.staff)) {
      let k = 0, fineRiga = inizioRiga;
      linea.staff.forEach((st) => st.voices.forEach((v) => {
        let t = inizioRiga, molt = 1;
        const lista = (voci[k++] ??= []);
        for (const e of v) {
          if (e.el_type !== "note") continue;
          if (e.startTriplet) molt = e.tripletMultiplier || 1;
          const dur = (e.duration || 0) * molt;
          if (e.endTriplet) molt = 1;
          if (dur <= 0) continue;
          lista.push({ t: Math.round(t * 1e6) / 1e6, dur, note: e.rest ? "z" : (e.midiPitches || e.pitches || []).map((p) => p.pitch).join("+"),
            pausa: !!e.rest, sillabe: (e.lyric || []).map((l) => pulisci(l.syllable)) });
          t += dur;
        }
        fineRiga = Math.max(fineRiga, t);
      }));
      inizioRiga = fineRiga;
    }
    return voci;
  }
  const nomi = /^% voci: (.+)$/m.exec(testo)?.[1].split("|").map((v) => v.trim()) || [];
  const tutto = eventi(testo);
  const esito = [];
  for (let i = 0; i < nomi.length; i++) {
    const r = { voce: nomi[i], problemi: [], ricavato: false, sillabe: 0 };
    const parte = parteAbc(testo, i, ABCJS);
    if (!parte) { r.problemi.push("parte non ricavata"); esito.push(r); continue; }
    r.ricavato = parte.ricavato;
    const div = document.createElement("div");
    document.body.append(div);
    const [vis] = ABCJS.renderAbc(div, parte.abc, { staffwidth: 360, wrap: { minSpacing: 1.8, maxSpacing: 2.7, preferredMeasuresPerLine: 3 } });
    for (const a of vis.warnings || []) r.problemi.push("avviso abcjs: " + a.replace(/<[^>]+>/g, ""));
    div.remove();
    const mia = eventi(parte.abc)[0] || [];
    const orig = tutto[i] || [];
    const firma = (l) => l.map((e) => e.note + "/" + e.dur.toFixed(4)).join(" ");
    if (firma(mia) !== firma(orig.map((e) => ({ ...e, note: e.note })))) {
      const n = mia.findIndex((e, k) => !orig[k] || e.note + e.dur !== orig[k].note + orig[k].dur);
      r.problemi.push(`note diverse dallo spartito completo (prima differenza all'evento ${n + 1})`);
    }
    mia.forEach((e, k) => {
      e.sillabe.forEach((s, strofa) => {
        if (!s) return;
        r.sillabe++;
        if (e.pausa) { r.problemi.push(`sillaba "${s}" sotto una pausa (istante ${e.t})`); return; }
        const t = orig[k]?.t ?? e.t;
        const trovata = tutto.some((voce) => voce.some((x) => !x.pausa && Math.abs(x.t - t) < 1e-6 && x.sillabe.includes(s)));
        if (!trovata) r.problemi.push(`sillaba "${s}" (strofa ${strofa + 1}) all'istante ${t}: nessuna voce la canta lì`);
      });
    });
    esito.push(r);
  }
  return esito;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent("<!doctype html><body></body>");
  await p.addScriptTag({ path: path.join(repo, "assets/abcjs-basic-min.js") });
  await p.addScriptTag({ path: path.join(repo, "assets/parti.js") });
  let totale = 0;
  for (const id of ids) {
    const testo = fs.readFileSync(path.join(repo, "spartiti", id + ".abc"), "utf8");
    const esito = await p.evaluate(nelBrowser, [testo]);
    console.log("== " + id);
    for (const r of esito) {
      totale += r.problemi.length;
      console.log(`   ${r.problemi.length ? "NO" : "OK"}  ${r.voce}: ${r.sillabe} sillabe${r.ricavato ? " (in parte ricavate dalle altre voci)" : ""}`);
      for (const pr of r.problemi.slice(0, 8)) console.log("       - " + pr);
      if (r.problemi.length > 8) console.log(`       … e altri ${r.problemi.length - 8}`);
    }
  }
  await b.close();
  console.log(totale ? `\n${totale} problemi` : "\nnessun problema");
  process.exit(totale ? 1 : 0);
})();
