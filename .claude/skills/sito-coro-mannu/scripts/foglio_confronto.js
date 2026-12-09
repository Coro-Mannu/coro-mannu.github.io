#!/usr/bin/env node
// Prepara il "foglio di confronto" per il maestro: per ogni sistema, il ritaglio della
// partitura originale e subito sotto lo stesso sistema dello spartito digitale. Si controlla
// a colpo d'occhio, rigo per rigo, prima che i coristi studino sulla versione digitale.
//
// uso (dalla radice del sito):
//   node <skill>/scripts/foglio_confronto.js <id> --sistema pagina1.png:y0:y1 [--sistema pagina1.png:y0:y1:x0:x1 ...]
//        [--uscita cartella]
// Un --sistema per ogni sistema del PDF, nell'ordine (y0-y1: dall'alto del primo rigo, con un
// margine per il testo sopra, al fondo del testo sotto l'ultimo rigo; x0-x1 facoltativi).
// Produce <uscita>/<id>-confronto.pdf (A4) e .html. Il numero di sistemi deve coincidere con le
// righe dello spartito digitale: se non coincide lo dice, perché vuol dire righe diverse dal PDF.
const { chromium } = require("playwright");
const fs = require("fs");
const os = require("os");
const path = require("path");

const arg = process.argv.slice(2);
const sistemi = [];
let uscita = os.tmpdir(), id = null, repo = process.cwd();
for (let i = 0; i < arg.length; i++) {
  if (arg[i] === "--sistema") {
    const [file, ...n] = arg[++i].split(":");
    const [y0, y1, x0, x1] = n.map(Number);
    sistemi.push({ file: path.resolve(file), y0, y1, x0, x1 });
  } else if (arg[i] === "--uscita") uscita = path.resolve(arg[++i]);
  else if (arg[i] === "--repo") repo = path.resolve(arg[++i]);
  else id = arg[i];
}
if (!id || !sistemi.length) { console.error("uso: foglio_confronto.js <id> --sistema pagina.png:y0:y1 ..."); process.exit(2); }
const abc = fs.readFileSync(path.join(repo, "spartiti", id + ".abc"), "utf8");
const titolo = /^T:(.+)$/m.exec(abc)?.[1] || id;
fs.mkdirSync(uscita, { recursive: true });

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 760, height: 1100 } });
  // dimensioni delle pagine scansionate
  const immagini = {};
  for (const s of sistemi) {
    if (!immagini[s.file]) {
      const dati = fs.readFileSync(s.file);
      const tipo = s.file.toLowerCase().endsWith(".jpg") || s.file.toLowerCase().endsWith(".jpeg") ? "image/jpeg" : "image/png";
      immagini[s.file] = { url: `data:${tipo};base64,${dati.toString("base64")}` };
    }
  }
  await p.setContent(`<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Confronto ${titolo}</title>
<style>
  body { font-family: sans-serif; margin: 0; padding: 16px; color: #222; }
  h1 { font-size: 20px; margin: 0 0 4px; } p.guida { margin: 0 0 14px; font-size: 13px; color: #555; }
  .coppia { break-inside: avoid; margin: 0 0 18px; border: 1px solid #ccc; border-radius: 6px; padding: 8px; }
  .coppia h2 { font-size: 13px; margin: 0 0 6px; color: #562432; }
  .etichetta { font-size: 11px; color: #777; margin: 4px 0 2px; }
  .ritaglio { position: relative; overflow: hidden; width: 100%; background: #fff; }
  .ritaglio img { position: absolute; left: 0; top: 0; }
  .digitale svg { display: block; width: 100% !important; height: auto; }
</style></head><body>
<h1>${titolo.replace(/</g, "&lt;")} — confronto con la partitura</h1>
<p class="guida">Per ogni sistema: sopra la partitura originale, sotto lo spartito digitale del sito. Controllare nota per nota, alterazioni, ritmi, legature, testo. Segnare le differenze con battuta e voce.</p>
<div id="coppie"></div><div id="abc" style="width:1000px"></div></body></html>`);
  await p.addScriptTag({ path: path.join(repo, "assets/abcjs-basic-min.js") });
  const esito = await p.evaluate(async ({ abc, sistemi, immagini }) => {
    ABCJS.renderAbc("abc", abc, { oneSvgPerLine: true, add_classes: true, staffwidth: 980, paddingleft: 0, paddingright: 8 });
    const svgs = [...document.querySelectorAll("#abc svg")].filter((s) => s.querySelector(".abcjs-staff"));
    const coppie = document.getElementById("coppie");
    for (let i = 0; i < Math.max(svgs.length, sistemi.length); i++) {
      const c = document.createElement("section"); c.className = "coppia";
      c.innerHTML = `<h2>Sistema ${i + 1}</h2>`;
      const s = sistemi[i];
      if (s) {
        const img = new Image(); img.src = immagini[s.file].url; await img.decode();
        const x0 = s.x0 ?? 0, x1 = s.x1 ?? img.naturalWidth;
        const r = document.createElement("div"); r.className = "ritaglio";
        c.insertAdjacentHTML("beforeend", '<div class="etichetta">Partitura originale</div>'); c.append(r);
        coppie.append(c);
        const scala = r.clientWidth / (x1 - x0);
        r.style.height = (s.y1 - s.y0) * scala + "px";
        img.style.width = img.naturalWidth * scala + "px";
        img.style.left = -x0 * scala + "px"; img.style.top = -s.y0 * scala + "px";
        r.append(img);
      } else c.insertAdjacentHTML("beforeend", '<div class="etichetta">(manca il ritaglio dell\'originale)</div>');
      c.insertAdjacentHTML("beforeend", '<div class="etichetta">Spartito digitale</div>');
      const d = document.createElement("div"); d.className = "digitale";
      if (svgs[i]) d.append(svgs[i]); else d.textContent = "(nessuna riga corrispondente nello spartito digitale)";
      c.append(d); coppie.append(c);
    }
    document.getElementById("abc").remove();
    return { righe: svgs.length, sistemi: sistemi.length };
  }, { abc, sistemi, immagini });
  const html = path.join(uscita, id + "-confronto.html");
  const pdf = path.join(uscita, id + "-confronto.pdf");
  fs.writeFileSync(html, await p.content());
  await p.pdf({ path: pdf, format: "A4", printBackground: true, margin: { top: "10mm", bottom: "10mm", left: "8mm", right: "8mm" } });
  await b.close();
  if (esito.righe !== esito.sistemi) console.log(`ATTENZIONE: ${esito.sistemi} sistemi nella partitura e ${esito.righe} righe nello spartito digitale: le righe devono coincidere`);
  console.log("foglio di confronto: " + pdf + "\n(anche in HTML: " + html + ")");
})();
