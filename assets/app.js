// Navigazione a blocchi:  #/  →  #/sezione  →  #/sezione/sottosezione
const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
const NOTIZIE_VISIBILI = 8;

let fonti = null;
let aggiornamenti = null;
let filtroNovita = "tutte";
let mostraTutte = false;
let testoRicerca = "";

// ---------- Icone (tratto semplice, ereditano il colore) ----------
const ICONE = {
  "codice-penale": '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0L5 7zM19 7l-3 7a3 3 0 0 0 6 0l-3-7z"/>',
  "codice-procedura-penale": '<path d="m14 13-7.5 7.5a2.1 2.1 0 0 1-3-3L11 10M16 16l6-6M8 8l6-6M9 7l8 8M21 11l-8-8"/>',
  "disposizioni-attuazione": '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  "legislazione-complementare": '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/><path d="M6.5 22H20v-5"/>',
  "codici-militari": '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  "esecuzione-penale": '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 3v18M12 3v18M16 3v18"/>',
  "giurisprudenza-servizi": '<path d="M3 21h18M4 10h16M12 3 3 8h18zM6 10v8M10 10v8M14 10v8M18 10v8"/>',
  "corte-di-cassazione": '<path d="M3 21h18M4 10h16M12 3 3 8h18zM6 10v8M10 10v8M14 10v8M18 10v8"/>',
  "corte-costituzionale": '<path d="M12 2 4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/>',
  "servizi-telematici": '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  "gazzetta-ufficiale": '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9h4"/><path d="M10 6h8M10 10h8M10 14h5"/>',
  "albo-degli-avvocati": '<circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.9"/>',
  novita: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  cerca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
};
const SEGNI = {
  apri: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  vai: '<path d="m9 6 6 6-6 6"/>',
  indietro: '<path d="m15 18-6-6 6-6"/>',
};
const svg = (d, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const icona = (id) => `<span class="icona">${svg(ICONE[id] ?? ICONE["disposizioni-attuazione"])}</span>`;

// ---------- Utilità ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const piu = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
const fData = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", year: "numeric" });
const fOra = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// "Codice antimafia (D.Lgs. 6 settembre 2011, n. 159)" → ["Codice antimafia", "D.Lgs. …"]
function dividiNome(nome) {
  const m = nome.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
  return m ? [m[1], m[2]] : [nome, null];
}

function contaVoci(s) {
  return (s.voci?.length ?? 0) + (s.sottosezioni ?? []).reduce((t, x) => t + x.voci.length, 0);
}

function tutteLeVoci() {
  const out = [];
  for (const s of fonti.sezioni) {
    for (const v of s.voci ?? []) out.push({ ...v, dove: s.titolo });
    for (const sub of s.sottosezioni ?? []) for (const v of sub.voci) out.push({ ...v, dove: sub.titolo });
  }
  return out;
}

function notizie() {
  const out = [];
  for (const f of Object.values(aggiornamenti?.feed ?? {})) {
    for (const v of f.voci) out.push({ ...v, fonte: f.nome.replace(/^Gazzetta Ufficiale – /, ""), filtrabile: f.filtroPenale });
  }
  return out;
}

// ---------- Pezzi di pagina ----------
function rigaLink(v, dettaglioExtra) {
  const [nome, rif] = dividiNome(v.nome);
  const dettaglio = [...new Set([rif, dettaglioExtra ?? v.fonte].filter(Boolean))].join(" · ");
  return `<li><a class="voce" href="${esc(v.url)}" target="_blank" rel="noopener">
    <span class="voce-testo"><span class="voce-nome">${esc(nome)}</span><span class="voce-dettaglio">${esc(dettaglio)}</span></span>
    ${svg(SEGNI.apri, "segno")}</a></li>`;
}

function blocco({ href, id, titolo, info, classe = "", pallino }) {
  return `<a class="blocco ${classe}" href="${href}">
    ${icona(id)}
    ${pallino ? `<span class="pallino">${pallino}</span>` : ""}
    <span class="testo"><span class="blocco-titolo">${esc(titolo)}</span><span class="blocco-info">${esc(info)}</span></span>
  </a>`;
}

// Se i blocchi sono dispari, l'ultimo prende tutta la larghezza
function griglia(items) {
  return `<div class="blocchi">${items.map((it, i) =>
    blocco(i === items.length - 1 && items.length % 2 ? { ...it, classe: `${it.classe ?? ""} largo` } : it)).join("")}</div>`;
}

function barra(indietroHref, indietroTesto) {
  return `<nav class="barra"><a class="indietro" href="${indietroHref}">${svg(SEGNI.indietro)}${esc(indietroTesto)}</a></nav>`;
}

function intestazione(id, titolo, sotto) {
  return `<header class="intestazione">${icona(id)}<h1>${esc(titolo)}</h1>${sotto ? `<p>${esc(sotto)}</p>` : ""}</header>`;
}

// ---------- Pagine ----------
function paginaHome() {
  document.title = "Legislazione penale italiana";
  const n = notizie();
  const oggi = n.filter((v) => v.data && Date.now() - new Date(v.data) < 36 * 3600 * 1000).length;

  const blocchi = griglia(fonti.sezioni.map((s) => ({
    href: `#/${s.id}`, id: s.id, titolo: s.titolo,
    info: s.sottosezioni ? piu(s.sottosezioni.length, "area", "aree") : piu(contaVoci(s), "testo", "testi"),
  })));

  app.innerHTML = `
    <header class="testata">
      <p class="occhiello">Fonti ufficiali · testi vigenti</p>
      <h1>Legislazione penale</h1>
    </header>
    <label class="ricerca">${svg(ICONE.cerca)}<span class="sr-only">Cerca</span>
      <input id="cerca" type="search" placeholder="Cerca una norma o un servizio" autocomplete="off" enterkeyhint="search" value="${esc(testoRicerca)}">
    </label>
    <div id="contenuto-home"></div>`;

  const contenuto = $("#contenuto-home");
  const disegna = () => {
    const q = testoRicerca.trim().toLowerCase();
    if (!q) {
      contenuto.innerHTML = blocchi + `<div class="blocchi spazio">${blocco({
        href: "#/novita", id: "novita", titolo: "Novità in Gazzetta", classe: "largo evidenza",
        info: aggiornamenti?.aggiornatoIl ? `Aggiornato ${fOra.format(new Date(aggiornamenti.aggiornatoIl))}` : "Ultime pubblicazioni",
        pallino: oggi || null,
      })}</div>`;
      return;
    }
    const trovate = tutteLeVoci().filter((v) => `${v.nome} ${v.fonte} ${v.dove}`.toLowerCase().includes(q));
    contenuto.innerHTML = trovate.length
      ? `<p class="etichetta">${piu(trovate.length, "risultato", "risultati")}</p><ul class="elenco">${trovate.map((v) => rigaLink(v, v.dove)).join("")}</ul>`
      : `<p class="vuoto">Nessun risultato per “${esc(testoRicerca)}”.</p>`;
  };
  const input = $("#cerca");
  input.addEventListener("input", () => { testoRicerca = input.value; disegna(); });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });
  disegna();
}

function paginaSezione(s) {
  document.title = `${s.titolo} · Legislazione penale`;
  let corpo;
  if (s.sottosezioni) {
    corpo = griglia(s.sottosezioni.map((sub) => ({
      href: `#/${s.id}/${slug(sub.titolo)}`, id: slug(sub.titolo), titolo: sub.titolo,
      info: piu(sub.voci.length, "collegamento", "collegamenti"),
    })));
  } else {
    corpo = `<ul class="elenco">${s.voci.map((v) => rigaLink(v)).join("")}</ul>`;
  }
  app.innerHTML = barra("#/", "Home") + intestazione(s.id, s.titolo, s.descrizione) + corpo;
}

function paginaSottosezione(s, sub) {
  document.title = `${sub.titolo} · Legislazione penale`;
  app.innerHTML = barra(`#/${s.id}`, s.titolo)
    + intestazione(slug(sub.titolo), sub.titolo, s.titolo)
    + `<ul class="elenco">${sub.voci.map((v) => rigaLink(v)).join("")}</ul>`;
}

function paginaNovita() {
  document.title = "Novità in Gazzetta · Legislazione penale";
  const stato = aggiornamenti?.aggiornatoIl
    ? `Aggiornato ${fOra.format(new Date(aggiornamenti.aggiornatoIl))}`
    : "In attesa del primo aggiornamento";

  app.innerHTML = barra("#/", "Home") + intestazione("novita", "Novità in Gazzetta", stato) + `
    <div class="filtri" role="group" aria-label="Filtro">
      <button type="button" class="filtro" data-filtro="tutte">Tutte</button>
      <button type="button" class="filtro" data-filtro="penale">Solo penale</button>
    </div>
    <div id="feed"></div>`;

  const disegna = () => {
    document.querySelectorAll(".filtro").forEach((b) => b.classList.toggle("attivo", b.dataset.filtro === filtroNovita));
    let html = "";
    for (const f of Object.values(aggiornamenti?.feed ?? {})) {
      const voci = f.voci.filter((v) => filtroNovita === "tutte" || !f.filtroPenale || v.penale);
      html += `<p class="etichetta">${esc(f.nome.replace(/^Gazzetta Ufficiale – /, ""))}</p>`;
      if (!f.ok) html += `<p class="avviso">Fonte non raggiungibile: mostro le ultime voci salvate.</p>`;
      if (!voci.length) { html += `<p class="vuoto">${filtroNovita === "penale" ? "Nessun atto penale nelle ultime pubblicazioni." : "Nessuna voce."}</p>`; continue; }
      const visibili = mostraTutte ? voci : voci.slice(0, NOTIZIE_VISIBILI);
      html += `<ul class="elenco">${visibili.map((v) => {
        const d = v.data ? new Date(v.data) : null;
        return `<li><a class="voce${v.penale ? " penale" : ""}" href="${esc(v.link)}" target="_blank" rel="noopener">
          <span class="voce-testo"><span class="voce-nome">${esc(v.titolo || "Atto senza titolo")}</span>
          ${d && !isNaN(d) ? `<span class="voce-dettaglio">${fData.format(d)}</span>` : ""}</span>
          ${svg(SEGNI.apri, "segno")}</a></li>`;
      }).join("")}</ul>`;
      if (voci.length > NOTIZIE_VISIBILI && !mostraTutte) {
        html += `<button type="button" class="altre">Mostra tutte (${voci.length})</button>`;
      }
    }
    if (!aggiornamenti) html = `<p class="vuoto">Novità non disponibili al momento.</p>`;
    $("#feed").innerHTML = html;
    document.querySelectorAll(".altre").forEach((b) => b.addEventListener("click", () => { mostraTutte = true; disegna(); }));
  };
  document.querySelectorAll(".filtro").forEach((b) => b.addEventListener("click", () => { filtroNovita = b.dataset.filtro; disegna(); }));
  disegna();
}

function paginaNonTrovata() {
  app.innerHTML = barra("#/", "Home") + `<p class="vuoto">Pagina non trovata.</p>`;
}

// ---------- Router ----------
function mostra() {
  const parti = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parti.length === 0) paginaHome();
  else if (parti[0] === "novita") paginaNovita();
  else {
    const s = fonti.sezioni.find((x) => x.id === parti[0]);
    const sub = s && parti[1] ? s.sottosezioni?.find((x) => slug(x.titolo) === parti[1]) : null;
    if (!s || (parti[1] && !sub)) paginaNonTrovata();
    else if (sub) paginaSottosezione(s, sub);
    else paginaSezione(s);
  }
  if (parti[0] !== "novita") mostraTutte = false;
  // riavvia l'animazione di entrata e torna in cima
  app.style.animation = "none"; void app.offsetWidth; app.style.animation = "";
  window.scrollTo(0, 0);
}

async function carica(url) {
  const r = await fetch(`${url}?v=${Date.now()}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}

async function avvia() {
  try {
    fonti = await carica("data/fonti.json");
  } catch {
    app.innerHTML = `<p class="vuoto">Impossibile caricare il sito. Ricarica la pagina.</p>`;
    return;
  }
  try { aggiornamenti = await carica("data/aggiornamenti.json"); } catch { /* le sezioni funzionano lo stesso */ }

  window.addEventListener("hashchange", mostra);
  mostra();

  // Se la pagina resta aperta, ricarica le novità ogni 30 minuti
  setInterval(async () => {
    try {
      aggiornamenti = await carica("data/aggiornamenti.json");
      if (location.hash.startsWith("#/novita")) paginaNovita();
    } catch { /* riprova al giro dopo */ }
  }, 30 * 60 * 1000);
}

avvia();
