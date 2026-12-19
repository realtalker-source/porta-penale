const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NOTIZIE_VISIBILI = 5;

function el(tag, attrs = {}, ...figli) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "html") n.innerHTML = v;
    else n.setAttribute(k, v);
  }
  for (const f of figli) if (f != null) n.append(f);
  return n;
}

const icona = {
  freccia: '<svg class="freccia" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  esterno: '<svg class="esterno" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
};

// "Codice antimafia (D.Lgs. 6 settembre 2011, n. 159)" → nome + riferimento
function dividiNome(nome) {
  const m = nome.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
  return m ? [m[1], m[2]] : [nome, null];
}

function riga(voce) {
  const [nome, rif] = dividiNome(voce.nome);
  const dettaglio = rif ? `${rif} · ${voce.fonte}` : voce.fonte;
  const a = el("a", { class: "voce", href: voce.url, target: "_blank", rel: "noopener" },
    el("span", { class: "voce-testo" },
      el("span", { class: "voce-nome" }, nome),
      el("span", { class: "voce-dettaglio" }, dettaglio)));
  a.insertAdjacentHTML("beforeend", icona.esterno);
  return el("li", { "data-cerca": `${voce.nome} ${voce.fonte}`.toLowerCase() }, a);
}

function disegnaSezioni(fonti) {
  const box = $("#sezioni");
  for (const s of fonti.sezioni) {
    const n = (s.voci?.length ?? 0) + (s.sottosezioni ?? []).reduce((t, x) => t + x.voci.length, 0);
    const summary = el("summary", {},
      el("div", { class: "titolo-sezione" }, el("h2", {}, s.titolo), el("p", {}, s.descrizione)),
      el("span", { class: "conteggio" }, String(n)));
    summary.insertAdjacentHTML("beforeend", icona.freccia);

    const det = el("details", { class: "blocco", id: s.id }, summary);
    if (s.voci) det.append(el("ul", { class: "elenco" }, ...s.voci.map(riga)));
    for (const sub of s.sottosezioni ?? []) {
      det.append(el("p", { class: "gruppo" }, sub.titolo), el("ul", { class: "elenco" }, ...sub.voci.map(riga)));
    }
    box.append(det);
  }
}

const fData = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", year: "numeric" });
const fOra = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
let ultimoAgg = null;
let filtroNovita = "tutte";
const espansi = new Set();

function disegnaFeed(agg = ultimoAgg) {
  if (!agg) return;
  ultimoAgg = agg;
  const box = $("#feed");
  box.replaceChildren();
  $("#stato-aggiornamento").textContent = agg.aggiornatoIl
    ? `Aggiornato ${fOra.format(new Date(agg.aggiornatoIl))}`
    : "In attesa del primo aggiornamento";

  for (const [id, f] of Object.entries(agg.feed ?? {})) {
    const voci = f.voci.filter((v) => filtroNovita === "tutte" || !f.filtroPenale || v.penale);
    box.append(el("p", { class: "fonte-feed" }, f.nome.replace(/^Gazzetta Ufficiale – /, "")));
    if (!f.ok) box.append(el("p", { class: "avviso" }, "Fonte non raggiungibile: mostro le ultime voci salvate."));
    if (!voci.length) {
      box.append(el("p", { class: "vuoto" }, filtroNovita === "penale" ? "Nessun atto penale nelle ultime pubblicazioni." : "Nessuna voce."));
      continue;
    }
    const visibili = espansi.has(id) ? voci : voci.slice(0, NOTIZIE_VISIBILI);
    box.append(el("ul", { class: "elenco" }, ...visibili.map((v) => {
      const d = v.data ? new Date(v.data) : null;
      return el("li", {},
        el("a", { class: `notizia${v.penale ? " penale" : ""}`, href: v.link, target: "_blank", rel: "noopener" },
          el("span", { class: "voce-nome" }, v.titolo || "Atto senza titolo"),
          d && !isNaN(d) ? el("span", { class: "voce-dettaglio" }, fData.format(d)) : null));
    })));
    if (voci.length > NOTIZIE_VISIBILI) {
      const b = el("button", { class: "altre", type: "button" },
        espansi.has(id) ? "Mostra meno" : `Mostra altre ${voci.length - NOTIZIE_VISIBILI}`);
      b.addEventListener("click", () => { espansi.has(id) ? espansi.delete(id) : espansi.add(id); disegnaFeed(); });
      box.append(b);
    }
  }
}

// Ricerca: filtra le righe e apre le sezioni che contengono risultati
const statoAperto = new Map();
function cerca() {
  const q = $("#cerca").value.trim().toLowerCase();
  let trovati = 0;
  for (const det of $$("#sezioni .blocco")) {
    if (q && !statoAperto.has(det)) statoAperto.set(det, det.open);
    let nellaSezione = 0;
    for (const li of $$("li", det)) {
      const ok = !q || li.dataset.cerca.includes(q);
      li.hidden = !ok;
      if (ok) nellaSezione++;
    }
    for (const g of $$(".gruppo", det)) g.hidden = !!q && $$("li:not([hidden])", g.nextElementSibling).length === 0;
    det.hidden = !!q && nellaSezione === 0;
    if (q) det.open = nellaSezione > 0;
    trovati += nellaSezione;
  }
  if (!q) { for (const [det, aperto] of statoAperto) det.open = aperto; statoAperto.clear(); }
  $("#nessun-risultato").hidden = !q || trovati > 0;
  $("#novita").hidden = !!q;
}

async function carica(url) {
  const r = await fetch(`${url}?v=${Date.now()}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}

async function avvia() {
  $("#cerca").addEventListener("input", cerca);
  $("#cerca").addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.blur(); });
  for (const b of $$(".filtro")) {
    b.addEventListener("click", () => {
      filtroNovita = b.dataset.filtro;
      $$(".filtro").forEach((x) => x.classList.toggle("attivo", x === b));
      disegnaFeed();
    });
  }

  try {
    disegnaSezioni(await carica("data/fonti.json"));
  } catch {
    $("#sezioni").append(el("p", { class: "vuoto" }, "Impossibile caricare le sezioni. Ricarica la pagina."));
  }
  try {
    disegnaFeed(await carica("data/aggiornamenti.json"));
  } catch {
    $("#stato-aggiornamento").textContent = "Non disponibili";
  }
  setInterval(() => carica("data/aggiornamenti.json").then(disegnaFeed).catch(() => {}), 30 * 60 * 1000);
}

avvia();
