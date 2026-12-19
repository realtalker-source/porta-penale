const $ = (s) => document.querySelector(s);

function el(tag, attrs = {}, ...figli) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v; else n.setAttribute(k, v);
  }
  for (const f of figli) n.append(f);
  return n;
}

function scheda(voce) {
  return el("a", { class: "scheda", href: voce.url, target: "_blank", rel: "noopener" },
    voce.nome, el("span", { class: "fonte" }, voce.fonte));
}

function disegnaSezioni(fonti) {
  const indice = $("#indice");
  const contenitore = $("#sezioni");

  for (const s of fonti.sezioni) {
    indice.append(el("a", { href: `#${s.id}` }, s.titolo));
    const sez = el("section", { class: "sezione", id: s.id },
      el("h2", {}, s.titolo),
      el("p", { class: "descrizione" }, s.descrizione));

    if (s.voci) sez.append(el("div", { class: "griglia" }, ...s.voci.map(scheda)));
    for (const sub of s.sottosezioni ?? []) {
      sez.append(el("h3", {}, sub.titolo), el("div", { class: "griglia" }, ...sub.voci.map(scheda)));
    }
    contenitore.append(sez);
  }
  indice.append(el("a", { href: "#novita" }, "Novità"));
}

const formatoData = new Intl.DateTimeFormat("it-IT", { dateStyle: "long" });
const formatoOra = new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeStyle: "short" });

function disegnaFeed(agg) {
  const box = $("#feed");
  box.replaceChildren();
  $("#stato-aggiornamento").textContent = agg.aggiornatoIl
    ? `Ultimo controllo: ${formatoOra.format(new Date(agg.aggiornatoIl))}`
    : "Nessun aggiornamento ancora scaricato.";

  for (const f of Object.values(agg.feed ?? {})) {
    const lista = el("ul", { class: "feed-lista", "data-filtrabile": String(!!f.filtroPenale) });
    for (const v of f.voci) {
      const d = v.data ? new Date(v.data) : null;
      const li = el("li", { "data-penale": String(!!v.penale), class: v.penale ? "penale" : "" },
        el("a", { href: v.link, target: "_blank", rel: "noopener" }, v.titolo || "(senza titolo)"));
      if (d && !isNaN(d)) li.append(el("time", { datetime: d.toISOString() }, formatoData.format(d)));
      lista.append(li);
    }
    const blocco = el("div", { class: "feed-blocco" }, el("h3", {}, f.nome));
    if (!f.ok) blocco.append(el("p", { class: "avviso" }, "Fonte non raggiungibile all'ultimo controllo: mostro le ultime voci salvate."));
    if (!f.voci.length) blocco.append(el("p", { class: "stato" }, "Nessuna voce disponibile."));
    else blocco.append(lista);
    box.append(blocco);
  }
  applicaFiltri();
}

function applicaFiltri() {
  const q = $("#cerca").value.trim().toLowerCase();
  const soloPenale = $("#solo-penale").checked;

  document.querySelectorAll(".scheda").forEach((a) => {
    a.classList.toggle("nascosto", q && !a.textContent.toLowerCase().includes(q));
  });
  document.querySelectorAll(".feed-lista li").forEach((li) => {
    const filtrabile = li.parentElement.dataset.filtrabile === "true";
    const fuoriTema = soloPenale && filtrabile && li.dataset.penale !== "true";
    const fuoriRicerca = q && !li.textContent.toLowerCase().includes(q);
    li.classList.toggle("nascosto", fuoriTema || fuoriRicerca);
  });
  document.querySelectorAll("#sezioni .sezione").forEach((s) => {
    s.classList.toggle("nascosto", !!q && !s.querySelector(".scheda:not(.nascosto)"));
  });
}

async function carica(url) {
  // ?v= evita che il browser mostri una copia vecchia
  const r = await fetch(`${url}?v=${Date.now()}`);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}

async function avvia() {
  $("#cerca").addEventListener("input", applicaFiltri);
  $("#solo-penale").addEventListener("change", applicaFiltri);

  disegnaSezioni(await carica("data/fonti.json"));
  try {
    disegnaFeed(await carica("data/aggiornamenti.json"));
  } catch {
    $("#stato-aggiornamento").textContent = "Aggiornamenti non disponibili al momento.";
  }
  // Se la pagina resta aperta, ricarica le novità ogni 30 minuti
  setInterval(() => carica("data/aggiornamenti.json").then(disegnaFeed).catch(() => {}), 30 * 60 * 1000);
}

avvia();
