// Scarica i feed configurati in data/fonti.json e scrive data/aggiornamenti.json.
// Gira su GitHub Actions (Node 20+), ma si può lanciare anche in locale: npm run aggiorna
// Uso: node scripts/aggiorna.mjs [--verifica]   (--verifica controlla solo che i feed rispondano)

import { readFile, writeFile } from "node:fs/promises";
import { XMLParser } from "fast-xml-parser";

const FONTI = new URL("../data/fonti.json", import.meta.url);
const OUTPUT = new URL("../data/aggiornamenti.json", import.meta.url);
const MAX_VOCI_PER_FEED = 40;
const soloVerifica = process.argv.includes("--verifica");

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });

const testo = (v) =>
  (typeof v === "object" && v !== null ? v["#text"] ?? "" : v ?? "").toString().trim();

// Accetta sia RSS 2.0 sia Atom
export function estraiVoci(xml) {
  const doc = parser.parse(xml);
  const comeArray = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);

  if (doc.rss?.channel) {
    return comeArray(doc.rss.channel.item).map((it) => ({
      titolo: testo(it.title),
      link: testo(it.link),
      data: testo(it.pubDate) || testo(it["dc:date"]),
      descrizione: testo(it.description).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300),
    }));
  }
  if (doc.feed) {
    return comeArray(doc.feed.entry).map((it) => {
      const link = comeArray(it.link).find((l) => !l["@_rel"] || l["@_rel"] === "alternate");
      return {
        titolo: testo(it.title),
        link: link?.["@_href"] ?? "",
        data: testo(it.updated) || testo(it.published),
        descrizione: testo(it.summary).slice(0, 300),
      };
    });
  }
  throw new Error("Formato del feed non riconosciuto (né RSS né Atom)");
}

export function ePenale(voce, paroleChiave) {
  const t = `${voce.titolo} ${voce.descrizione}`.toLowerCase();
  return paroleChiave.some((k) => t.includes(k.toLowerCase()));
}

async function scarica(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "portale-penale/1.0 (+https://github.com)" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

async function main() {
  const fonti = JSON.parse(await readFile(FONTI, "utf8"));

  let precedente = { feed: {} };
  try {
    precedente = JSON.parse(await readFile(OUTPUT, "utf8"));
  } catch { /* primo avvio */ }

  const risultato = { aggiornatoIl: new Date().toISOString(), feed: {} };
  let errori = 0;

  for (const f of fonti.feed) {
    try {
      const voci = estraiVoci(await scarica(f.url)).slice(0, MAX_VOCI_PER_FEED);
      for (const v of voci) v.penale = ePenale(v, fonti.paroleChiavePenali);
      risultato.feed[f.id] = { nome: f.nome, url: f.url, filtroPenale: !!f.filtroPenale, ok: true, controllatoIl: risultato.aggiornatoIl, voci };
      console.log(`✔ ${f.nome}: ${voci.length} voci`);
    } catch (e) {
      errori++;
      console.error(`✘ ${f.nome} (${f.url}): ${e.message}`);
      // Se un feed non risponde teniamo le ultime voci buone, così il sito non si svuota
      const vecchio = precedente.feed?.[f.id];
      risultato.feed[f.id] = {
        nome: f.nome, url: f.url, filtroPenale: !!f.filtroPenale, ok: false, errore: e.message,
        controllatoIl: vecchio?.controllatoIl ?? null, voci: vecchio?.voci ?? [],
      };
    }
  }

  if (soloVerifica) {
    process.exit(errori ? 1 : 0);
  }
  await writeFile(OUTPUT, JSON.stringify(risultato, null, 2) + "\n");
  console.log(`Scritto data/aggiornamenti.json (${errori} feed con errori)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
