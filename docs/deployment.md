# Rilascio

Usa un progetto Supabase e un progetto Vercel sotto il controllo del proprietario. Non condividere le credenziali via chat. Il codice non crea risorse a pagamento.

1. Verifica le [quote Supabase](https://supabase.com/pricing), i [limiti delle Functions](https://vercel.com/docs/functions/limitations) e le [condizioni Hobby](https://vercel.com/docs/plans/hobby) prima della pubblicazione. Al controllo di sviluppo Supabase Free indica 500 MB di database, 1 GB di file e possibile pausa dopo una settimana di inattività. Vercel indica 4,5 MB come limite predefinito delle richieste e delle risposte non in streaming. Misura il peso della stagione e del registro tecnico con dati rappresentativi prima del rilascio. Se i piani gratuiti non sono compatibili chiedi autorizzazione prima di assumere costi.
2. Crea un progetto di sviluppo distinto. Crea il bucket privato club. Verifica che le policy di altri bucket non consentano lettura o scrittura generica. Configura connessione PostgreSQL server-side con TLS, usando il pooler compatibile con le Functions. Il driver disabilita i prepared statement. Esegui la migrazione da un terminale amministrativo. Il servizio richiede un ruolo autorizzato alle tabelle private che bypassi RLS, come il proprietario delle tabelle. Non esporre questa connessione al browser.
3. Importa la repository in Vercel, seleziona Next.js e Node 24, usa npm ci e npm run build. In produzione configura DATABASE_URL, APP_ORIGIN con il dominio HTTPS esatto senza slash finale, SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY. Configura anteprime separate con URL stabile e credenziali di sviluppo. Non configurare BACKUP_KEY nel server web.
4. Esegui il bootstrap come da README. Installa da Safari su iPhone e da Chrome su Android, verifica icone e standalone, modalità aereo e ripresa, autenticazione, revoca, caricamento foto e richiesta anonima diretta negata. Verifica isolamento con due dispositivi, tastiera, contrasto e preferenza movimento ridotto.
5. Confronta gli importi reali con il proprietario prima di invitare il gruppo. Verifica i backup. Per un rollback conserva migrazione e codice corrispondenti allo stesso commit.

## Verifiche ancora esterne

Il test browser locale Chromium copre il flusso principale e controlla la larghezza di login e home a 320, 375, 390, 768 e 1280 pixel. Non equivale alla verifica su dispositivi fisici. Le policy Supabase, la consegna di asset reali, il dominio Vercel e i limiti dell’account richiedono un ambiente di destinazione configurato. La ricorrenza è calcolata in lettura e non consuma cron di hosting.
