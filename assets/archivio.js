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
// Ordine dei titoli nell'elenco: alfabetico, senza badare ad accenti, maiuscole e apostrofi.
const ordineTitoli = new Intl.Collator("it", { sensitivity: "base", numeric: true, ignorePunctuation: true });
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
let ultimaVista = null;   // "id" oppure "id/parte/voce": la vista del brano mostrata ora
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

// "Tenori secondi" -> "tenori-secondi": nome della voce negli indirizzi delle parti singole.
function slugVoce(nome) {
  return normalizza(nome).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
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
  if (brano.spartito) materiali.append(indicatore("nota", "Spartito"));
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
  fermaSpartito();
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
  const spartito = schedaSpartito(brano);
  const naviga = nodo("nav", "naviga-brano");
  naviga.setAttribute("aria-label", "Sezioni del brano");
  const destinazioni = [[testo, "Testo"], [spartito, "Spartito"], [tracce, "Tracce audio"], [note, "Indicazioni"]];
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
  if (spartito) vista.append(spartito);
  sincronizzaTracce();
}

// Pagina di una voce sola: solo il suo rigo, con il suo testo, che va a capo secondo la larghezza
// dello schermo (si legge anche col telefono in verticale) e si ascolta da sola.
function mostraParte(id, slug) {
  fermaSpartito();
  const brano = brani.find((element) => element.id === id);
  const indietro = nodo("a", "indietro");
  indietro.href = brano ? "#brano/" + id : "#repertorio";
  indietro.append(icona("indietro"), document.createTextNode(brano ? "Tutto il brano" : "Tutti i brani"));
  vista.replaceChildren(indietro);
  const testata = nodo("div", "testata-brano");
  const titolo = nodo("h1", "", brano?.titolo || "Brano non trovato");
  titolo.id = "titolo-brano";
  titolo.tabIndex = -1;
  testata.append(titolo);
  vista.append(testata);
  document.title = (brano?.titolo || "Brano non trovato") + " · Coro Mannu";
  if (!brano) return;
  const spartito = schedaSpartito(brano, slug);
  if (!spartito) {
    testata.append(nodo("p", "", "Questo brano non ha ancora lo spartito digitale."));
    return;
  }
  const traccia = tracceBrano(brano).find((t) => t.voce === slug);
  if (traccia) {
    const tasto = nodo("button", "traccia traccia-parte");
    tasto.type = "button";
    tasto.dataset.traccia = idTraccia(brano, traccia);
    tasto.append(icona("riproduci"), nodo("span", "", "Registrazione dei " + voci.get(slug).toLocaleLowerCase("it")));
    tasto.addEventListener("click", () => riproduci(brano, traccia));
    testata.append(tasto);
  }
  vista.append(spartito);
  sincronizzaTracce();
}

// Spartito digitale: notazione ABC disegnata e suonata nel browser con abcjs.
const vociSpartito = ["tenori-primi", "tenori-secondi", "baritoni", "bassi"];
const suoniCoro = new URL("assets/suoni/", location.href).href;
let caricaAbcjs = null;
let esecuzione = null;

function librerieSpartito() {
  if (window.ABCJS) return Promise.resolve(window.ABCJS);
  caricaAbcjs ??= new Promise((risolvi, rifiuta) => {
    const script = document.createElement("script");
    script.src = "assets/abcjs-basic-min.js";
    script.onload = () => risolvi(window.ABCJS);
    script.onerror = () => { caricaAbcjs = null; rifiuta(new Error("abcjs")); };
    document.head.append(script);
  });
  return caricaAbcjs;
}

// Su iPhone e iPad l'audio va acceso dentro il tocco dell'utente: altrimenti le note
// scorrono ma non si sente nulla (contesto sospeso o interrotto, interruttore silenzioso).
const silenzioIos = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==";
function sbloccaAudio() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
    else if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
      new Audio(silenzioIos).play().catch(() => {});
    }
  } catch {}
  const Contesto = window.AudioContext || window.webkitAudioContext;
  if (!Contesto) return null;
  let contesto = window.abcjsAudioContext;
  // Su iPhone, durante una pausa il sistema può "interrompere" o sospendere l'audio della pagina e poi
  // non lasciarlo più ripartire: in quel caso si butta via e se ne crea uno nuovo dentro questo tocco.
  // I suoni già preparati restano validi (si riascoltano sul nuovo audio).
  const bloccato = contesto && (contesto.state === "closed" || contesto.state === "interrupted"
    || (contesto.state === "suspended" && contesto.giaPartito) || contesto.daRinnovare);
  if (!contesto || bloccato) {
    try { if (contesto && contesto.state !== "closed") contesto.close(); } catch {}
    contesto = window.abcjsAudioContext = new Contesto();
  }
  if (contesto.state !== "running") contesto.resume().catch(() => {});
  try {
    const fonte = contesto.createBufferSource();
    fonte.buffer = contesto.createBuffer(1, 1, 22050);
    fonte.connect(contesto.destination);
    fonte.start(0);
  } catch {}
  return contesto;
}

async function audioAcceso(contesto) {
  if (!contesto || contesto.state === "running") return true;
  await Promise.race([contesto.resume().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  return contesto.state === "running";
}

// Tornando sulla pagina, se il sistema ha sospeso l'audio lo spartito va in pausa (si riprende da lì).
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && esecuzione && window.abcjsAudioContext?.state !== "running") esecuzione.pausa();
});

function fermaSpartito() {
  esecuzione?.ferma();
}

function minutiSecondi(secondi) {
  const s = Math.max(0, Math.floor(secondi));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

function schedaSpartito(brano, parte) {
  const file = brano.spartito;
  if (typeof file !== "string" || !/^spartiti\/[a-z0-9-]+\.abc$/.test(file)) return null;
  const element = scheda("spartito", "Spartito");
  element.classList.add("scheda-spartito");
  if (parte) element.classList.add("parte-singola");
  // Collegamenti alle parti singole: si riempiono quando si conoscono le voci del file.
  const parti = nodo("div", "parti-spartito");
  parti.setAttribute("role", "navigation");
  parti.setAttribute("aria-label", "Parti singole");
  parti.hidden = true;
  // In cima alla scheda, sempre: la scelta tra spartito completo (prima) e parti separate per voce.
  parti.setAttribute("aria-label", "Scegli lo spartito");
  element.append(parti);
  const comandi = nodo("div", "comandi-spartito");
  const scelta = nodo("div", "filtri-voce");
  scelta.setAttribute("role", "group");
  scelta.setAttribute("aria-label", "Voci da ascoltare: se ne possono scegliere più di una");
  // Le voci del brano sono dichiarate nel file: "% voci: Tenori primi | Tenori secondi | ...".
  // Si possono accendere più voci insieme; nessuna voce scelta = tutto il coro.
  const attive = new Set();
  let numeroVoci = 0;
  function aggiornaScelte() {
    scelta.querySelectorAll("button").forEach((b) => {
      const i = Number(b.dataset.voce);
      b.setAttribute("aria-pressed", String(i < 0 ? attive.size === 0 : attive.has(i)));
    });
  }
  function creaScelte(etichette) {
    numeroVoci = etichette.length;
    attive.clear();
    const preferita = etichette.indexOf(voci.get(voceSelezionata));
    if (preferita >= 0) attive.add(preferita);
    scelta.replaceChildren();
    for (const [indice, nome] of [[-1, "Tutto il coro"], ...etichette.map((e, i) => [i, e])]) {
      const tasto = nodo("button", "filtro", nome);
      tasto.type = "button";
      tasto.dataset.voce = String(indice);
      tasto.addEventListener("click", () => {
        if (indice < 0) attive.clear();
        else if (attive.has(indice)) attive.delete(indice);
        else attive.add(indice);
        if (attive.size === numeroVoci) attive.clear();
        aggiornaScelte();
        cambiaImpostazioni();
      });
      scelta.append(tasto);
    }
    aggiornaScelte();
  }
  const velocita = nodo("label", "velocita-spartito");
  const selettore = nodo("select");
  for (const [valore, nome] of [["0.6", "Lenta"], ["0.8", "Media"], ["1", "Normale"]]) selettore.append(new Option(nome, valore));
  selettore.value = "0.8";
  let fattore = Number(selettore.value);
  selettore.addEventListener("change", cambiaImpostazioni);
  velocita.append(document.createTextNode("Velocità "), selettore);

  function tasto(classe, testo, etichetta) {
    const b = nodo("button", classe, testo);
    b.type = "button";
    if (etichetta) { b.setAttribute("aria-label", etichetta); b.title = etichetta; }
    b.disabled = true;
    return b;
  }
  const trasporto = nodo("div", "trasporto-spartito");
  trasporto.setAttribute("role", "group");
  trasporto.setAttribute("aria-label", "Comandi di ascolto");
  const indietro = tasto("tasto-trasporto", "↺ 5 s", "Indietro di 5 secondi");
  const ascolta = tasto("pulsante pulsante-spartito", "▶ Ascolta");
  const stop = tasto("tasto-trasporto", "■ Stop", "Ferma e torna all’inizio");
  const avanti = tasto("tasto-trasporto", "5 s ↻", "Avanti di 5 secondi");
  const barra = nodo("input", "barra-spartito");
  Object.assign(barra, { type: "range", min: "0", max: "1000", step: "1", value: "0", disabled: true });
  barra.setAttribute("aria-label", "Posizione nel brano");
  const orologio = nodo("span", "tempo-spartito", "0:00 / 0:00");
  const posizioneBarra = nodo("div", "posizione-spartito");
  posizioneBarra.append(barra, orologio);
  trasporto.append(indietro, ascolta, stop, avanti, velocita);
  const titoloAscolto = nodo("p", "etichetta-ascolto", "Voci da ascoltare:");
  comandi.append(titoloAscolto, scelta, trasporto, posizioneBarra);
  const stato = nodo("p", "stato-spartito", "Caricamento dello spartito…");
  stato.setAttribute("role", "status");
  const pentagramma = nodo("div", "pentagramma");
  const tela = nodo("div", "tela-spartito");
  pentagramma.append(tela);
  const nota = nodo("p", "nota-spartito", parte
    ? "Tocca una nota per partire da lì. Trascrizione digitale: se trovi una nota diversa dalla copia cartacea, segnalala al maestro."
    : "Scegli una o più voci da ascoltare insieme; tocca una nota dello spartito per partire da lì. Trascrizione digitale: se trovi una nota diversa dalla copia cartacea, segnalala al maestro.");
  element.append(comandi, stato, pentagramma, nota);

  let disegno = null;
  let battito = 80;
  let lettore = null;      // suoni preparati per le voci e la velocità scelte
  let fase = "fermo";      // fermo | preparazione | suona | pausa
  let posizione = 0;       // secondi dall'inizio, alla velocità scelta
  let durata = 0;
  let orologioTimer = null;
  let trascina = false;

  const qpm = () => battito * fattore;
  const chiave = () => [...attive].sort().join(",") + "|" + fattore;
  function calcolaDurata() {
    durata = new window.ABCJS.TimingCallbacks(disegno, { qpm: qpm() }).lastMoment / 1000 || 0;
  }
  function mostraTempo() {
    if (!trascina) barra.value = String(durata ? Math.round(posizione / durata * 1000) : 0);
    orologio.textContent = minutiSecondi(posizione) + " / " + minutiSecondi(durata);
  }
  function aggiornaTasti() {
    const pronto = !!disegno && fase !== "preparazione";
    ascolta.textContent = fase === "suona" ? "❚❚ Pausa" : fase === "preparazione" ? "… Preparazione" : fase === "pausa" || posizione > 0 ? "▶ Riprendi" : "▶ Ascolta";
    ascolta.setAttribute("aria-pressed", String(fase === "suona"));
    ascolta.disabled = !disegno;
    indietro.disabled = !pronto || (posizione <= 0 && fase !== "suona");
    avanti.disabled = !pronto || posizione >= durata;
    stop.disabled = !disegno || (fase === "fermo" && posizione <= 0);
    barra.disabled = !pronto;
  }
  function leggiPosizione() {
    if (fase === "suona" && lettore?.tempi) posizione = Math.min(durata, lettore.tempi.currentMillisecond() / 1000);
  }
  function spegniNote() {
    pentagramma.querySelectorAll(".nota-attiva").forEach((n) => n.classList.remove("nota-attiva"));
  }
  function fermaOrologio() {
    clearInterval(orologioTimer);
    orologioTimer = null;
  }
  function chiudiLettore() {
    if (!lettore) return;
    try { lettore.synth.stop(); } catch {}
    lettore.tempi?.stop();
    lettore = null;
  }
  function liberaEsecuzione() {
    if (esecuzione?.brano === brano.id) esecuzione = null;
  }

  function pausa() {
    if (fase === "preparazione") { chiudiLettore(); fase = posizione > 0 ? "pausa" : "fermo"; stato.hidden = true; }
    if (fase !== "suona") { aggiornaTasti(); return; }
    leggiPosizione();
    try { lettore.synth.stop(); } catch {}
    lettore.tempi.pause();
    fermaOrologio();
    fase = "pausa";
    mostraTempo();
    aggiornaTasti();
  }
  function ferma() {
    if (fase === "preparazione") chiudiLettore();
    if (lettore) { try { lettore.synth.stop(); } catch {} lettore.tempi?.stop(); }
    fermaOrologio();
    spegniNote();
    fase = "fermo";
    posizione = 0;
    mostraTempo();
    aggiornaTasti();
    liberaEsecuzione();
  }
  function vaiA(secondi) {
    posizione = Math.min(Math.max(0, secondi), durata);
    if (fase === "suona") {
      try { lettore.synth.stop(); } catch {}
      lettore.synth.seek(posizione, "seconds");
      lettore.synth.start();
      lettore.tempi.setProgress(posizione, "seconds");
    }
    mostraTempo();
    aggiornaTasti();
  }
  // Voci o velocità cambiate: se sta suonando riparte dallo stesso punto con le nuove impostazioni.
  function cambiaImpostazioni() {
    const nuovo = Number(selettore.value);
    const suonava = fase === "suona" || fase === "preparazione";
    leggiPosizione();
    if (fase === "suona") { try { lettore.synth.stop(); } catch {} lettore.tempi.stop(); fermaOrologio(); }
    if (lettore && lettore.chiave !== chiave()) chiudiLettore();
    if (nuovo !== fattore) {
      posizione = posizione * fattore / nuovo;
      fattore = nuovo;
      if (disegno) calcolaDurata();
    }
    if (fase !== "fermo") fase = "pausa";
    mostraTempo();
    aggiornaTasti();
    if (suonava) suona();
    else preparaInSilenzio();
  }

  // Prepara i suoni per le voci e la velocità scelte. Parte già quando lo spartito è pronto,
  // così al tocco su ▶ Ascolta si sente subito; se le impostazioni cambiano si riprepara.
  function prepara() {
    if (lettore && lettore.chiave === chiave() && !lettore.fallito) return lettore;
    chiudiLettore();
    const ABCJS = window.ABCJS;
    const Contesto = window.AudioContext || window.webkitAudioContext;
    if (!window.abcjsAudioContext && Contesto) window.abcjsAudioContext = new Contesto();
    const tutte = disegno.lines.find((l) => l.staff)?.staff.flatMap((s) => s.voices).map((_, i) => i) ?? [];
    const spenti = attive.size ? tutte.filter((i) => !attive.has(i)) : [];
    const accese = tutte.length - spenti.length;
    const synth = new ABCJS.synth.CreateSynth();
    const mio = { synth, chiave: chiave(), tempi: null, fallito: false };
    lettore = mio;
    mio.pronto = (async () => {
      await synth.init({
        visualObj: disegno,
        millisecondsPerMeasure: disegno.getBeatsPerMeasure() * 60000 / qpm(),
        // Più voci insieme = volume più basso, altrimenti superano il massimo e gracchiano.
        // I suoni del coro (choir_aahs, FluidR3) stanno sul sito: prima si scaricavano nota per nota da un
        // server esterno e, con la rete lenta, a volte l'ascolto non partiva.
        options: { program: 52, voicesOff: spenti, chordsOff: true, soundFontUrl: suoniCoro, soundFontVolumeMultiplier: accese <= 1 ? 3 : accese === 2 ? 2.4 : 1.8 },
      });
      await Promise.race([synth.prime(), new Promise((_, no) => setTimeout(() => no(new Error("tempo")), 40000))]);
      mio.tempi = new ABCJS.TimingCallbacks(disegno, {
        qpm: qpm(),
        eventCallback(evento) {
          if (lettore !== mio) return;
          spegniNote();
          if (!evento) { ferma(); return; }
          for (const gruppo of evento.elements || []) for (const n of gruppo) n.classList.add("nota-attiva");
        },
      });
      return true;
    })().catch(() => { mio.fallito = true; return false; });
    return mio;
  }
  function preparaInSilenzio() {
    if (!disegno || !window.ABCJS.synth.supportsAudio() || fase !== "fermo" && fase !== "pausa") return;
    try { prepara(); } catch {}
  }

  async function suona() {
    if (!disegno) return;
    const ABCJS = window.ABCJS;
    if (!ABCJS.synth.supportsAudio()) { stato.textContent = "Questo browser non può riprodurre lo spartito."; stato.hidden = false; return; }
    audio.pause();
    const contesto = sbloccaAudio();
    if (esecuzione && esecuzione.brano !== brano.id) fermaSpartito();
    esecuzione = { brano: brano.id, ferma, pausa };
    let mio = prepara();
    fase = "preparazione";
    aggiornaTasti();
    if (!mio.tempi) {
      stato.textContent = "Preparazione dei suoni… (la prima volta può volerci qualche secondo)";
      stato.hidden = false;
    }
    let [pronto, acceso] = await Promise.all([mio.pronto, audioAcceso(contesto)]);
    if (lettore !== mio || fase !== "preparazione") return;
    if (!pronto) {
      // Un intoppo di rete o del browser: si riprova una volta da soli prima di chiedere un altro tocco.
      lettore = null;
      mio = prepara();
      pronto = await mio.pronto;
      if (lettore !== mio || fase !== "preparazione") return;
    }
    if (!pronto) {
      lettore = null;
      fase = posizione > 0 ? "pausa" : "fermo";
      aggiornaTasti();
      stato.textContent = "Impossibile preparare l’audio: tocca di nuovo ▶ Ascolta. Se non parte, controlla la connessione e ricarica la pagina.";
      stato.hidden = false;
      return;
    }
    if (!acceso && !(await audioAcceso(contesto))) {
      if (lettore !== mio) return;
      fase = posizione > 0 ? "pausa" : "fermo";
      aggiornaTasti();
      if (contesto) contesto.daRinnovare = true;  // al prossimo tocco si riparte con un audio nuovo
      stato.textContent = "Il browser ha bloccato l’audio: tocca di nuovo ▶ Ascolta. Su iPhone controlla anche il volume.";
      stato.hidden = false;
      return;
    }
    stato.hidden = true;
    if (posizione >= durata - 0.05) posizione = 0;
    fase = "suona";
    mio.synth.seek(posizione, "seconds");
    mio.synth.start();
    mio.tempi.start(posizione, "seconds");
    const audioOra = window.abcjsAudioContext;
    if (audioOra) {
      audioOra.giaPartito = true;
      // Controllo: se dopo un attimo l'audio è fermo (succede su iPhone dopo una pausa), si mette in pausa
      // e lo si dice, invece di far scorrere le note in silenzio; il tocco dopo riparte con un audio nuovo.
      const inizio = audioOra.currentTime;
      setTimeout(() => {
        if (lettore !== mio || fase !== "suona" || audioOra !== window.abcjsAudioContext) return;
        if (audioOra.state === "running" && audioOra.currentTime - inizio > 0.2) return;
        audioOra.daRinnovare = true;
        pausa();
        stato.textContent = "L’audio si è fermato: tocca ▶ Riprendi per ripartire da qui.";
        stato.hidden = false;
      }, 900);
    }
    fermaOrologio();
    orologioTimer = setInterval(() => { leggiPosizione(); mostraTempo(); aggiornaTasti(); }, 250);
    mostraTempo();
    aggiornaTasti();
  }

  ascolta.addEventListener("click", () => {
    if (fase === "preparazione") return;  // sta già preparando: un secondo tocco non deve annullare
    if (fase === "suona") pausa();
    else suona();
  });
  stop.addEventListener("click", ferma);
  indietro.addEventListener("click", () => { leggiPosizione(); vaiA(posizione - 5); });
  avanti.addEventListener("click", () => { leggiPosizione(); vaiA(posizione + 5); });
  barra.addEventListener("input", () => {
    trascina = true;
    orologio.textContent = minutiSecondi(Number(barra.value) / 1000 * durata) + " / " + minutiSecondi(durata);
  });
  barra.addEventListener("change", () => {
    trascina = false;
    vaiA(Number(barra.value) / 1000 * durata);
    if (fase === "fermo" && posizione > 0) { fase = "pausa"; aggiornaTasti(); }
  });
  // Toccando una nota si parte da lì (o ci si posiziona, se è fermo).
  function toccaNota(elementoAbc) {
    let intere = elementoAbc?.currentTrackWholeNotes;
    if (Array.isArray(intere)) intere = intere[0];
    if (typeof intere !== "number" || !disegno || fase === "preparazione") return;
    vaiA(intere * 4 * 60 / qpm());
    if (fase === "fermo" && posizione > 0) fase = "pausa";
    aggiornaTasti();
  }

  Promise.all([librerieSpartito(), fetch(new URL(file, baseMateriali), { cache: "no-cache" }).then((r) => {
    if (!r.ok) throw new Error("spartito");
    return r.text();
  })]).then(([ABCJS, testoAbc]) => {
    if (!pentagramma.isConnected) return;
    battito = Number(/^% velocita: (\d+)/m.exec(testoAbc)?.[1]) || 80;
    const dichiarate = /^% voci: (.+)$/m.exec(testoAbc)?.[1].split("|").map((v) => v.trim()).filter(Boolean);
    const etichette = dichiarate?.length ? dichiarate : vociSpartito.map((id) => voci.get(id));
    const indice = parte ? etichette.findIndex((e) => slugVoce(e) === parte) : -1;
    parti.append(nodo("p", "etichetta-parti", "Scegli lo spartito: completo, con tutte le voci, oppure solo la tua parte con il suo testo (comoda sul telefono in verticale)."));
    const elencoParti = nodo("div", "elenco-parti");
    const intero = nodo("a", "azione-link scelta-completo", "Completo · tutte le voci");
    intero.href = "#brano/" + brano.id + "/spartito";
    if (!parte) intero.setAttribute("aria-current", "page");
    elencoParti.append(intero);
    const separate = nodo("span", "etichetta-separate", "Parti separate:");
    elencoParti.append(separate);
    for (const [i, nome] of etichette.entries()) {
      const link = nodo("a", "azione-link", nome);
      link.href = "#brano/" + brano.id + "/parte/" + slugVoce(nome);
      if (i === indice) link.setAttribute("aria-current", "page");
      elencoParti.append(link);
    }
    parti.append(elencoParti);
    parti.hidden = false;
    if (parte) {
      const ricavata = indice >= 0 && typeof parteAbc === "function" ? parteAbc(testoAbc, indice, ABCJS) : null;
      if (!ricavata) throw new Error("parte");
      testoAbc = ricavata.abc.replace(/^(T:.*)$/m, "$1\nT:" + etichette[indice]);
      element.querySelector("h2").textContent = "Spartito · " + etichette[indice];
      document.title = brano.titolo + " · " + etichette[indice] + " · Coro Mannu";
      if (ricavata.ricavato) nota.textContent += " Il testo sotto le note è preso dalle altre voci, nota per nota: dove la tua voce tiene una nota lunga mentre le altre cambiano sillaba, qualche sillaba può mancare.";
      scelta.hidden = true;
      titoloAscolto.hidden = true;
      creaScelte([etichette[indice]]);
    } else {
      creaScelte(etichette);
    }
    disegna(ABCJS, testoAbc);
    stato.hidden = true;
    if (parte) {
      // Telefono girato o finestra ridimensionata: lo spartito va a capo di nuovo, alla nuova larghezza.
      let larghezza = tela.clientWidth;
      let attesa = null;
      new ResizeObserver(() => {
        clearTimeout(attesa);
        attesa = setTimeout(() => {
          if (!tela.isConnected || Math.abs(tela.clientWidth - larghezza) < 24) return;
          larghezza = tela.clientWidth;
          if (fase === "preparazione" || fase === "suona") pausa();
          chiudiLettore();
          spegniNote();
          disegna(ABCJS, testoAbc);
        }, 250);
      }).observe(pentagramma);
    }
  }).catch(() => {
    stato.textContent = parte
      ? "Impossibile mostrare questa parte. Torna a tutto il brano o ricarica la pagina."
      : "Impossibile caricare lo spartito. Ricarica la pagina per riprovare.";
  });

  function disegna(ABCJS, testoAbc) {
    const formato = { gchordfont: "DM Sans", vocalfont: "DM Sans 13", titlefont: "Instrument Serif 26", subtitlefont: "DM Sans 15", composerfont: "DM Sans 12", voicefont: "DM Sans 11" };
    const comuni = { add_classes: true, selectionColor: "#562432", clickListener: toccaNota, foregroundColor: "#29201f", format: formato };
    if (parte) {
      // Larghezza vera dello schermo e a capo automatico: 2 battute per riga col telefono in verticale, di più se c'è spazio.
      const spazio = Math.max(260, tela.clientWidth);
      [disegno] = ABCJS.renderAbc(tela, testoAbc, {
        ...comuni, paddingleft: 0, paddingright: 0, staffwidth: spazio - 6,
        wrap: { minSpacing: 1.3, maxSpacing: 2.6, preferredMeasuresPerLine: spazio < 520 ? 2 : spazio < 860 ? 3 : 4 },
      });
    } else {
      [disegno] = ABCJS.renderAbc(tela, testoAbc, { ...comuni, responsive: "resize", paddingleft: 0, paddingright: 8, staffwidth: 980 });
    }
    tela.querySelector("svg")?.setAttribute("aria-label", "Spartito di " + brano.titolo);
    calcolaDurata();
    try { disegno.setUpAudio({}); } catch {}  // calcola dove cade ogni nota, per il tocco sullo spartito
    mostraTempo();
    aggiornaTasti();
    preparaInSilenzio();
  }
  return element;
}

function mostraPercorso(cambio) {
  if (!pronti || erroreCatalogo) return;
  const percorso = location.hash.slice(1);
  const [tipo, id, idSezione] = percorso.split("/");
  if (tipo !== "brano" || !id) {
    fermaSpartito();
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
    ultimaVista = null;
    return;
  }

  $("vista-repertorio").hidden = true;
  vista.hidden = false;
  const parte = idSezione === "parte" ? percorso.split("/")[3] || "" : null;
  const chiave = parte === null ? id : id + "/parte/" + parte;
  if (chiave !== ultimaVista) {
    if (parte === null) mostraBrano(id);
    else mostraParte(id, parte);
  }
  ultimaVista = chiave;
  ultimoBrano = id;
  const sezione = ["testo", "spartito", "tracce", "indicazioni"].includes(idSezione) ? $(idSezione) : null;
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
  fermaSpartito();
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
    brani = [...catalogo.brani].sort((a, b) => ordineTitoli.compare(a.titolo || "", b.titolo || ""));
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
