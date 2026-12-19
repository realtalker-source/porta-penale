# Portale di legislazione penale italiana

Sito statico con:

- **Codice penale**, **codice di procedura penale**, **disposizioni di attuazione**, **legislazione complementare**, **codici penali militari**, **esecuzione penale**: link a Normattiva nella versione *vigente*, che si aggiorna da sola a ogni modifica di legge.
- **Giurisprudenza e servizi**: Corte di cassazione, Corte costituzionale, servizi telematici, Gazzetta Ufficiale, albo degli avvocati.
- **Novità**: gli ultimi atti della Gazzetta Ufficiale (Serie generale e 1ª Serie speciale – Corte costituzionale), scaricati in automatico **due volte al giorno**.

Tutto gratis: hosting su **GitHub Pages** (dominio pubblico `https://TUONOME.github.io/portale-penale/`), aggiornamento con **GitHub Actions**.

## Come funziona l'aggiornamento

```
GitHub Actions (cron 05:17 e 17:17 UTC)
   └─ scripts/aggiorna.mjs  → scarica i feed RSS → data/aggiornamenti.json
   └─ commit del file (solo se è cambiato)
   └─ pubblica il sito su GitHub Pages
Browser
   └─ assets/app.js legge data/fonti.json + data/aggiornamenti.json
      e ricarica le novità ogni 30 minuti se la pagina resta aperta
```

Se una fonte non risponde, il sito mostra le ultime voci salvate con un avviso, invece di svuotarsi.

## Struttura

| File | Cosa contiene |
|---|---|
| `index.html` | La pagina |
| `assets/style.css` | Stile (chiaro/scuro automatico) |
| `assets/app.js` | Disegna sezioni, ricerca, filtro e novità |
| `data/fonti.json` | **Tutti i link e i feed**: per aggiungere una legge basta modificare questo file |
| `data/aggiornamenti.json` | Generato dallo script, non modificarlo a mano |
| `scripts/aggiorna.mjs` | Scarica i feed (RSS o Atom) |
| `scripts/test.mjs` | Test del parser, senza rete |
| `.github/workflows/aggiorna-e-pubblica.yml` | Aggiornamento automatico e pubblicazione |

## Pubblicarlo (10 minuti)

1. Crea un account su github.com (gratis).
2. Crea un repository **pubblico** chiamato `portale-penale` e carica tutti i file di questa cartella (anche la cartella nascosta `.github`).
   Da terminale:
   ```bash
   git init && git add . && git commit -m "Primo commit"
   git branch -M main
   git remote add origin https://github.com/TUONOME/portale-penale.git
   git push -u origin main
   ```
3. Nel repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. **Settings → Actions → General → Workflow permissions → Read and write permissions** (serve per salvare `aggiornamenti.json`).
5. Vai in **Actions → Aggiorna e pubblica → Run workflow**. Dopo un minuto il sito è online su `https://TUONOME.github.io/portale-penale/`.

Da quel momento si aggiorna da solo.

## Comandi in locale

```bash
npm install
npm test               # test del parser
npm run verifica-fonti # controlla che tutti i feed rispondano
npm run aggiorna       # scarica le novità
npm run anteprima      # apre il sito su http://localhost:3000
```

## Aggiungere una legge o un feed

In `data/fonti.json`, dentro la sezione giusta:

```json
{ "nome": "Codice della strada (D.Lgs. 30 aprile 1992, n. 285)",
  "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285",
  "fonte": "Normattiva" }
```

Il formato del link Normattiva è sempre `urn:nir:stato:<tipo atto>:<AAAA-MM-GG>;<numero>`.
Per un nuovo feed RSS aggiungi una riga in `"feed"`; con `"filtroPenale": true` gli atti vengono marcati in base alle `paroleChiavePenali`.

## Note

- **GitHub sospende i workflow pianificati** nei repository senza attività per 60 giorni. Qui il commit automatico di `aggiornamenti.json` tiene il repository attivo, ma se vedi che gli aggiornamenti si fermano, riattivali da *Actions*.
- I testi degli atti normativi dello Stato non sono protetti da diritto d'autore (art. 5, L. 633/1941). Il sito comunque **rimanda** alle fonti ufficiali e non copia i testi: così è sempre allineato alla versione vigente.
- Il sito non ha valore legale: fa fede la Gazzetta Ufficiale.
- Alternativa a GitHub Pages: Cloudflare Pages (dominio gratuito `*.pages.dev`), collegando lo stesso repository.
