"use strict";
const voci = new Map([
  ["", "Tutte le voci"],
  ["tenori-primi", "Tenori primi"],
  ["tenori-secondi", "Tenori secondi"],
  ["baritoni", "Baritoni"],
  ["bassi", "Bassi"],
  ["insieme", "Coro insieme"],
]);
const $ = (id) => document.getElementById(id);
const vista = $("vista-brano");
const ricerca = $("cerca");
const elenco = $("elenco");
const audio = $("audio");
const filtroOccasione = $("occasione");
const locale = new Intl.Collator("it", { sensitivity: "base", numeric: true });
const anteprima = ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname)
  && new URLSearchParams(location.search).get("anteprima") === "1";
const catalogoURL = new URL(anteprima ? "../anteprima/catalogo.json" : "data/catalogo.json", location.href);
const baseMateriali = new URL(anteprima ? "../anteprima/" : "./", location.href);

let brani = [];
let pronti = false;
let erroreCatalogo = false;
let voceSelezionata = leggiPreferenza("voce");
let misuraTesto = Number(leggiPreferenza("testo")) || 0;
let tracciaAttiva = null;
let ultimoBrano = null;
if (!voci.has(voceSelezionata) || voceSelezionata === "insieme") voceSelezionata = "";
misuraTesto = Math.min(2, Math.max(-1, Math.trunc(misuraTesto)));

function leggiPreferenza(chiave) {
  try { return localStorage.getItem("coro-mannu-" + chiave); }
  catch { return null; }
}

function salvaPreferenza(chiave, valore) {
  try { localStorage.setItem("coro-mannu-" + chiave, valore); }
  catch { /* La pagina resta utilizzabile anche senza memoria locale. */ }
}

function nodo(tag, classe, testo) {
  const element = document.createElement(tag);
  if (classe) element.className = classe;
  if (testo) element.textContent = testo;
  return element;
}

function icona(nome) {
  const element = $("icone").content.querySelector("[data-icona=" + nome + "]").cloneNode(true);
  element.classList.add("icona", "icona-" + nome);
  element.setAttribute("aria-hidden", "true");
  return element;
}

function normalizza(testo) {
  return testo.normalize("NFD").replace(/\p{Mark}/gu, "").toLocaleLowerCase("it").replace(/[’‘]/g, "'");
}

function indirizzoFile(percorso) {
  if (typeof percorso !== "string") return null;
  try {
    const url = new URL(percorso, baseMateriali);
    if (percorso.startsWith("https://") && !url.username && !url.password) return url.href;
    const cartella = new URL("media/", baseMateriali);
    return percorso.startsWith("media/") && url.href.startsWith(cartella.href) ? url.href : null;
  } catch {
    return null;
  }
}

function tracceBrano(brano) {
  return (brano.tracce || []).filter((t) => voci.has(t.voce) && t.voce && indirizzoFile(t.file));
}

function rendiFiltri() {
  for (const [id, nome] of voci) {
    if (id === "insieme") continue;
    const tasto = nodo("button", "filtro", nome);
    tasto.type = "button";
    tasto.dataset.voce = id;
    tasto.setAttribute("aria-pressed", String(voceSelezionata === id));
    tasto.addEventListener("click", () => {
      voceSelezionata = id;
      salvaPreferenza("voce", id);
      $("filtri-voce").querySelectorAll("button").forEach((filtro) => {
        filtro.setAttribute("aria-pressed", String(filtro === tasto));
      });
      mostraElenco();
    });
    $("filtri-voce").append(tasto);
  }
}

function rendiOccasioni() {
  const occasioni = [...new Set(brani.flatMap((brano) => brano.occasioni || []))].sort(locale.compare);
  if (!occasioni.length) return;
  filtroOccasione.append(new Option("Tutti i programmi", ""));
  for (const occasione of occasioni) filtroOccasione.append(new Option(occasione, occasione));
  $("occasioni").hidden = false;
}

function indicatore(ico, testo) {
  const element = nodo("span", "materiale");
  element.append(icona(ico), document.createTextNode(testo));
  return element;
}

function rigaBrano(brano) {
  const riga = nodo("a", "brano-riga");
  riga.href = "#brano/" + brano.id;
  const emblema = nodo("span", "riquadro-icona");
  emblema.append(icona("nota"));
  const titolo = nodo("div");
  titolo.append(nodo("h3", "", brano.titolo));
  if (brano.sottotitolo) titolo.append(nodo("p", "", brano.sottotitolo));
  const materiali = nodo("span", "materiali");
  if (brano.testo) materiali.append(indicatore("testo", "Testo"));
  if (indirizzoFile(brano.pdf)) materiali.append(indicatore("testo", "PDF"));
  const numeroTracce = tracceBrano(brano).length;
  if (numeroTracce) materiali.append(indicatore("onda", numeroTracce === 1 ? "1 traccia" : numeroTracce + " tracce"));
  const avanti = icona("continua");
  avanti.classList.add("continua-riga");
  riga.append(emblema, titolo, materiali, avanti);
  return riga;
}

function mostraElenco() {
  if (!pronti || erroreCatalogo) return;
  const termini = normalizza(ricerca.value).trim().split(/\s+/).filter(Boolean);
  const programma = filtroOccasione.value;
  const visibili = brani.filter((brano) => {
    const indice = normalizza([brano.titolo, brano.sottotitolo, ...(brano.occasioni || [])].filter(Boolean).join(" "));
    return termini.every((termine) => indice.includes(termine))
      && (!programma || brano.occasioni?.includes(programma))
      && (!voceSelezionata || tracceBrano(brano).some((t) => t.voce === voceSelezionata));
  });

  const numero = visibili.length;
  $("conteggio").textContent = numero === 1 ? "1 brano" : numero + " brani";
  elenco.replaceChildren();
  if (!numero) {
    let messaggio = "Nessun brano con questi filtri.";
    if (!brani.length) messaggio = "Il repertorio è in preparazione. Qui compariranno i brani del coro.";
    else if (voceSelezionata && !brani.some((brano) => tracceBrano(brano).some((t) => t.voce === voceSelezionata))) {
      messaggio = "Le tracce per questa voce saranno aggiunte quando disponibili.";
    }
    elenco.append(nodo("p", "stato", messaggio));
    return;
  }
  elenco.append(...visibili.map(rigaBrano));
}

function collegamentoFile(testo, file) {
  const link = nodo("a", "azione-link");
  link.append(icona("testo"), document.createTextNode(testo));
  link.href = file;
  link.target = "_blank";
  link.rel = "noopener";
  link.setAttribute("aria-label", testo + " (si apre in una nuova scheda)");
  return link;
}

function scheda(id, titolo) {
  const element = nodo("section", "scheda");
  element.id = id;
  const intestazione = nodo("h2", "", titolo);
  intestazione.id = id + "-titolo";
  element.setAttribute("aria-labelledby", intestazione.id);
  element.append(intestazione);
  return element;
}

function schedaTesto(brano) {
  const element = scheda("testo", "Testo da cantare");
  const pdf = indirizzoFile(brano.pdf);
  if (brano.testo) {
    const intestazione = nodo("div", "testo-intestazione");
    const tasti = nodo("div", "tasti-testo");
    const contenuto = nodo("div", "testo-brano");
    contenuto.id = "testo-da-cantare";
    const misure = ["1.12rem", "1.32rem", "1.62rem", "1.98rem"];
    const diminuisci = nodo("button", "tasto-testo", "A−");
    const aumenta = nodo("button", "tasto-testo", "A+");
    function aggiornaMisura(delta) {
      misuraTesto += delta;
      contenuto.style.setProperty("--testo", misure[misuraTesto + 1]);
      diminuisci.disabled = misuraTesto === -1;
      aumenta.disabled = misuraTesto === 2;
      if (document.activeElement === document.body && delta) (delta > 0 ? diminuisci : aumenta).focus();
      if (delta) salvaPreferenza("testo", misuraTesto);
    }
    for (const [tasto, delta, etichetta] of [[diminuisci, -1, "Riduci il testo"], [aumenta, 1, "Ingrandisci il testo"]]) {
      tasto.type = "button";
      tasto.setAttribute("aria-label", etichetta);
      tasto.setAttribute("aria-controls", contenuto.id);
      tasto.addEventListener("click", () => aggiornaMisura(delta));
      tasti.append(tasto);
    }
    aggiornaMisura(0);
    contenuto.append(...brano.testo.trim().split(/\n\s*\n/).map((strofa) => nodo("p", "", strofa)));
    intestazione.append(element.firstElementChild, tasti);
    element.append(intestazione, contenuto);
  } else if (pdf) {
    element.append(nodo("p", "", "Il testo di questo brano è disponibile in PDF."));
  } else {
    element.append(nodo("p", "", "Il testo sarà aggiunto quando disponibile."));
  }
  if (pdf) {
    const link = collegamentoFile("Apri il PDF", pdf);
    if (!brano.testo) link.style.marginTop = ".8rem";
    element.append(link);
  }
  return element;
}

function idTraccia(brano, traccia) {
  return [brano.id, traccia.voce, traccia.file].join("|");
}

function sincronizzaTracce() {
  for (const tasto of vista.querySelectorAll("[data-traccia]")) {
    if (tasto.dataset.traccia === tracciaAttiva?.id) tasto.setAttribute("aria-current", "true");
    else tasto.removeAttribute("aria-current");
  }
}

function schedaTracce(brano) {
  const element = scheda("tracce", "Tracce per voce");
  const disponibili = tracceBrano(brano);
  if (!disponibili.length) {
    element.append(nodo("p", "", "Le tracce saranno aggiunte quando disponibili."));
    return element;
  }
  const tracce = nodo("div", "tracce");
  const ordine = [...voci.keys()].filter(Boolean);
  for (const voce of ordine) {
    for (const traccia of disponibili.filter((t) => t.voce === voce)) {
      const tasto = nodo("button", "traccia");
      tasto.type = "button";
      tasto.dataset.traccia = idTraccia(brano, traccia);
      tasto.append(icona("riproduci"), nodo("span", "", voci.get(voce)));
      if (traccia.titolo) tasto.append(nodo("small", "", traccia.titolo));
      tasto.addEventListener("click", () => riproduci(brano, traccia));
      tracce.append(tasto);
    }
  }
  element.append(tracce);
  return element;
}

function schedaNote(brano) {
  const note = brano.note || [];
  if (!note.length) return null;
  const element = scheda("indicazioni", "Indicazioni");
  const gruppi = [...new Set(note.map((nota) => nota.occasione || ""))];
  gruppi.sort((a, b) => Number(b === filtroOccasione.value) - Number(a === filtroOccasione.value));
  for (const nome of gruppi) {
    const gruppo = nodo("div", "gruppo-note");
    if (nome || gruppi.length > 1) gruppo.append(nodo("h3", "", nome || "Per tutte le esecuzioni"));
    const lista = nodo("ul", "note");
    for (const nota of note.filter((n) => (n.occasione || "") === nome)) {
      const riga = nodo("li");
      if (nota.titolo) riga.append(nodo("strong", "", nota.titolo));
      riga.append(nodo("p", "", nota.testo));
      lista.append(riga);
    }
    gruppo.append(lista);
    element.append(gruppo);
  }
  return element;
}

function mostraBrano(id) {
  const brano = brani.find((element) => element.id === id);
  const indietro = nodo("a", "indietro");
  indietro.href = "#repertorio";
  indietro.append(icona("indietro"), document.createTextNode("Tutti i brani"));
  vista.replaceChildren(indietro);
  const testata = nodo("div", "testata-brano");
  const titolo = nodo("h1", "", brano?.titolo || "Brano non trovato");
  titolo.id = "titolo-brano";
  titolo.tabIndex = -1;
  testata.append(titolo);
  vista.append(testata);
  document.title = (brano?.titolo || "Brano non trovato") + " · Coro Mannu";
  if (!brano) return;

  if (brano.sottotitolo) testata.append(nodo("p", "", brano.sottotitolo));
  const testo = schedaTesto(brano);
  const tracce = schedaTracce(brano);
  const note = schedaNote(brano);
  const naviga = nodo("nav", "naviga-brano");
  naviga.setAttribute("aria-label", "Sezioni del brano");
  const destinazioni = [[testo, "Testo"], [tracce, "Tracce audio"], [note, "Indicazioni"]];
  for (const [sezione, etichetta] of destinazioni) {
    if (!sezione) continue;
    const link = nodo("a", "azione-link", etichetta);
    link.href = "#brano/" + brano.id + "/" + sezione.id;
    naviga.append(link);
  }
  if (brano.radici) {
    const link = nodo("a", "azione-link", "Storia del brano");
    link.href = "radici.html#" + encodeURIComponent(brano.radici);
    naviga.append(link);
  }
  testata.append(naviga);
  const griglia = nodo("div", "griglia-brano");
  const secondari = nodo("div", "secondari-brano");
  secondari.append(tracce);
  if (note) secondari.append(note);
  griglia.append(testo, secondari);
  vista.append(griglia);
  sincronizzaTracce();
}

function mostraPercorso(cambio) {
  if (!pronti || erroreCatalogo) return;
  const percorso = location.hash.slice(1);
  const [tipo, id, idSezione] = percorso.split("/");
  if (tipo !== "brano" || !id) {
    $("vista-repertorio").hidden = false;
    vista.hidden = true;
    document.title = "Coro Mannu · Repertorio";
    const destinazione = ["repertorio", "voci"].includes(tipo) ? $(tipo) : null;
    if (destinazione) destinazione.scrollIntoView();
    const riga = ultimoBrano && [...elenco.querySelectorAll("a")].find((link) => link.hash === "#brano/" + ultimoBrano);
    if (cambio && riga && tipo === "repertorio") {
      riga.focus();
    } else if (cambio && destinazione) {
      destinazione.focus({ preventScroll: true });
    }
    ultimoBrano = null;
    return;
  }

  $("vista-repertorio").hidden = true;
  vista.hidden = false;
  if (id !== ultimoBrano) mostraBrano(id);
  ultimoBrano = id;
  const sezione = ["testo", "tracce", "indicazioni"].includes(idSezione) ? $(idSezione) : null;
  if (sezione) {
    sezione.tabIndex = -1;
    sezione.focus({ preventScroll: true });
    sezione.scrollIntoView();
  } else {
    $("titolo-brano").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function riproduci(brano, traccia) {
  if (idTraccia(brano, traccia) !== tracciaAttiva?.id) {
    tracciaAttiva = { id: idTraccia(brano, traccia) };
    audio.src = indirizzoFile(traccia.file);
    $("audio-diretto").href = audio.src;
    $("audio-voce").textContent = voci.get(traccia.voce);
    $("audio-brano").textContent = [brano.titolo, traccia.titolo].filter(Boolean).join(" · ");
    audio.setAttribute("aria-label", brano.titolo + " — " + voci.get(traccia.voce));
  }
  $("audio-stato").hidden = true;
  $("lettore").hidden = false;
  document.body.classList.add("lettore-aperto");
  sincronizzaTracce();
  const id = tracciaAttiva.id;
  audio.play().catch((errore) => {
    if (tracciaAttiva?.id === id && errore.name !== "AbortError") $("audio-stato").hidden = false;
  });
}

audio.addEventListener("error", () => {
  if (tracciaAttiva && audio.error) $("audio-stato").hidden = false;
});
$("audio-indietro").addEventListener("click", () => {
  if (audio.readyState) audio.currentTime = Math.max(0, audio.currentTime - 10);
});
$("audio-chiudi").addEventListener("click", () => {
  const tasto = [...vista.querySelectorAll("[data-traccia]")].find((t) => t.dataset.traccia === tracciaAttiva?.id);
  tracciaAttiva = null;
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  $("lettore").hidden = true;
  document.body.classList.remove("lettore-aperto");
  sincronizzaTracce();
  if (tasto && !vista.hidden) tasto.focus();
  else ricerca.focus();
});

ricerca.addEventListener("input", mostraElenco);
filtroOccasione.addEventListener("change", mostraElenco);
window.addEventListener("hashchange", () => mostraPercorso(true));
if (anteprima) {
  $("etichetta-demo").hidden = false;
  document.querySelector(".marchio").href = "./?anteprima=1";
}
rendiFiltri();

fetch(catalogoURL, { cache: "no-cache" })
  .then((risposta) => {
    if (!risposta.ok) throw new Error("Catalogo indisponibile");
    return risposta.json();
  })
  .then((catalogo) => {
    if (!Array.isArray(catalogo.brani)) throw new Error("Catalogo non valido");
    brani = catalogo.brani;
    rendiOccasioni();
    pronti = true;
    mostraElenco();
    mostraPercorso(false);
  })
  .catch(() => {
    erroreCatalogo = true;
    elenco.replaceChildren(nodo("p", "stato", "Impossibile caricare il repertorio. Ricarica la pagina per riprovare."));
  })
  .finally(() => { elenco.setAttribute("aria-busy", "false"); });
