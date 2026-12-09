// Funzione eseguita NEL BROWSER (con abcjs caricato): legge uno spartito ABC e restituisce,
// per ogni voce, le battute con le note (altezza reale MIDI, nome scritto, durata, istante).
// Usata da verifica_spartito.js e confronta_spartiti.js tramite page.evaluate(estrai, testo).
module.exports = function estrai(testo) {
  const NOMI = ["Do", "Do#", "Re", "Mib", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "Sib", "Si"];
  const italiano = (m) => NOMI[m % 12] + (Math.floor(m / 12) - 1);
  const div = document.createElement("div");
  div.style.position = "absolute"; div.style.left = "-99999px";
  document.body.append(div);
  const [vis] = ABCJS.renderAbc(div, testo, { staffwidth: 980 });
  vis.setUpAudio({});
  const nomiVoci = /^% voci: (.+)$/m.exec(testo)?.[1].split("|").map((v) => v.trim()) || [];
  const voci = [];           // [{nome, rigo, posto, battute: [[nota...]...]}]
  const linee = vis.lines.filter((l) => l.staff);
  for (const l of linee) {
    let k = 0;
    l.staff.forEach((st, r) => st.voices.forEach((v, posto) => {
      const voce = (voci[k] ??= { nome: nomiVoci[k] || "voce " + (k + 1), rigo: r, posto, condiviso: st.voices.length > 1, battute: [[]], t: 0, molt: 1 });
      k++;
      for (const e of v) {
        if (e.el_type === "note") {
          if (e.startTriplet) voce.molt = e.tripletMultiplier || 1;
          const dur = (e.duration || 0) * voce.molt;
          if (e.endTriplet) voce.molt = 1;
          if (dur > 0) {
            const midi = e.rest ? [] : (e.midiPitches || []).map((m) => m.pitch).sort((a, b) => a - b);
            const scritte = e.rest ? "z" : (e.pitches || []).map((p) => p.name).join("+");
            voce.battute.at(-1).push({ t: voce.t, dur, midi, scritte, nomi: midi.map(italiano).join("+") || "pausa", legata: !!(e.pitches || []).some((p) => p.endTie) });
            voce.t += dur;
          }
        }
        if (e.el_type === "bar" && voce.battute.at(-1).length) voce.battute.push([]);
      }
    }));
  }
  for (const v of voci) { if (!v.battute.at(-1).length) v.battute.pop(); delete v.molt; }
  div.remove();
  return { voci, metro: vis.getMeterFraction(), righe: linee.length };
};
