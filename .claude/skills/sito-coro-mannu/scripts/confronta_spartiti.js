#!/usr/bin/env node
// Confronta due trascrizioni ABC dello stesso brano, nota per nota (altezza reale e durata),
// battuta per battuta e voce per voce. Serve per la doppia lettura: la seconda trascrizione,
// fatta senza guardare la prima, deve coincidere; ogni differenza va risolta sulla scansione.
//
// uso: node <skill>/scripts/confronta_spartiti.js prima.abc seconda.abc [--repo <cartella del sito>]
// Il testo sotto le note, i nomi delle voci e l'impaginazione non contano: solo la musica.
// Esce con codice 1 se ci sono differenze.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const estrai = require("./lib/estrai.js");

const arg = process.argv.slice(2);
const i = arg.indexOf("--repo");
const repo = path.resolve(i >= 0 ? arg.splice(i, 2)[1] : process.cwd());
const [fa, fb] = arg;
if (!fa || !fb) { console.error("uso: confronta_spartiti.js prima.abc seconda.abc"); process.exit(2); }
const libreria = path.join(repo, "assets/abcjs-basic-min.js");
if (!fs.existsSync(libreria)) { console.error("non trovo " + libreria + ": lancia dalla radice del sito o usa --repo"); process.exit(2); }

const q = (d) => +(d * 4).toFixed(3);
const descr = (b) => (b || []).map((x) => x.nomi + (Math.abs(x.dur - 0.25) > 1e-9 ? `(${q(x.dur)})` : "")).join(" ") || "(niente)";

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto("about:blank");
  await p.addScriptTag({ path: libreria });
  const A = await p.evaluate(estrai, fs.readFileSync(fa, "utf8"));
  const B = await p.evaluate(estrai, fs.readFileSync(fb, "utf8"));
  await b.close();

  const diff = [];
  if (A.voci.length !== B.voci.length) diff.push(`numero di voci diverso: ${A.voci.length} contro ${B.voci.length}`);
  const nv = Math.min(A.voci.length, B.voci.length);
  let battuteTot = 0, noteTot = 0;
  for (let k = 0; k < nv; k++) {
    const va = A.voci[k], vb = B.voci[k];
    const nome = va.nome;
    if (va.battute.length !== vb.battute.length) diff.push(`${nome}: ${va.battute.length} battute contro ${vb.battute.length}`);
    const nb = Math.max(va.battute.length, vb.battute.length);
    battuteTot = Math.max(battuteTot, nb);
    for (let n = 0; n < nb; n++) {
      const ba = va.battute[n] || [], bb = vb.battute[n] || [];
      noteTot += ba.length;
      const uguale = ba.length === bb.length && ba.every((x, j) =>
        Math.abs(x.dur - bb[j].dur) < 1e-9 && x.midi.length === bb[j].midi.length && x.midi.every((m, h) => m === bb[j].midi[h]));
      if (!uguale) diff.push(`battuta ${n + 1}, ${nome}:\n      prima:   ${descr(ba)}\n      seconda: ${descr(bb)}`);
    }
  }
  console.log(`Confronto ${path.basename(fa)} ↔ ${path.basename(fb)}: ${nv} voci, ${battuteTot} battute, ${noteTot} note/pause nella prima.`);
  if (!diff.length) { console.log("Le due letture coincidono nota per nota."); process.exit(0); }
  console.log(`${diff.length} differenze da risolvere guardando la scansione ingrandita:\n  ` + diff.join("\n  "));
  process.exit(1);
})();
