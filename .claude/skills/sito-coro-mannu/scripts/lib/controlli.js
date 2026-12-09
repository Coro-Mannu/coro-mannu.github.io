// Controlli musicali su quanto restituito da estrai(): non dicono che una nota è sbagliata,
// indicano i punti da ricontrollare sulla scansione (dove gli errori di lettura sono frequenti).
const NOMI = ["Do", "Do#", "Re", "Mib", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "Sib", "Si"];
const it = (m) => NOMI[m % 12] + (Math.floor(m / 12) - 1);

// Estensioni (altezze reali, cioè come si cantano) larghe ma utili: una parte fuori estensione
// di un'ottava di solito è una chiave sbagliata (violino senza 8 per i tenori) o un rigo letto male.
const ESTENSIONI = [
  [/solist/i, 43, 74],          // Sol2 - Re5
  [/tenori? prim/i, 48, 72],    // Do3 - Do5
  [/tenori? second/i, 45, 69],  // La2 - La4
  [/tenor/i, 45, 72],
  [/bariton/i, 40, 67],         // Mi2 - Sol4
  [/bass/i, 33, 62],            // La1 - Re4
];

function estensione(voce) {
  const r = ESTENSIONI.find(([re]) => re.test(voce.nome));
  return r ? { min: r[1], max: r[2] } : null;
}

module.exports = function controlli(dati) {
  const avvisi = [];
  for (const v of dati.voci) {
    const est = estensione(v);
    const note = v.battute.flatMap((b, n) => b.map((x) => ({ ...x, battuta: n + 1 }))).filter((x) => x.midi.length);
    if (!note.length) continue;
    const alte = Math.max(...note.flatMap((x) => x.midi)), basse = Math.min(...note.flatMap((x) => x.midi));
    if (est) {
      const fuori = note.filter((x) => x.midi.some((m) => m < est.min || m > est.max));
      if (fuori.length) {
        const tutte = fuori.length / note.length > 0.5;
        avvisi.push(`${v.nome}: ${fuori.length} note fuori estensione (${it(basse)}-${it(alte)}, attesa ${it(est.min)}-${it(est.max)})` +
          (tutte ? " — quasi tutta la parte: probabile chiave/ottava sbagliata (tenori in chiave di violino senza 8? usa clef=treble-8 o transpose=-12)" :
            ": battute " + [...new Set(fuori.map((x) => x.battuta))].join(", ")));
      }
    }
    // salti oltre l'ottava tra note consecutive (pause escluse)
    for (let i = 1; i < note.length; i++) {
      const a = note[i - 1], b = note[i];
      const salto = Math.abs(b.midi.at(-1) - a.midi.at(-1));
      if (salto > 12) avvisi.push(`${v.nome}, battuta ${b.battuta}: salto di ${salto} semitoni (${a.nomi} → ${b.nomi})`);
    }
  }
  // incroci tra le due voci di uno stesso rigo: la voce sotto (gambi in giù) più acuta di quella sopra
  const perRigo = {};
  dati.voci.forEach((v) => { if (v.condiviso) (perRigo[v.rigo] ??= [])[v.posto] = v; });
  for (const [sopra, sotto] of Object.values(perRigo)) {
    if (!sopra || !sotto) continue;
    const eventi = (v) => v.battute.flatMap((b, n) => b.map((x) => ({ ...x, battuta: n + 1 }))).filter((x) => x.midi.length);
    const es = eventi(sopra), eg = eventi(sotto);
    const battute = new Set();
    for (const g of eg) {
      for (const s of es) {
        if (s.t < g.t + g.dur - 1e-9 && g.t < s.t + s.dur - 1e-9 && g.midi.at(-1) > s.midi[0]) battute.add(g.battuta);
      }
    }
    if (battute.size) avvisi.push(`${sotto.nome} più acuti di ${sopra.nome} (incrocio sullo stesso rigo): battute ${[...battute].join(", ")} — controlla di non aver scambiato le due voci`);
  }
  return avvisi;
};
module.exports.italiano = it;
