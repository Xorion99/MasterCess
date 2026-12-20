# 🏐 Mastercess

**Il fallimento, organizzato.**

Mastercess è il gestionale non troppo serio del gruppo intermedio maschile di beach volley Masterball.

Un'app nata per trasformare ritardi, errori tecnici, scommesse perse e prestazioni discutibili in un patrimonio comune destinato alla cena di fine stagione.

> Pessimi atleti. Ottimi contribuenti.

## 🤖 Made with vibe coding

Mastercess è un progetto **vibecodato con Codex**: ideazione, regole e scelte di prodotto nascono dal gruppo, mentre l'intelligenza artificiale affianca lo sviluppo del codice.

L'obiettivo è sperimentare un modo diverso di costruire software, partendo da un problema reale, da una specifica dettagliata e da iterazioni guidate dall'AI.

Nonostante il nome e il metodo di sviluppo, le multe si calcolano seriamente.

## 🚽 Funzionalità

- **Allenamenti:** calendario, presenze, assenze e ritardi.
- **Motore delle multe:** calcolo automatico di malus, sconti ed esenzioni.
- **Jolly settimanale:** un'occasione per limitare i danni.
- **Premi Eroe e MVP:** riconoscimenti per quelle rare occasioni in cui qualcuno gioca bene.
- **Premio fedeltà:** Vite, Super Vite e Immunità per gli atleti più costanti.
- **Salvadanaio:** multe maturate, pagamenti in contanti e debiti ancora da saldare.
- **Classifica KING & SHIT:** dai più virtuosi ai principali finanziatori della cena.
- **Statistiche personali:** storico, trofei, record e prestazioni.
- **Area gestionale:** strumenti dedicati al mister e agli amministratori.
- **PWA:** esperienza mobile-first, installabile sullo smartphone.

## 💻 Stack tecnologico

| Tecnologia | Ruolo |
| --- | --- |
| Next.js | Framework full-stack |
| TypeScript | Linguaggio |
| Supabase / PostgreSQL | Database e storage |
| Tailwind CSS | Interfaccia e design system |
| Motion | Animazioni |
| Vitest / Playwright | Test automatici |
| Vercel | Hosting |

## 🎨 Design

Dark mode, atmosfera da fumetto supereroistico, ironia e gamification. Un'identità originale costruita su misura per il gruppo Masterball, senza il classico aspetto da template generico.

## Ambiente locale

Applicazione privata per un singolo gruppo. Servono Node 24 LTS, npm 11 e PostgreSQL. Il repository usa Next.js App Router, CSS personalizzato e Tailwind, React, TypeScript strict, PostgreSQL tramite postgres.js e Supabase Storage via API REST. Il logo testuale è provvisorio. I caratteri Anton e Inter sono serviti localmente da Fontsource.

1. Esegui `npm ci` e copia `.env.example` in `.env`. Proteggi il file con permessi 600. Imposta DATABASE_URL su un database nuovo di tua proprietà e APP_ORIGIN su `http://localhost:3000` senza slash finale. Per un server remoto usa la connessione TLS verificata del provider. Gli script caricano .env e rispettano le variabili già esportate.
2. Esegui `npm run db:migrate` dalla radice con il proprietario dello schema. Crea le tabelle e inizializza solo la configurazione. Il seed sportivo è vuoto.
3. Esegui `npm run bootstrap-admin -- "Nome proprietario"` in un terminale privato. Il comando funziona solo prima del primo membro. Conserva il codice fuori dai log e attiva l’account entro 48 ore. Non lasciare scadere il primo invito senza aver creato un secondo amministratore attivo.
4. Avvia `npm run dev` e apri l’origine configurata. Scegli Primo accesso, inserisci il codice e conferma un PIN di 4–8 cifre. Crea la stagione da Gestione, imposta l’ingresso effettivo dei membri prima della ricostruzione e crea il mister con il privilegio corrispondente. Consegna gli inviti singolarmente.
5. Le foto richiedono un progetto Supabase e un bucket **privato** chiamato `club`. Imposta SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY esclusivamente lato server. Consenti solo WebP nel bucket e nessuna policy pubblica. Il server accetta JPEG, PNG e WebP entro 4.000.000 byte, decodifica e ricodifica in WebP. Usa esclusivamente immagini autorizzate.

Per il flusso di campo e le regole contabili consulta [le note operative](docs/rules.md). Per pubblicare consulta [rilascio e verifiche](docs/deployment.md). Per recuperare i dati consulta [backup e ripristino](docs/backups.md).

## Verifiche

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
```

Per integrazione e browser usa una copia di lavoro isolata. I test end-to-end **svuotano le tabelle di prova**. Non collegarli a dati reali. Usa un PostgreSQL locale in ascolto su 127.0.0.1 porta 55439, un utente di test con CREATEDB e una URL di forma `postgres://UTENTE:PASSWORD@127.0.0.1:55439/mastercess_test`. Configura APP_ORIGIN su `http://localhost:3003` nel .env di test. Non usare Storage reale. Il primo comando richiede un nome di database ancora libero.

```sh
node --env-file=.env tests/local.mjs
npm run build
npm start -- -H 127.0.0.1 -p 3003
```

In una seconda shell, con le stesse variabili esportate, esegui `npm run test:integration` e poi `npm run test:e2e`. In Bash puoi caricare un .env locale fidato e compatibile con la shell con `set -a`, `source .env`, `set +a`. Le fixture risiedono soltanto nei test. Il secondo scenario Playwright usa l’amministratore creato dal primo.

Il server serializza le modifiche con un lock sul gruppo e confronta la versione della lettura. Un conflitto restituisce 409 e richiede una nuova lettura. Salva la bozza prima di cambiare schermata. Non sono previste scritture offline.
