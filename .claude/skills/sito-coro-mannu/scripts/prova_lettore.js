#!/usr/bin/env node
// Prova i comandi di ascolto dello spartito (voci combinate, pausa, riprendi, indietro,
// cambio velocità, stop, barra, tocco su una nota). Da usare quando si modifica assets/archivio.js.
// uso (dalla radice del repository): node <skill>/scripts/prova_lettore.js <id-brano> [nome di una voce]
// Ogni riga mostra: voci accese, testo del tasto, tempo, tasti attivi (1) e disattivi (0)
// per [indietro, ascolta, stop, avanti], note evidenziate. Il tempo deve avanzare mentre suona,
// restare fermo in pausa, tornare a 0:00 con Stop.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const id = process.argv[2] || 'babbu-nostru';
const attesa = (ms) => new Promise(r => setTimeout(r, ms));
const porta = 8700 + Math.floor(Math.random() * 200);
const server = spawn('python3', ['-m', 'http.server', String(porta), '--bind', '127.0.0.1'], { cwd: process.cwd(), stdio: 'ignore' });
process.on('exit', () => server.kill());
(async () => {
  for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${porta}/`); break; } catch { await attesa(200); } }
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const err=[]; p.on('pageerror', e=>err.push(e.message)); p.on('console', m=>{ if(m.type()==='error') err.push(m.text()); });
  await p.goto(`http://127.0.0.1:${porta}/#brano/` + id + '/spartito');
  await p.waitForSelector('.pentagramma svg', {timeout: 20000});
  await p.evaluate(() => { window.__init = []; const C = ABCJS.synth.CreateSynth; ABCJS.synth.CreateSynth = function(){ const s = new C(); const i = s.init.bind(s); s.init = (o) => { window.__init.push(o.options.voicesOff.join(',') + ' vol=' + o.options.soundFontVolumeMultiplier); return i(o); }; return s; }; });
  const S = '#spartito';
  const st = async (t) => console.log(t.padEnd(26), JSON.stringify(await p.evaluate(() => ({
    voci: [...document.querySelectorAll('#spartito .filtri-voce button[aria-pressed=true]')].map(b=>b.textContent),
    play: document.querySelector('#spartito .pulsante-spartito').textContent,
    tempo: document.querySelector('#spartito .tempo-spartito').textContent,
    dis: [...document.querySelectorAll('#spartito .trasporto-spartito button')].map(b=>b.disabled?0:1).join(''),
    attive: document.querySelectorAll('#spartito .nota-attiva').length,
    stato: document.querySelector('#spartito .stato-spartito').hidden ? '' : document.querySelector('#spartito .stato-spartito').textContent,
  }))));
  const btn = (t) => p.locator(S + ' button', { hasText: t }).first().click();
  await st('iniziale');
  await btn('Tenori primi'); await btn('Baritoni'); await st('T1+Bar');
  await btn('▶ Ascolta'); await attesa(5000); await st('suona 5s');
  await btn('Pausa'); await attesa(1500); await st('pausa (1.5s dopo)');
  await btn('Riprendi'); await attesa(2000); await st('ripreso 2s');
  await p.locator(S + ' button[aria-label="Indietro di 5 secondi"]').click(); await attesa(300); await st('indietro 5s');
  await btn('Bassi'); await attesa(3000); await st('+Bassi mentre suona');
  await btn('Tenori primi'); await btn('Baritoni'); await btn('Bassi'); await attesa(2500); await st('nessuna = tutto coro');
  await p.selectOption(S + ' select', '0.6'); await attesa(2500); await st('velocità lenta');
  await btn('Stop'); await st('stop');
  // barra a metà, poi play
  await p.evaluate(() => { const r = document.querySelector('#spartito .barra-spartito'); r.value = '500'; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); });
  await st('barra 50%');
  await btn('Riprendi'); await attesa(2000); await st('suona da metà');
  // tocco su una nota nel terzo sistema
  const note = await p.locator(S + ' .abcjs-note').all();
  { const n = note[Math.floor(note.length*0.8)]; await n.scrollIntoViewIfNeeded(); const bb = await n.boundingBox(); await p.mouse.click(bb.x+bb.width/2, bb.y+bb.height/2); } await attesa(1500); await st('tocco nota 80%');
  await btn('Pausa'); await st('pausa');
  await btn(process.argv[3] || 'Solista'); await st('una voce in pausa');
  await btn('Riprendi'); await attesa(2000); await st('ripreso una voce');
  console.log('init:', await p.evaluate(() => window.__init));
  console.log('errori', err);
  await b.close();
  server.kill();
})();
