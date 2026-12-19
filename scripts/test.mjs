// Test del parser senza rete: npm test
import assert from "node:assert/strict";
import { estraiVoci, ePenale } from "./aggiorna.mjs";

const rss = `<?xml version="1.0"?><rss version="2.0"><channel><title>GU</title>
<item><title>DECRETO-LEGGE n. 12 - Modifiche al codice penale</title><link>https://example.org/1</link>
<pubDate>Fri, 18 Dec 2026 10:00:00 GMT</pubDate><description>&lt;p&gt;Testo&lt;/p&gt;</description></item>
<item><title>Avviso relativo ai buoni fruttiferi</title><link>https://example.org/2</link></item>
</channel></rss>`;

const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">
<entry><title>Sentenza n. 200</title><link href="https://example.org/a"/><updated>2026-12-17T00:00:00Z</updated></entry>
</feed>`;

const voci = estraiVoci(rss);
assert.equal(voci.length, 2);
assert.equal(voci[0].link, "https://example.org/1");
assert.equal(voci[0].descrizione, "Testo");
assert.equal(ePenale(voci[0], ["penale"]), true);
assert.equal(ePenale(voci[1], ["penale"]), false);

const a = estraiVoci(atom);
assert.equal(a[0].titolo, "Sentenza n. 200");
assert.equal(a[0].link, "https://example.org/a");

console.log("Tutti i test passati ✔");
