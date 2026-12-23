#!/usr/bin/env node
// Prova rapida di un brano dopo aver cambiato testo, tracce o catalogo: stampa l'elenco dei brani
// (deve essere in ordine alfabetico), le tracce della scheda e gli errori della pagina, e salva la foto
// della scheda in $L/scheda.png (o nella cartella corrente).
// uso (dalla radice del sito): node <skill>/scripts/prova_scheda.js <id>
const { chromium } = require('playwright');   // se non lo trova: NODE_PATH=.claude/skills/sito-coro-mannu/node_modules
const { spawn } = require('child_process');
const porta = 8950, id = process.argv[2];
const server = spawn('python3', ['-m', 'http.server', String(porta), '--bind', '127.0.0.1'], { stdio: 'ignore' });
const attesa = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${porta}/`); break; } catch { await attesa(200); } }
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 1400 } });
  const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(`http://127.0.0.1:${porta}/`); await p.waitForSelector('.brano-riga');
  console.log((await p.$$eval('.brano-riga h3', (h) => h.map((x) => x.textContent))).join(' | '));
  await p.goto(`http://127.0.0.1:${porta}/#brano/${id}`); await attesa(2000);
  console.log('tracce:', await p.$$eval('button.traccia', (t) => t.map((x) => x.textContent)));
  await p.screenshot({ path: `${process.env.L || '.'}/scheda.png` });
  console.log('errori:', err); await b.close(); server.kill(); process.exit(0);
})();
