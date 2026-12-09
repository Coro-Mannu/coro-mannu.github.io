#!/usr/bin/env node
// Controlla uno o più spartiti del sito come li vedrà il coro.
// uso (dalla radice del repository del sito):
//   node <skill>/scripts/verifica_spartito.js <id> [<id> ...] [--repo <cartella>] [--foto <cartella>] [--note]
// Per ogni spartito stampa:
//   - avvisi di abcjs (errori di sintassi ABC: devono essere zero);
//   - battute per riga per ogni rigo/voce: confrontale con le battute per sistema del PDF;
//   - i tasti voce mostrati e la durata;
//   - per il coro intero e per ogni voce: picco audio (0 = voce muta) e tempo di preparazione;
//   - errori della pagina e richieste fallite;
//   - controlli musicali (da guardare, non sono per forza errori): note fuori dall'estensione
//     della voce, incroci tra le due voci di un rigo, salti oltre l'ottava;
//   - con --note: l'elenco di tutte le note, battuta per battuta e voce per voce, per la
//     rilettura sulla scansione (nome scritto ABC e nome reale, es. "^G Sol#3").
// e salva una foto della scheda Spartito in <foto>/<id>.png da guardare (default: cartella temporanea).
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const arg = process.argv.slice(2);
const opz = (n, d) => { const i = arg.indexOf(n); if (i < 0) return d; const v = arg[i + 1]; arg.splice(i, 2); return v; };
const repo = path.resolve(opz("--repo", process.cwd()));
const foto = path.resolve(opz("--foto", fs.mkdtempSync(path.join(os.tmpdir(), "spartiti-"))));
const elencoNote = arg.includes("--note"); if (elencoNote) arg.splice(arg.indexOf("--note"), 1);
const ids = arg;
const estrai = require("./lib/estrai.js");
const controlli = require("./lib/controlli.js");
if (!ids.length) { console.error("indica almeno un id di spartito (nome del file in spartiti/ senza .abc)"); process.exit(2); }
if (!fs.existsSync(path.join(repo, "data/catalogo.json"))) { console.error("non trovo data/catalogo.json in " + repo + ": usa --repo"); process.exit(2); }

const porta = 8700 + Math.floor(Math.random() * 200);
const server = spawn("python3", ["-m", "http.server", String(porta), "--bind", "127.0.0.1"], { cwd: repo, stdio: "ignore" });
const base = `http://127.0.0.1:${porta}/`;

(async () => {
  for (let i = 0; i < 50; i++) { try { await fetch(base); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  let problemi = 0;
  try {
    for (const id of ids) {
      const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
      const err = [];
      p.on("pageerror", (e) => err.push(e.message));
      p.on("console", (m) => { if (m.type() === "error") err.push(m.text()); });
      p.on("response", (r) => { if (r.status() >= 400) err.push(r.status() + " " + r.url()); });
      const catalogo = JSON.parse(fs.readFileSync(path.join(repo, "data/catalogo.json"), "utf8"));
      const voce = catalogo.brani.find((x) => x.spartito === `spartiti/${id}.abc`);
      console.log(`\n=== ${id}` + (voce ? `  (catalogo: "${voce.titolo}", id ${voce.id})` : "  ATTENZIONE: nessuna voce del catalogo punta a questo spartito"));
      if (!voce) problemi++;
      if (voce) {
        await p.goto(base + "#brano/" + voce.id + "/spartito");
        try { await p.waitForSelector("#spartito .pentagramma svg", { timeout: 20000 }); }
        catch { console.log("  !!   lo spartito non compare nella scheda del brano"); problemi++; await p.close(); continue; }
      } else {
        // Non ancora nel catalogo: controllo solo il file, su una pagina vuota.
        await p.goto(base + "data/catalogo.json");
        await p.addScriptTag({ url: base + "assets/abcjs-basic-min.js" });
      }
      const info = await p.evaluate(async (id) => {
        const testo = await (await fetch("/spartiti/" + id + ".abc", { cache: "no-store" })).text();
        const div = document.createElement("div"); div.id = "verifica-abc"; div.style.background = "#fff"; document.body.append(div);
        const [vis] = ABCJS.renderAbc(div, testo, { staffwidth: 980, add_classes: true });
        const righe = vis.lines.filter((l) => l.staff).map((l) => l.staff.map((s) => s.voices.map((v) => v.filter((e) => e.el_type === "bar").length).join("+")).join(" | "));
        const nv = vis.lines.find((l) => l.staff).staff.flatMap((s) => s.voices).length;
        // Durata di ogni battuta per voce (le terzine contano per il loro valore reale).
        // Errore sicuro: nella stessa battuta le voci hanno durate diverse tra loro.
        // Se tutte concordano ma non tornano col tempo in chiave lo si segnala solo quando nel
        // file non ci sono cambi di tempo [M:...] (abcjs non li registra tra gli elementi).
        const metro0 = vis.getMeterFraction();
        const attesoBattuta = metro0.num / metro0.den;
        const cambiTempo = /\[M:/.test(testo);
        const perVoce = [];
        for (const l of vis.lines.filter((l) => l.staff)) {
          let k = 0;
          for (const st of l.staff) for (const v of st.voices) {
            const pv = (perVoce[k++] ??= { battute: [], corrente: 0, molt: 1 });
            for (const e of v) {
              if (e.el_type === "note") {
                if (e.startTriplet) pv.molt = e.tripletMultiplier || 1;
                pv.corrente += (e.duration || 0) * pv.molt;
                if (e.endTriplet) pv.molt = 1;
              }
              if (e.el_type === "bar") { if (pv.corrente > 1e-6) pv.battute.push(pv.corrente); pv.corrente = 0; }
            }
          }
        }
        perVoce.forEach((pv) => { if (pv.corrente > 1e-6) pv.battute.push(pv.corrente); });
        const nomiV = /^% voci: (.+)$/m.exec(testo)?.[1].split("|").map((v) => v.trim()) || [];
        const nome = (k) => nomiV[k] || "voce " + k;
        const quarti = (x) => +(x * 4).toFixed(3);
        const battute = [];
        const conteggi = perVoce.map((pv) => pv.battute.length);
        if (new Set(conteggi).size > 1) battute.push("numero di battute diverso tra le voci: " + perVoce.map((pv, k) => `${nome(k)} ${pv.battute.length}`).join(", "));
        const nb = Math.min(...conteggi);
        for (let n = 0; n < nb; n++) {
          const durate = perVoce.map((pv) => pv.battute[n]);
          const diverse = durate.some((d) => Math.abs(d - durate[0]) > 1e-6);
          if (diverse) battute.push(`battuta ${n + 1}: le voci non tornano (` + durate.map((d, k) => `${nome(k)} ${quarti(d)}`).join(", ") + " quarti)");
          else if (!cambiTempo && n > 0 && n < nb - 1 && Math.abs(durate[0] - attesoBattuta) > 1e-6) battute.push(`battuta ${n + 1}: dura ${quarti(durate[0])} quarti invece di ${quarti(attesoBattuta)}`);
        }
        const dichiarate = /^% voci: (.+)$/m.exec(testo)?.[1].split("|").map((v) => v.trim()) || [];
        const battito = Number(/^% velocita: (\d+)/m.exec(testo)?.[1]) || 0;
        const audio = [];
        for (let v = -1; v < nv; v++) {
          const spenti = v < 0 ? [] : [...Array(nv).keys()].filter((i) => i !== v);
          const s = new ABCJS.synth.CreateSynth(); const t0 = performance.now();
          try {
            await s.init({ visualObj: vis, millisecondsPerMeasure: vis.getBeatsPerMeasure() * 60000 / ((battito || 80) * 0.8), options: { program: 52, voicesOff: spenti, chordsOff: true, soundFontVolumeMultiplier: spenti.length ? 3 : 1.8 } });
            const pr = await s.prime();
            const c = s.audioBuffers[0].getChannelData(0); let pk = 0;
            for (let i = 0; i < c.length; i += 7) pk = Math.max(pk, Math.abs(c[i]));
            audio.push({ voce: v < 0 ? "Tutto il coro" : (dichiarate[v] || "voce " + v), picco: +pk.toFixed(3), secondi: +pr.duration.toFixed(1), ms: Math.round(performance.now() - t0) });
          } catch (e) { audio.push({ voce: v < 0 ? "Tutto il coro" : (dichiarate[v] || "voce " + v), errore: String(e?.message || e) }); }
        }
        if (document.querySelector("#spartito")) div.remove();
        const tasti = [...document.querySelectorAll("#spartito .filtri-voce button")].map((x) => x.textContent.trim());
        return { battute, avvisi: (vis.warnings || []).map((w) => w.replace(/<[^>]+>/g, "")), righe, nv, dichiarate, battito, tasti, audio };
      }, id);
      const segnala = (cond, testo) => { console.log((cond ? "  ok   " : "  !!   ") + testo); if (!cond) problemi++; };
      segnala(!info.avvisi.length, "avvisi ABC: " + (info.avvisi.length ? "\n         " + info.avvisi.join("\n         ") : "nessuno"));
      segnala(!info.battute.length, "durata delle battute: " + (info.battute.length ? "\n         " + info.battute.slice(0, 30).join("\n         ") + (info.battute.length > 30 ? `\n         … altre ${info.battute.length - 30}` : "") : "tutte giuste"));
      segnala(info.dichiarate.length === info.nv, `% voci: ${info.dichiarate.length} nomi per ${info.nv} voci nel file`);
      segnala(info.battito > 0, "% velocita: " + (info.battito || "mancante (il lettore userà 80)"));
      console.log("  battute per riga (righi separati da |, voci dello stesso rigo con +):");
      info.righe.forEach((r, i) => console.log(`         riga ${i + 1}: ${r}`));
      if (voce) console.log("  tasti voce: " + info.tasti.join(" · "));
      for (const a of info.audio) {
        if (a.errore) segnala(false, `audio ${a.voce}: ERRORE ${a.errore}`);
        else segnala(a.picco > 0.02 && a.picco < 1, `audio ${a.voce}: picco ${a.picco}, ${a.secondi} s, pronto in ${a.ms} ms` + (a.picco >= 1 ? " (satura: gracchia)" : a.picco <= 0.02 ? " (MUTA)" : ""));
      }
      segnala(!err.length, "errori pagina: " + (err.length ? err.slice(0, 8).join(" ; ") : "nessuno"));
      const testoAbc = fs.readFileSync(path.join(repo, "spartiti", id + ".abc"), "utf8");
      const dati = await p.evaluate(estrai, testoAbc);
      const musicali = controlli(dati);
      // Coro maschile: una voce in chiave di violino senza 8 e senza trasposizione suona un'ottava sopra.
      for (const riga of testoAbc.split("\n").filter((r) => /^V:/.test(r) && /clef=treble(?!-8)(\s|$)/.test(r) && !/transpose=-12/.test(r))) {
        musicali.unshift(`"${riga.trim()}": chiave di violino senza 8 → il lettore suona questa voce un'ottava sopra; per voci maschili aggiungi transpose=-12 (la stampa non cambia)`);
      }
      console.log("  " + (musicali.length ? "??   controlli musicali, da guardare sulla scansione:\n         " + musicali.join("\n         ") : "ok   controlli musicali: niente da segnalare"));
      if (elencoNote) {
        console.log("  note per battuta (scritte | reali):");
        const nb = Math.max(...dati.voci.map((v) => v.battute.length));
        for (let n = 0; n < nb; n++) {
          console.log(`   battuta ${n + 1}`);
          for (const v of dati.voci) {
            const b = v.battute[n] || [];
            console.log(`     ${v.nome.padEnd(16)} ${b.map((x) => x.scritte).join(" ")}  |  ${b.map((x) => x.nomi + (x.dur !== 0.25 ? "(" + +(x.dur * 4).toFixed(3) + ")" : "")).join(" ")}`);
          }
        }
      }
      const file = path.join(foto, id + ".png");
      await p.locator(voce ? "#spartito" : "#verifica-abc").screenshot({ path: file });
      console.log("  foto: " + file);
      await p.close();
    }
  } finally {
    await b.close();
    server.kill();
  }
  console.log(problemi ? `\n${problemi} problemi da sistemare` : "\nTutto a posto");
  process.exit(problemi ? 1 : 0);
})();
