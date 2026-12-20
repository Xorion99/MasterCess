# Backup e recupero

La procedura è un backup logico dell’applicazione. Include schema versionato, membri e hash PIN, regole, stagioni, pagamenti, audit e riferimenti agli asset. Le proiezioni contabili si ricostruiscono. Sessioni, inviti e tentativi non vengono trasferiti. Non sostituisce un backup di altri schemi o progetti nello stesso database.

Genera una chiave casuale di 32 byte con un gestore di segreti, esportata in BACKUP_KEY come 64 caratteri esadecimali. Conservala separata dai file su un sistema di recupero accessibile solo agli incaricati. Usa il medesimo checkout e .env del database sorgente su un runner amministrativo. Il runner richiede anche le credenziali Storage per gli asset. Prepara una directory privata esterna alla repository.

```sh
umask 077
npm run backup -- "/percorso/privato/club-$(date +%F).mcbackup"
```

Conserva insieme il file e il gemello con suffisso .assets. Sono cifrati separatamente con AES-256-GCM. Archivia anche l’identificativo del commit. Il comando evita di sovrascrivere file. Pianificalo ogni settimana su un runner protetto, controlla il codice di uscita e conserva almeno quattro coppie complete verificate. Nessun job è attivato automaticamente. Controlla la [copertura del piano Supabase](https://supabase.com/docs/guides/platform/backups).

## Prova di recupero

Prepara un database isolato **vuoto**, un bucket club privato vuoto e variabili che puntino esclusivamente a queste destinazioni. Usa la stessa chiave e lo stesso commit. Non eseguire db:migrate prima del ripristino.

```sh
RESTORE_EMPTY_DATABASE=yes npm run restore -- /percorso/privato/club-DATA.mcbackup
```

La procedura rifiuta una destinazione con tabella members, controlla lo schema, ricrea gli aggregati e le proiezioni e verifica conteggi e saldi per membro. Lo Storage è esterno alla transazione SQL. Se il caricamento fallisce controlla gli oggetti già scritti prima di riprovare in un bucket vuoto. Confronta login, versioni, episodi, incassi e immagini sul sito isolato. Non sovrascrivere la produzione senza conferma.

Durante lo sviluppo è stato verificato un ripristino locale su PostgreSQL con una stagione sintetica e zero oggetti Storage.
