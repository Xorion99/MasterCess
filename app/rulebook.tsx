"use client";
import { useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, X } from "lucide-react";
import css from "./rulebook.module.css";

const chapters = [
  {
    title: "LE MULTE DEL BEACH",
    content: (
      <>
        <div className={css.cover}>
          <div>REGOLAMENTO (NON UFFICIOSAMENTE) UFFICIALE</div>
          <h2>LE MULTE DEL BEACH</h2>
          <p>Gruppo Intermedio Maschile | Cassa comune</p>
          <p>Raccolta fondi per la cena di fine anno offerta.</p>
        </div>
        <div className={css.copy}>
          <h3>
            <span>01</span>MULTE DEGLI ATLETI
          </h3>
          <h4>RITARDI / ATLETI E ALLENATORE</h4>
          <p>
            Allenamento alle 21:30. I primi 5 minuti sono di tolleranza per
            tutti.
          </p>
          <table aria-label="Ritardi">
            <tbody>
              <tr>
                <th scope="row">Entro le 21:35</th>
                <td>NESSUNA MULTA</td>
                <td>0 €</td>
              </tr>
              <tr>
                <th scope="row">21:36 – 21:40</th>
                <td>Ritardo lieve</td>
                <td>1 €</td>
              </tr>
              <tr>
                <th scope="row">21:41 – 21:45</th>
                <td>Ritardo medio</td>
                <td>2 €</td>
              </tr>
              <tr>
                <th scope="row">Dalle 21:46</th>
                <td>Ritardo importante</td>
                <td>3 €</td>
              </tr>
            </tbody>
          </table>
          <div className={css.note}>
            <p>
              AVVISO DI RITARDO ENTRO LE 18:30: (almeno 3 ore prima) multa
              azzerata, qualunque sia il ritardo.
            </p>
            <p>
              AVVISO DI RITARDO DOPO LE 18:30: -1 € sulla multa. NESSUN AVVISO:
              quota intera.
            </p>
          </div>
          <h4>
            PASTE / SOTTO RETE<b>3 €</b>
          </h4>
          <p>
            Battuta, attacco o gesto tecnico offensivo sotto rete: il singolo
            atleta porta qualcosa da mangiare dopo l’allenamento (molto easy)
            oppure versa 3 € nel salvadanaio.
          </p>
          <h4>
            IL FENOMENO<b>0,50 €</b>
          </h4>
          <p>
            Dice «Facile!» oppure sbeffeggia l’avversario, poi sbaglia: paga 50
            centesimi.
          </p>
          <h3>
            <span>02</span>BONUS DA CONQUISTARE
          </h3>
          <p>
            Si assegnano a fine allenamento e valgono PER L’ALLENAMENTO
            SUCCESSIVO.
          </p>
          <div className={css.duo}>
            <div>
              <h4>
                EROE<b>-50%</b>
              </h4>
              <p>
                Votato per l’azione più spettacolare. Nell’allenamento
                successivo paga metà di ogni multa, anche per più malus e per le
                sfide.
              </p>
            </div>
            <div>
              <h4>
                MVP<b>0 €</b>
              </h4>
              <p>
                Votato come miglior giocatore. Nell’allenamento successivo è
                esente da ogni multa, comprese le sfide.
              </p>
            </div>
          </div>
          <em>
            * Cercate di non far vincere sempre Leo Caracci. I bonus valgono
            anche sulle scommesse.
          </em>
          <p>
            Negli esercizi a punteggio, gli atleti hanno la precedenza nel
            proporre le sfide agli avversari.
          </p>
          <div className={css.scores}>
            <div>
              <strong>VINCE</strong>
              <b>NON PAGA</b>
            </div>
            <div>
              <strong>PERDE</strong>
              <b>0,50 € A TESTA</b>
            </div>
          </div>
          <p>
            LASCIA O RADDOPPIA: il mister può proporre il raddoppio. La squadra
            perdente può accettare o rifiutare; se accetta e perde nuovamente,
            paga 1 € a testa; se vince non paga niente e nessuno paga.
          </p>
        </div>
      </>
    ),
  },
  {
    title: "MULTE DELL’ALLENATORE",
    content: (
      <>
        <div className={css.cover}>
          <div>TUTTI PAGANO. ANCHE IL MISTER.</div>
          <h2>MULTE DELL’ALLENATORE</h2>
          <p>Anche il coach contribuisce alla cassa comune.</p>
        </div>
        <div className={css.copy}>
          <h3>
            <span>03</span>MULTE DELL’ALLENATORE
          </h3>
          <h4>
            «U PACCHIU»<b>1 €</b>
          </h4>
          <p>
            Se non pronuncia la celebre espressione almeno una volta durante
            l’allenamento, paga 1 euro.
          </p>
          <h4>
            SFIDA «VOI CONTRO DI ME»<b>3 €</b>
          </h4>
          <p>
            Se il mister lancia una sfida e perde, paga 3 €. Se gli atleti
            accettano e perdono, versano 0,50 € ciascuno.
          </p>
          <h4>
            PARADISE: ACE SUBITO<b>1 €</b>
          </h4>
          <p>
            Quando partecipa al Paradise, il mister versa 1 € per ogni ace
            subito.
          </p>
          <h4>
            MAESTRO DI TECNICA… FORSE<b>1 €</b>
          </h4>
          <p>
            Durante una dimostrazione tecnica sbaglia clamorosamente il gesto
            che dovrebbe insegnare, paga 1 euro.
          </p>
          <h3>
            <span>04</span>LA CASSA COMUNE
          </h3>
          <h4>SALVADANAIO MASTERBALL</h4>
          <p>
            Il mister acquista e custodisce il salvadanaio. Si paga solo in
            contanti: niente carte, niente bonifici. Solo alla vecchia maniera!
          </p>
          <div className={css.note}>
            <p>
              MANCATO PAGAMENTO: ogni settimana trascorsa senza saldare la multa
              comporta +1 € sull’importo dovuto.
            </p>
          </div>
          <div className={css.motto}>SI GIOCA. SI RIDE. SI PAGA.</div>
        </div>
      </>
    ),
  },
  {
    title: "INFORMAZIONI AGGIUNTIVE",
    content: (
      <>
        <div className={css.cover}>
          <div>MASTERBALL / GRUPPO INTERMEDIO MASCHILE</div>
          <h2>INFORMAZIONI AGGIUNTIVE</h2>
          <p>POST SCRIPTUM</p>
        </div>
        <div className={css.copy}>
          <h3>
            <span>01</span>IL PAGLIACCIO
          </h3>
          <p>
            Se un atleta si presenta con un outfit poco consono (inguardabile),
            il giudizio finale dipende da come si allena.
          </p>
          <div className={css.duo}>
            <div>
              <strong>SE SI ALLENA BENE</strong>
              <p>
                «L’abito non fa il monaco». Ottiene 1 VITA: nell’allenamento
                successivo è esente da una sola multa.
              </p>
            </div>
            <div>
              <strong>SE SI ALLENA MALE</strong>
              <p>
                «Scarpe e cappello fan l’uomo bello» (ma in questo caso, manco
                più di tanto). Paga 2 € nel salvadanaio.
              </p>
            </div>
          </div>
          <div className={css.note}>
            <p>
              La valutazione del Pagliaccio spetta esclusivamente al mister. Se
              l’allenamento è quasi sufficiente, decide se premiare con 1 VITA o
              dichiarare pareggio: nessun bonus e nessuna multa.
            </p>
          </div>
          <h3>
            <span>02</span>VOTAZIONI EROE & MVP
          </h3>
          <p>
            Nelle votazioni di Eroe e MVP il mister si astiene e interviene solo
            in caso di pareggio.
          </p>
          <h3>
            <span>03</span>JOLLY SETTIMANALE
          </h3>
          <p>
            Un solo jolly a settimana per persona, valido per ritardo O assenza
            (non uno per ciascuno). Dal secondo episodio si paga la quota
            intera.
          </p>
          <h3>
            <span>04</span>ASSENZE DOPO CONFERMA
          </h3>
          <p>
            Se hai confermato la presenza nel sondaggio e poi non vieni, con
            jolly disponibile:
          </p>
          <div className={css.scores}>
            <div>
              <strong>AVVISO ENTRO 18:30</strong>
              <b>0 €</b>
            </div>
            <div>
              <strong>AVVISO DOPO 18:30</strong>
              <b>1 €</b>
            </div>
            <div>
              <strong>NESSUN AVVISO</strong>
              <b>3 €</b>
            </div>
          </div>
          <p>
            Assente già nel sondaggio: 0 € e jolly intatto. Senza jolly: 3 €
            dopo aver confermato.
          </p>
          <h3>
            <span>05</span>KING & SHIT
          </h3>
          <p>
            I due giocatori che avranno versato meno soldi di tutti (KING) e più
            soldi di tutti (SHIT) decideranno insieme dove andare a mangiare,
            utilizzando il patrimonio raccolto nel salvadanaio.
          </p>
        </div>
      </>
    ),
  },
  {
    title: "PREMIO FEDELTÀ",
    content: (
      <>
        <div className={css.cover}>
          <div>MASTERBALL / GRUPPO INTERMEDIO MASCHILE</div>
          <h2>PREMIO FEDELTÀ</h2>
          <strong>LA STRADA VERSO L’IMMUNITÀ</strong>
          <p>La costanza si premia, un allenamento alla volta.</p>
        </div>
        <div className={css.copy}>
          <h3>
            <span>06</span>SERIE DI ALLENAMENTI
          </h3>
          <p>
            Tre traguardi da conquistare senza saltare nessun allenamento. Il
            premio è utilizzabile solo nel giorno in cui completi il traguardo.
          </p>
          <div className={css.track}>
            <span>1°</span>
            <span>2°</span>
            <span>3°</span>
            <span>4°</span>
            <span>5°</span>
            <span>6°</span>
            <span>7°</span>
            <span>8°</span>
            <span>9°</span>
            <span>10°</span>
            <span>11°</span>
            <span>12°</span>
          </div>
          <div className={css.milestone}>
            <strong>4° ALLENAMENTO</strong>
            <h4>
              VITA<b>1 € DI CREDITO</b>
            </h4>
            <p>
              Al 4° allenamento consecutivo hai 1 € di credito complessivo per
              coprire più multe, anche parzialmente. Il credito vale solo
              durante questo allenamento.
            </p>
          </div>
          <div className={css.milestone}>
            <strong>8° ALLENAMENTO</strong>
            <h4>
              SUPER VITA<b>3 € DI CREDITO</b>
            </h4>
            <p>
              All’8° allenamento consecutivo hai 3 € di credito complessivo per
              coprire più multe, anche parzialmente. Il credito vale solo
              durante questo allenamento.
            </p>
          </div>
          <div className={css.milestone}>
            <strong>12° ALLENAMENTO</strong>
            <h4>
              IMMUNITÀ<b>100% ESENTE</b>
            </h4>
            <p>
              Al 12° allenamento consecutivo non paghi nessuna multa personale
              in quella sessione, senza limiti di importo. Al termine, la
              progressione riparte da capo.
            </p>
          </div>
          <div className={css.note}>
            <strong>REGOLE FONDAMENTALI</strong>
            <p>
              Bonus valido solo al 4°, 8° o 12° allenamento: si attiva e si
              utilizza esclusivamente in quella sessione, non in quella
              successiva.
            </p>
            <p>
              VITA e SUPER VITA: il credito è scalabile su più multe;
              l’eventuale residuo scade a fine allenamento.
            </p>
            <p>
              Qualsiasi assenza interrompe la serie (anche se giustificata).
              Dopo il 12° allenamento, il conteggio riparte dal 1°.
            </p>
          </div>
        </div>
      </>
    ),
  },
];
export function Rulebook() {
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [page, go] = useState(0);
  function turn(i: number) {
    go(i);
    sheet.current?.scrollTo(0, 0);
  }
  return (
    <>
      <button
        className={css.open}
        onClick={() => {
          dialog.current?.showModal();
          turn(0);
        }}
      >
        <BookOpen size={18} />
        Leggi regolamento
        <ChevronRight size={16} />
      </button>
      <dialog
        className={css.book}
        ref={dialog}
        aria-label="Regolamento Masterball"
      >
        <div className={css.bar}>
          <select
            aria-label="Vai alla pagina"
            value={page}
            onChange={(e) => turn(Number(e.target.value))}
          >
            {chapters.map(({ title }, i) => (
              <option key={title} value={i}>
                {i + 1}. {title}
              </option>
            ))}
          </select>
          <button
            aria-label="Chiudi regolamento"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className={css.sheet} ref={sheet} tabIndex={0}>
          {chapters[page].content}
        </div>
        <div className={css.bar}>
          <button
            disabled={!page}
            aria-label="Pagina precedente"
            onClick={() => turn(page - 1)}
          >
            <ChevronLeft />
          </button>
          <span aria-live="polite">
            MASTERBALL / INTERMEDIO MASCHILE{" "}
            <b>
              {page + 1} / {chapters.length}
            </b>
          </span>
          <button
            disabled={page === chapters.length - 1}
            aria-label="Pagina successiva"
            onClick={() => turn(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </dialog>
    </>
  );
}
