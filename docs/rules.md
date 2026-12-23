# Regole operative

Tutti gli orari delle maschere sono di Roma. Gli istanti negli input di stagione sono millisecondi Unix UTC. La ricorrenza si aggiorna in lettura su otto settimane senza cron. Gli allenamenti manuali e annullati mantengono le loro eccezioni. Il catalogo viene fissato all’avvio. Il mister ha il trattamento sportivo da coach anche se amministratore. Il solo ruolo amministrativo conserva il trattamento da atleta.

## In campo

1. All’avvio tutti gli atleti convocati sono assenti. Il mister è escluso dall’appello e dai conteggi, ma resta disponibile per le azioni dell’allenatore. Apri Presenze, spunta chi è in campo e conferma. Il sondaggio resta separato. In Assenze non comunicate spunta gli assenti senza risposta o con esito ignoto a cui applicare la tariffa. Gli altri senza risposta sono esenti. Chi aveva confermato resta soggetto alla tariffa automatica. Registra eventuali avvisi dal riepilogo. La motivazione è facoltativa. Per i ritardi scegli la fascia senza inserire un orario di arrivo. Gli orari già registrati restano nello storico.
2. Registra ciascuna sfida una volta con l’esito finale. Se il raddoppio viene rifiutato resta la tariffa iniziale. Se è vinto il totale è zero. Rifiutare la proposta iniziale non comporta alcuna registrazione.
3. Il mister decide il Pagliaccio e risolve i pareggi. Registra Eroe e MVP dopo la votazione. La freccia sposta un episodio precedente in caso di errore di sequenza. L’ordine dei bonus si modifica portando un bonus in testa. Un’allocazione esplicita attribuisce zero agli episodi non compilati.
4. Controlla l’anteprima e conferma. Una sessione precedente aperta blocca la chiusura. Una correzione di fatto richiede motivazione e riesegue il calcolo con gli snapshot storici. Controlla anche gli effetti sui saldi degli allenamenti successivi.

## Statistiche e premi

La scheda Stats è visibile a tutti i membri. Espandi un giocatore per consultare lo storico e i dati economici. Le serie sono aggiornate alla chiusura. Alla quarta, ottava e dodicesima presenza il destinatario riceve una notifica interna anche se non ha multe. Il premio vale nella sessione indicata. I conteggi storici e le simulazioni non inviano notifiche. Le correzioni aggiornano i traguardi ricalcolati.

## Criteri di calcolo

- Importi in centesimi. Eroe arrotonda il residuo verso l’alto al mezzo centesimo. MVP prevale su Eroe. Se l’assenza è gratuita entrambi attendono. Vita Pagliaccio esenta il primo residuo positivo alla prossima presenza e scade a fine presenza.
- Il jolly vale solo in caso di risparmio. Torna dopo 168 ore reali dall’inizio programmato, anche al cambio d’ora. Un avviso dopo l’inizio è tardivo e può precedere o coincidere con l’arrivo o la chiusura. Nessuna assenza automatica del mister.
- Crediti di quarta e ottava applicabili alle sfide. Immunità di dodicesima solo sulle personali. La serie riparte dopo il dodicesimo allenamento. Un’assenza effettiva interrompe il ciclo.
- La maggiorazione scatta una volta sull’esposizione complessiva dopo almeno 168 ore, alla prima sessione svolta idonea. Nessun recupero multiplo. Annullarla conserva il riferimento temporale.
- Salda tutto accetta esclusivamente il debito esatto. La correzione delle multe conserva gli incassi. Le eccedenze coprono obbligazioni future. Le rettifiche del contante sono eventi motivati con segno. Il cibo soddisfa solo il sotto rete senza allocazioni cash.
- KING e SHIT sommano il netto maturato senza cibo e maggiorazioni. I pagamenti non spostano la classifica. Al cambio stagione rimangono utenti, ruoli e regole. I progressi ripartono.

## Avvio a stagione in corso

Il saldo di apertura distingue incassi, residuo comprensivo di maggiorazioni, quota ranking e maggiorazioni. Verifica gli importi rispetto al salvadanaio. La cassa globale senza dettaglio è alternativa agli incassi iniziali individuali. La data di taglio deve precedere ogni sessione applicabile. La ricostruzione manuale include una sessione alla volta con incassi integrali datati, in ordine cronologico. Ogni conferma è una transazione. Lo storico importato non produce notifiche.

## Persistenza

Le stagioni PostgreSQL contengono input sportivi, configurazioni congelate e movimenti in un aggregato JSONB validato nei servizi. Il giornale append-only conserva i comandi e le versioni precedenti. Il server ricalcola la stagione e proietta obbligazioni, incassi e allocazioni nelle tabelle relazionali. Gli incassi originali sono protetti da trigger. I progressi e le notifiche sono derivati con identità stabile. Lo stato di lettura appartiene al destinatario. Questo modello privilegia la semplicità del replay per un singolo piccolo gruppo e richiede una prova sui volumi della stagione reale.
