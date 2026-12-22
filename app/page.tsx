"use client";
import { useEffect, useState, useRef } from "react";
import {
  ChartNoAxesColumn,
  House,
  CalendarDays,
  PiggyBank,
  Trophy,
  UserRound,
  Bell,
  Settings2,
  ArrowRight,
  LockKeyhole,
  Volleyball,
  Crown,
  Shield,
  Star,
  Zap,
} from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import {
  loyaltyNotices,
  board,
  money,
  when,
  type Season,
  type Account,
} from "../domain";
import {
  Form,
  Field,
  DateField,
  Name,
  Ledger,
  Stats,
  Summary,
  str,
  date,
  type Cmd,
  type Data,
  type Act,
} from "./ui";
import { Practice } from "./practice";
import { PlayerStats } from "./streaks";
import { Recap } from "./recap";
import { Live } from "./live";
import { Admin } from "./admin";
const tabs = ["Home", "Sessioni", "Cassa", "Ranking", "Stats", "Profilo"],
  icons = [
    House,
    CalendarDays,
    PiggyBank,
    Trophy,
    ChartNoAxesColumn,
    UserRound,
  ];
function parseMoney(v: string) {
  if (!/^\d{1,8}([.,]\d{1,2})?$/.test(v)) return 0;
  const [whole, part = ""] = v.split(/[.,]/);
  return Number(whole) * 100 + Number(part.padEnd(2, "0"));
}
function Brand() {
  return (
    <img src="/mastercess.webp" alt="MasterCess" width="108" height="72" />
  );
}
function Notes() {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className="notesLink"
        onClick={() => ref.current?.showModal()}
      >
        Cookie e note d’uso
      </button>
      <dialog className="notes" ref={ref} aria-labelledby="notes-title">
        <form method="dialog">
          <button>Chiudi</button>
        </form>
        <h2 id="notes-title">Cookie e note d’uso</h2>
        <h3>Accesso dal dispositivo</h3>
        <p>
          MasterCess usa il cookie tecnico <code>mc</code> per riconoscere la
          tua sessione. Contiene un identificativo casuale e dura 90 giorni. Se
          usi l’app dopo almeno 24 ore dall’emissione, la sessione si rinnova
          per altri 90 giorni.
        </p>
        <p>
          Per rimuoverlo scegli Esci nel Profilo o cancella i dati del sito nel
          browser. Se blocchi i cookie, non potrai mantenere l’accesso. L’app
          non usa cookie pubblicitari o di profilazione.
        </p>
        <h3>Dentro la squadra</h3>
        <p>
          Profili, presenze, premi, classifiche e movimenti di cassa sono
          condivisi nel gruppo secondo i permessi di ciascuno. Tieni privati PIN
          e codici di attivazione. Prima di inoltrare foto o resoconti fuori dal
          gruppo, chiedi il permesso alle persone coinvolte.
        </p>
        <h3>Premi e cassa</h3>
        <p>
          Riconoscimenti e penitenze fanno parte del gioco e vanno usati nel
          rispetto di tutti. La cassa registra gli importi comunicati dalla
          squadra. L’app non trasferisce denaro né emette ricevute fiscali.
        </p>
        <p>
          Per correggere una registrazione o chiedere informazioni sui tuoi
          dati, contatta in privato un amministratore della squadra.
        </p>
        <p>
          MasterCess è un progetto indipendente del gruppo. La presenza del
          marchio Wilson sul pallone non indica una sponsorizzazione.
        </p>
      </dialog>
    </>
  );
}
async function api(b: Record<string, unknown>, file?: File) {
  const form = new FormData();
  if (file) {
    form.set("cmd", JSON.stringify(b));
    form.set("file", file);
  }
  const res = await fetch("/api", {
    method: "POST",
    body: file ? form : JSON.stringify(b),
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(Error(data.error), { status: res.status });
  return data;
}
function ShareInvite({ code }: { code: string }) {
  const [status, setStatus] = useState("");
  const link = location.origin + "/#invito=" + code;
  const message =
    "Attiva il tuo account MasterCess e scegli il PIN. Link personale valido 48 ore dalla creazione. Non inoltrarlo. " +
    link;
  return (
    <>
      <h3>Invito personale · 48 ore</h3>
      <p>Invialo solo al destinatario. Copialo prima di chiudere.</p>
      <input
        aria-label="Link di invito"
        readOnly
        value={link}
        onFocus={(e) => e.currentTarget.select()}
      />
      <button
        className="primary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            setStatus("Link copiato");
          } catch {
            setStatus("Seleziona il link e copialo manualmente.");
          }
        }}
      >
        Copia link di invito
      </button>
      <button
        onClick={() =>
          window.open(
            "https://wa.me/?text=" + encodeURIComponent(message),
            "_blank",
            "noopener,noreferrer",
          )
        }
      >
        Invia su WhatsApp
      </button>
      <p role="status">{status}</p>
      <details>
        <summary>Codice privato · 48 ore</summary>
        <pre>{code}</pre>
      </details>
    </>
  );
}

function Login({ login }: { login: (b: Record<string, unknown>) => void }) {
  const [initialCode] = useState(
    () => window.location.hash.match(/^#invito=([a-f0-9]{64})$/)?.[1] ?? "",
  );
  useEffect(() => {
    if (initialCode)
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
  }, [initialCode]);
  const [activate, toggle] = useState(Boolean(initialCode)),
    [show, reveal] = useState(false);
  return (
    <main className="cover">
      <div className="poster">
        <div className="mast">
          <Volleyball /> MASTERBALL <span>BEACH VOLLEY</span>
        </div>
        <Brand />

        <div className="slogan">
          Si gioca. Si ride.
          <br />
          <em>Si paga!</em>
        </div>
      </div>
      <div className="login">
        <div className="tag">
          <LockKeyhole size={15} /> AREA RISERVATA
        </div>
        <h1>{activate ? "Primo accesso" : "In campo!"}</h1>
        <p>
          {activate
            ? "Usa il codice ricevuto dal mister o dall’amministratore."
            : "Entra con il tuo nome e il PIN personale."}
        </p>
        <form
          key={String(activate)}
          onSubmit={(e) => {
            e.preventDefault();
            login({
              ...Object.fromEntries(new FormData(e.currentTarget)),
              action: activate ? "activate" : "login",
            });
          }}
        >
          <Field
            label={activate ? "Codice di attivazione" : "Nome"}
            k={activate ? "code" : "name"}
            value={activate ? initialCode : undefined}
          />
          <label>
            PIN {activate ? "· 4–8 cifre" : ""}
            <span className="pin">
              <input
                type={show ? "text" : "password"}
                inputMode="numeric"
                name="pin"
                pattern="[0-9]{4,8}"
                autoComplete={activate ? "new-password" : "current-password"}
                required
              />
              <button type="button" onClick={() => reveal(!show)}>
                {show ? "Nascondi" : "Mostra"}
              </button>
            </span>
          </label>
          {activate && (
            <label>
              Conferma PIN
              <input
                type="password"
                inputMode="numeric"
                name="confirm"
                required
              />
            </label>
          )}
          <button className="primary wide">
            {activate ? "Attiva account" : "Entra"} <ArrowRight />
          </button>
        </form>
        <button className="link" onClick={() => toggle(!activate)}>
          {activate ? "Torna al login" : "Primo accesso? Attiva account"}
        </button>
        <footer>
          MASTERBALL / INTERMEDIO MASCHILE
          <br />
          <Notes />
        </footer>
      </div>
    </main>
  );
}
export default function App() {
  const [d, set] = useState<Data>(),
    [loading, load] = useState(true),
    [busy, wait] = useState(false),
    [offline, off] = useState(false),
    [msg, say] = useState(""),
    [page, go] = useState("Home"),
    [game, open] = useState(""),
    [filter, choose] = useState(""),
    [metric, rank] = useState("KING & SHIT"),
    [code, invite] = useState(""),
    [preview, show] = useState<{ s: Season; cmd: Cmd }>();
  const [reward, celebrate] = useState(""),
    lock = useRef(false),
    [now, tick] = useState(Date.now);
  function nav(x: string, id = "") {
    const h = d?.s?.games.find((y) => y.id === id);
    if (h?.state === "Chiusa" && (h.mvp === d?.me.id || h.hero === d?.me.id)) {
      celebrate(
        [
          h.hero === d?.me.id ? "⚡ Eroe" : "",
          h.mvp === d?.me.id ? "★ MVP" : "",
        ].join(" "),
      );
      sound();
      setTimeout(() => celebrate(""), 2400);
    }
    go(x);
    open(id);
    show(undefined);
    say("");
    window.scrollTo(0, 0);
  }
  async function read(season?: string, audit = false) {
    set(await api({ action: "read", season, audit }));
  }
  async function run(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    say("");
    try {
      await fn();
    } catch (err) {
      if (err instanceof Error) {
        if ("status" in err && err.status === 401) {
          set(undefined);
          show(undefined);
          invite("");
          open("");
          go("Home");
          if (err.message === "Accesso richiesto") return;
        }
        say(
          err.message === "Failed to fetch"
            ? "Connessione assente. Ricarica per verificare lo stato."
            : err.message,
        );
      }
    } finally {
      lock.current = false;
      wait(false);
      load(false);
    }
  }
  useEffect(() => {
    const update = () => off(!navigator.onLine);
    update();
    window.addEventListener("offline", update);
    window.addEventListener("online", update);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js");
    queueMicrotask(() => void run(() => read()));
    const timer = setInterval(() => tick(Date.now()), 60000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("offline", update);
      window.removeEventListener("online", update);
    };
  }, []);
  const s = d?.s,
    me = d?.me,
    manager = me?.admin || me?.coach,
    can = manager && !s?.final;
  const viewer = me?.id,
    archived = !!s?.final;
  useEffect(() => {
    if (
      !viewer ||
      !["Home", "Stats", "Ranking", "Notifiche", "Profilo"].includes(page) ||
      archived
    )
      return;
    let cancelled = false;
    const refresh = async () => {
      if (document.hidden || !navigator.onLine || lock.current) return;
      try {
        const fresh: Data = await api({ action: "read" });
        if (!cancelled && !lock.current)
          set((old) =>
            old && old.me.id === fresh.me.id && old.version <= fresh.version
              ? fresh
              : old,
          );
      } catch (e) {
        if (
          !cancelled &&
          e instanceof Error &&
          "status" in e &&
          e.status === 401
        )
          set(undefined);
      }
    };
    const timer = setInterval(refresh, 45000);
    window.addEventListener("focus", refresh);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [viewer, page, archived]);
  const list = d?.accounts || [],
    mine = list.find((a) => a.uid === me?.id),
    games = s ? [...s.games].sort((a, b) => a.t - b.t) : [],
    g = games.find((x) => x.id === game),
    next =
      games.find((x) => x.state === "Live") ||
      games.find((x) => x.state === "Prevista");
  const opened = games.filter((h) => h.state === "Chiusa");
  const lastGame = opened.at(-1),
    due = games.filter((h) => h.state === "Prevista" || h.state === "Live");
  const notices =
    mine?.entries
      .filter(
        (e) =>
          e.net > 0 &&
          e.game &&
          e.code !== "EXTRA" &&
          !games.find((h) => h.id === e.game)?.history,
      )
      .reverse() || [];
  const inbox = [
    ...notices,
    ...(s && mine ? loyaltyNotices(s, mine) : []),
  ].sort((a, b) => b.t - a.t);
  const unread = inbox.filter((e) => d?.seen[e.id] !== e.net);
  const sound = () => {
    if (d?.sound) {
      const ctx = new AudioContext(),
        o = ctx.createOscillator(),
        v = ctx.createGain();
      v.gain.value = 0.05;
      o.connect(v);
      v.connect(ctx.destination);
      o.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
      o.start();
      o.stop(ctx.currentTime + 0.2);
      o.onended = () => ctx.close();
    }
  };
  const act: Act = (cmd, preview = false) =>
    run(async () => {
      const { file, ...rest } = cmd;
      const result = await api(
        {
          ...rest,
          preview,
          season: s?.id,
          version: d?.version,
          request: crypto.randomUUID(),
        },
        file,
      );
      if (result.preview) {
        show({ s: result.preview, cmd });
        window.scrollTo(0, 0);
        return;
      }
      show(undefined);
      if (result.code) {
        invite(result.code);
        window.scrollTo(0, 0);
      } else if (cmd.action === "revoke" || cmd.action === "edit") invite("");
      if (cmd.action === "logout") {
        set(undefined);
        invite("");
        nav("Home");
        return;
      }
      if (cmd.action === "close") sound();
      await read(
        cmd.action === "finish" ? s?.id : undefined,
        page === "Gestione",
      );
      if (
        cmd.action === "history" ||
        cmd.action === "reconstruct" ||
        cmd.action === "schedule"
      )
        nav("Sessioni");
      say("Operazione completata");
    });
  const total = (k: "cash" | "debt" | "rank" | "food" | "extra") =>
    list.reduce((v, a) => v + a[k], 0) +
    (k === "cash" ? s?.global?.amount || 0 : 0);
  const matured = total("rank") + total("extra");
  const value = (a: Account) =>
    metric === "KING & SHIT"
      ? a.rank
      : a.stats[metric as keyof Account["stats"]];
  const sorted = [...list].sort(
    (a, b) => (value(a) - value(b)) * (metric === "KING & SHIT" ? 1 : -1),
  );
  const position = (a: Account) =>
    sorted.findIndex((x) => value(x) === value(a)) + 1;
  const dashboard = mine && s && (
    <>
      <div className="hero">
        <small>DEBITO PERSONALE</small>
        <h2>{money(mine.debt)}</h2>
        <button onClick={() => nav("Cassa")}>
          Cassa <ArrowRight size={17} />
        </button>
      </div>
      <div className="line">
        <Name m={s.members[mine.uid]} />
        <b>
          #{list.findIndex((x) => x.rank === mine.rank) + 1} ·{" "}
          {money(mine.rank)}
        </b>
      </div>
      <p>
        Versato {money(mine.cash)} · Credito {money(mine.credit)}
      </p>
      {!s.members[mine.uid].coach && (
        <section>
          <h3>
            <Shield /> Fedeltà · {mine.a.streak}/12
          </h3>
          <div className="track">
            {Array.from({ length: 12 }, (_, i) => (
              <span className={mine.a.streak > i ? "lit" : ""} key={i}>
                {i + 1}
              </span>
            ))}
          </div>
          <p>
            Record {mine.a.best} · Cicli {mine.a.cycles} · Prossima soglia{" "}
            {[4, 8, 12].find((n) => n > mine.a.streak)}
          </p>
          <div className="row">
            {mine.a.hero && (
              <b>
                <Zap /> Eroe
              </b>
            )}
            {mine.a.mvp && (
              <b>
                <Star /> MVP
              </b>
            )}
            {mine.a.life && <b>♥ Vita</b>}
          </div>
          <p>
            Jolly{" "}
            {mine.a.next <= now ? "disponibile" : "dal " + when(mine.a.next)}{" "}
            {mine.a.last > 0 && " · Ultimo uso " + when(mine.a.last)}
          </p>
        </section>
      )}
      {notices[0] && (
        <button onClick={() => nav("Sessioni", notices[0].game)}>
          Ultima multa · {notices[0].label} {money(notices[0].net)}
        </button>
      )}
    </>
  );
  return (
    <MotionConfig reducedMotion="user">
      {reward && <div className="victory">{reward}</div>}
      {(msg || offline || busy) && (
        <aside role="status">
          {offline
            ? "Sei offline · scritture sospese"
            : busy
              ? "Attendi…"
              : msg}
          {!busy && !offline && (
            <>
              <button onClick={() => say("")}>OK</button>
              {msg !== "Operazione completata" && (
                <button onClick={() => location.reload()}>Ricarica</button>
              )}
            </>
          )}
        </aside>
      )}
      <fieldset disabled={busy || offline}>
        {loading ? (
          <main>Caricamento…</main>
        ) : !d || !me ? (
          <Login
            login={(b) =>
              run(async () => {
                await api(b);
                await read();
              })
            }
          />
        ) : (
          <>
            <header>
              {d.logo ? (
                <img alt="Masterball" width="56" src={"/api?asset=" + d.logo} />
              ) : (
                <Brand />
              )}
              <div className="row">
                <button
                  aria-label={"Notifiche " + unread.length}
                  onClick={() => nav("Notifiche")}
                >
                  <Bell />
                  {unread.length || ""}
                </button>
                {manager && (
                  <button
                    aria-label="Gestione"
                    onClick={() => {
                      nav("Gestione");
                      void run(() => read(s?.id, true));
                    }}
                  >
                    <Settings2 />
                  </button>
                )}
              </div>
            </header>
            <main className="app">
              {code && (
                <section>
                  <ShareInvite key={code} code={code} />
                  <button onClick={() => invite("")}>
                    Ho consegnato il codice
                  </button>
                </section>
              )}
              {d.seasons.length > 0 && (
                <select
                  className="season"
                  aria-label="Stagione"
                  value={s?.id || ""}
                  onChange={(e) => {
                    const id = e.target.value;
                    nav("Home");
                    void run(() => read(id || undefined));
                  }}
                >
                  {!d.seasons.some((x) => !x.closed) && (
                    <option value="">Nessuna stagione aperta</option>
                  )}
                  {d.seasons.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                      {x.closed ? " · Archivio" : ""}
                    </option>
                  ))}
                </select>
              )}
              <motion.div
                key={page + game}
                initial={{ y: 8 }}
                animate={{ y: 0 }}
              >
                <h1>
                  {preview
                    ? "Anteprima"
                    : page === "Home"
                      ? "Ciao, " + me.name + "!"
                      : page === "Stats"
                        ? "Stats giocatori"
                        : page}
                </h1>
                {preview && (
                  <>
                    <p>
                      Verifica i dati prima della conferma. Importi in euro.
                    </p>
                    {preview.cmd.action === "global" && (
                      <p>
                        Cassa senza dettaglio{" "}
                        {money(preview.s.global?.amount || 0)} ·{" "}
                        {preview.cmd.reason}
                      </p>
                    )}
                    {preview.cmd.action === "history" && (
                      <p>Ricostruzione del {when(Number(preview.cmd.data))}</p>
                    )}
                    {preview.s.final && (
                      <p>
                        KING{" "}
                        {preview.s.members[preview.s.final.king]?.name || "—"} ·
                        SHIT{" "}
                        {preview.s.members[preview.s.final.shit]?.name || "—"} ·{" "}
                        {preview.s.final.dinner}
                      </p>
                    )}

                    {preview.s.games
                      .filter(
                        (h) =>
                          h.id === preview.cmd.game ||
                          (preview.cmd.action === "reconstruct" &&
                            !games.some((x) => x.id === h.id)),
                      )
                      .map((h) => (
                        <Summary
                          key={h.id}
                          s={preview.s}
                          g={h}
                          list={board(preview.s)}
                        />
                      ))}
                    {board(preview.s).map((a) => (
                      <article key={a.uid}>
                        <Name m={preview.s.members[a.uid]} />
                        <p>
                          Debito{" "}
                          {money(list.find((x) => x.uid === a.uid)?.debt || 0)}{" "}
                          → {money(a.debt)} · Cash {money(a.cash)} · Credito{" "}
                          {money(a.credit)} · Ranking {money(a.rank)} ·
                          Maggiorazioni {money(a.extra)} · Serie {a.a.streak} ·
                          Jolly {a.a.next ? when(a.a.next) : "disponibile"}
                        </p>
                      </article>
                    ))}
                    <button onClick={() => show(undefined)}>Indietro</button>
                    <button
                      className="primary"
                      onClick={() => act(preview.cmd)}
                    >
                      Conferma operazione
                    </button>
                  </>
                )}
                <div hidden={!!preview}>
                  {!s && (
                    <p>
                      Nessuna stagione aperta.{" "}
                      {me.admin && page !== "Gestione" && (
                        <button onClick={() => nav("Gestione")}>
                          Crea stagione
                        </button>
                      )}
                    </p>
                  )}
                  {s?.final && (
                    <p>
                      KING {s.members[s.final.king]?.name || "—"} · SHIT{" "}
                      {s.members[s.final.shit]?.name || "—"} · {s.final.dinner}
                    </p>
                  )}
                  {["Home", "Gestione"].includes(page) && next && (
                    <button
                      className="wide line"
                      onClick={() => nav("Sessioni", next.id)}
                    >
                      <CalendarDays />
                      {when(next.t)} · {next.state}
                      <ArrowRight />
                    </button>
                  )}
                  {page === "Home" && (
                    <div className="homegrid">
                      <div>{dashboard}</div>
                      <div>
                        {lastGame && (
                          <section>
                            <h3>Ultimo allenamento</h3>
                            <button
                              onClick={() => nav("Sessioni", lastGame.id)}
                            >
                              {when(lastGame.t)} →
                            </button>
                            <p>
                              ⚡{" "}
                              {s?.members[lastGame.hero]?.name || "Nessun Eroe"}{" "}
                              · ★{" "}
                              {s?.members[lastGame.mvp]?.name || "Nessun MVP"}
                            </p>
                          </section>
                        )}
                        {s && (
                          <section>
                            <h3>La cena del gruppo</h3>
                            <p>
                              Raccolti {money(total("cash"))} · Mancano{" "}
                              {money(total("debt"))}
                            </p>
                            <button onClick={() => nav("Ranking")}>
                              Guarda la classifica
                            </button>
                          </section>
                        )}
                      </div>
                    </div>
                  )}
                  {can &&
                    s &&
                    (page === "Gestione" || (page === "Sessioni" && !g)) && (
                      <>
                        <button
                          className="primary"
                          onClick={() => nav("Sessione test")}
                        >
                          Sessione test
                        </button>
                      </>
                    )}
                  {page === "Sessione test" && can && s && (
                    <Practice d={d} exit={() => nav("Sessioni")} />
                  )}
                  {page === "Gestione" && s && !s.final && (
                    <>
                      <h3>Da completare</h3>
                      {due
                        .filter((h) => h.state === "Live" || h === next)
                        .map((h) => (
                          <button
                            key={h.id}
                            className="wide line"
                            onClick={() => nav("Sessioni", h.id)}
                          >
                            {when(h.t)} ·{" "}
                            {
                              Object.values(h.rows).filter(
                                (x) => x.status === "In attesa",
                              ).length
                            }{" "}
                            in attesa
                          </button>
                        ))}
                    </>
                  )}
                  {page === "Gestione" && manager && (
                    <>
                      <button onClick={() => nav("Cassa")}>
                        Da riscuotere {money(total("debt"))}
                      </button>
                      <Admin key={d.version} d={d} act={act} />
                    </>
                  )}
                  {page === "Sessioni" &&
                    s &&
                    (g ? (
                      <>
                        <button onClick={() => open("")}>← Calendario</button>
                        <h3>
                          {when(g.t)} · {g.state}
                        </h3>
                        <p>{g.reason}</p>
                        {g.state === "Chiusa" && (
                          <>
                            {manager && <Recap g={g} s={s} list={list} />}
                            <Summary g={g} s={s} list={list} />
                          </>
                        )}
                        {can && g.state !== "Annullata" && (
                          <>
                            {g.state === "Prevista" && (
                              <>
                                <button
                                  className="primary"
                                  onClick={() => act({ action: "start", game })}
                                >
                                  Avvia sessione
                                </button>
                                <details>
                                  <summary>Riprogramma</summary>
                                  <Form
                                    label="Sposta"
                                    submit={(f) =>
                                      act({
                                        action: "move",
                                        game,
                                        data: date(f, "t"),
                                      })
                                    }
                                  >
                                    <DateField
                                      label="Nuova data"
                                      k="t"
                                      t={g.t}
                                    />
                                  </Form>
                                </details>
                              </>
                            )}
                            {g.state !== "Chiusa" && (
                              <button
                                onClick={() => {
                                  const reason = prompt("Motivo annullamento");
                                  if (reason)
                                    act({ action: "cancel", game, reason });
                                }}
                              >
                                Annulla sessione
                              </button>
                            )}
                            <details open={g.state !== "Chiusa"}>
                              <summary>
                                {g.state === "Chiusa"
                                  ? "Correggi errore materiale"
                                  : "Gestisci allenamento"}
                              </summary>
                              <Live
                                key={g.id + d.version}
                                g={g}
                                d={d}
                                act={act}
                                list={list}
                              />
                            </details>
                          </>
                        )}
                      </>
                    ) : (
                      <>
                        {can && (
                          <details>
                            <summary>+ Allenamento</summary>
                            <Form
                              label="Programma"
                              submit={(f) =>
                                act({ action: "schedule", data: date(f, "t") })
                              }
                            >
                              <DateField label="Inizio" k="t" />
                            </Form>
                          </details>
                        )}
                        <select
                          aria-label="Stato"
                          value={filter}
                          onChange={(e) => choose(e.target.value)}
                        >
                          <option value="">Tutti gli stati</option>
                          {["Prevista", "Live", "Chiusa", "Annullata"].map(
                            (x) => (
                              <option key={x}>{x}</option>
                            ),
                          )}
                        </select>
                        {!games.length && <p>Calendario vuoto.</p>}
                        {games
                          .filter((h) => !filter || h.state === filter)
                          .map((h) => (
                            <button
                              className="line wide"
                              key={h.id}
                              onClick={() => open(h.id)}
                            >
                              {when(h.t)}
                              <b>{h.state}</b>
                            </button>
                          ))}
                      </>
                    ))}
                  {page === "Cassa" && s && (
                    <>
                      <div className="hero">
                        <small>SALVADANAIO · CONTANTI</small>
                        <h2>{money(total("cash"))}</h2>
                        <strong>
                          {matured
                            ? Math.round((total("cash") / matured) * 100) + "%"
                            : "—"}{" "}
                          riscosso
                        </strong>
                      </div>
                      <h3>Da riscuotere {money(total("debt"))}</h3>
                      {s.global && (
                        <p>
                          Cash senza dettaglio {money(s.global.amount)} ·{" "}
                          {s.global.note}
                        </p>
                      )}
                      <p>
                        Multe nette {money(total("rank") + total("food"))} ·
                        Maggiorazioni {money(total("extra"))} · Cibo{" "}
                        {money(total("food"))}
                      </p>
                      {list.map((a) => (
                        <details key={a.uid}>
                          <summary>
                            <Name m={s.members[a.uid]} /> · Deve {money(a.debt)}{" "}
                            · Versato {money(a.cash)}
                          </summary>
                          {s.open[a.uid] && (
                            <p>
                              Saldo di apertura al {when(s.open[a.uid].cut)} ·
                              Cash {money(s.open[a.uid].cash)} · Debito{" "}
                              {money(s.open[a.uid].debt)}
                            </p>
                          )}
                          <p>
                            Credito {money(a.credit)} · Maggiorazioni{" "}
                            {money(a.extra)} · Cibo {money(a.food)}
                          </p>
                          <Ledger
                            a={a}
                            s={s}
                            act={can ? act : undefined}
                            d={d}
                          />
                          {can && a.debt > 0 && (
                            <Form
                              label="Salda tutto"
                              submit={(f) =>
                                act(
                                  {
                                    action: "cash",
                                    uid: a.uid,
                                    data: {
                                      amount: parseMoney(str(f, "amount")),
                                      t: date(f, "t") || Date.now(),
                                    },
                                  },
                                  true,
                                )
                              }
                            >
                              <Field
                                k="amount"
                                label="Contanti ricevuti (€)"
                                value={(a.debt / 100).toFixed(2)}
                              />
                              <DateField
                                label="Data effettiva · vuoto per adesso"
                                k="t"
                                optional
                              />
                            </Form>
                          )}
                          {s.payments
                            .filter((p) => p.uid === a.uid)
                            .map((p) => (
                              <article key={p.id}>
                                {when(p.t)} · {money(p.amount)} ·{" "}
                                {d.members.find((m) => m.id === p.by)?.name}
                                <p>
                                  Rettificato{" "}
                                  {money(
                                    p.amount +
                                      p.changes.reduce(
                                        (n, x) => n + x.delta,
                                        0,
                                      ),
                                  )}
                                </p>
                                {can && (
                                  <button
                                    onClick={() => {
                                      const delta = Number(
                                        prompt(
                                          "Differenza in centesimi con segno",
                                        ),
                                      );
                                      const reason = prompt(
                                        "Motivo errore materiale",
                                      );
                                      if (delta && reason)
                                        act(
                                          {
                                            action: "adjust",
                                            uid: a.uid,
                                            data: { id: p.id, delta },
                                            reason,
                                          },
                                          true,
                                        );
                                    }}
                                  >
                                    Rettifica
                                  </button>
                                )}
                              </article>
                            ))}
                        </details>
                      ))}
                    </>
                  )}
                  {page === "Ranking" && s && (
                    <>
                      <div className="grid2 trophies">
                        {["KING", "SHIT"].map((k, i) => (
                          <section key={k}>
                            {i ? (
                              <svg width="48" height="48" viewBox="0 0 48 48">
                                <path
                                  fill="currentColor"
                                  d="M7 43Q-1 35 9 30Q4 22 15 19Q11 14 21 11L19 3Q36 7 33 18Q44 21 39 30Q50 36 41 43Z"
                                />
                                <path
                                  stroke="black"
                                  strokeWidth="4"
                                  d="M16 28l5 2m6 0 5-2"
                                />
                              </svg>
                            ) : (
                              <Crown size={48} />
                            )}
                            <h2>{k}</h2>
                            <p>
                              {i ? "Lo sponsor della cena" : "Il più virtuoso"}
                            </p>
                            {list.length > 1 &&
                              list
                                .filter(
                                  (a) =>
                                    a.rank ===
                                    (i ? list.at(-1) : list[0])?.rank,
                                )
                                .map((a) => (
                                  <strong key={a.uid}>
                                    {s.members[a.uid].name} ·{" "}
                                    {money(a.rank)}{" "}
                                  </strong>
                                ))}
                          </section>
                        ))}
                      </div>
                      <p>
                        Pari merito a parità di valore. KING e SHIT sommano le
                        multe nette escluse maggiorazioni e cibo. Fedeltà misura
                        il record di presenze consecutive nel ciclo.
                      </p>
                      <details>
                        <summary>Statistiche di gruppo</summary>
                        {Object.keys(list[0]?.stats || {}).map((k) => (
                          <p key={k}>
                            {k} ·{" "}
                            {k === "Fedeltà"
                              ? Math.max(...list.map((a) => a.a.best))
                              : list.reduce(
                                  (v, a) =>
                                    v + a.stats[k as keyof Account["stats"]],
                                  0,
                                )}
                          </p>
                        ))}
                      </details>
                      <select
                        aria-label="Classifica"
                        value={metric}
                        onChange={(e) => rank(e.target.value)}
                      >
                        {[
                          "KING & SHIT",
                          ...Object.keys(list[0]?.stats || {}),
                        ].map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </select>
                      {sorted.map((a) => (
                        <details key={a.uid}>
                          <summary>
                            #{position(a)} <Name m={s.members[a.uid]} /> ·{" "}
                            {metric === "KING & SHIT"
                              ? money(a.rank)
                              : value(a)}
                          </summary>
                          <Stats a={a} s={s} />
                        </details>
                      ))}
                    </>
                  )}
                  {page === "Stats" && s && <PlayerStats d={d} now={now} />}
                  {page === "Profilo" && (
                    <>
                      <Name m={me} />
                      <Notes />
                      <button
                        onClick={() =>
                          act({
                            action: "prefs",
                            data: null,
                            ...{ sound: !d.sound, seen: d.seen },
                          })
                        }
                      >
                        Audio {d.sound ? "attivo" : "spento"}
                      </button>
                      <button onClick={() => act({ action: "logout" })}>
                        Esci
                      </button>
                      {mine && s && (
                        <>
                          <Stats a={mine} s={s} />
                          <Ledger a={mine} s={s} />
                        </>
                      )}
                    </>
                  )}
                  {page === "Notifiche" && (
                    <>
                      {!inbox.length && <p>Nessuna notifica.</p>}
                      {inbox.map((e) => (
                        <button
                          className="wide"
                          key={e.id}
                          onClick={() => {
                            act({
                              action: "prefs",
                              ...{
                                sound: d.sound,
                                seen: { ...d.seen, [e.id]: e.net },
                              },
                            });
                            nav("Sessioni", e.game);
                            if ("title" in e) {
                              celebrate("★ " + e.title + "!");
                              setTimeout(() => celebrate(""), 2400);
                            }
                            const match = games.find((x) => x.id === e.game);
                            if (match?.hero !== me.id && match?.mvp !== me.id)
                              sound();
                          }}
                        >
                          {unread.includes(e) ? "Nuova · " : ""}
                          {when(e.t)} · {e.label}{" "}
                          {!("title" in e) && " · " + money(e.net)}
                        </button>
                      ))}
                    </>
                  )}
                  {["Home", "Profilo", "Gestione"].includes(page) && (
                    <details>
                      <summary>Regolamento · v{d.r.version}</summary>
                      <p>
                        Ritardo oltre {d.r.p.tolleranza} minuti. Avvisa almeno{" "}
                        {d.r.p.orePreavviso} ore prima per azzerare la tariffa
                        con il jolly, condiviso con l’assenza e disponibile di
                        nuovo dopo {d.r.p.oreJolly} ore. Il mister paga la
                        tariffa piena.
                      </p>
                      <p>
                        Ogni assenza interrompe la serie. Alla quarta e ottava
                        presenza il credito vale solo quel giorno. La prima
                        sessione utile dopo {d.r.p.oreScatto} ore di insoluto
                        aggiunge {money(d.r.p.maggiorazione)} al debito
                        complessivo.
                      </p>
                      {Array.from(
                        new Map(
                          games
                            .filter((h) => h.rules.version !== d.r.version)
                            .map((h) => [h.rules.version, h.rules]),
                        ).values(),
                      ).map((r) => (
                        <details key={r.version}>
                          <summary>Versione {r.version}</summary>
                          {Object.values(r.types).map((k) => (
                            <p key={k.label}>
                              {k.label} · {money(k.price)}
                            </p>
                          ))}
                          {Object.entries(r.p).map(([k, v]) => (
                            <p key={k}>
                              {k} · {v}{" "}
                              {k.startsWith("ore")
                                ? "ore"
                                : k.includes("Fascia") || k === "tolleranza"
                                  ? "minuti"
                                  : "centesimi"}
                            </p>
                          ))}
                        </details>
                      ))}
                      <p>
                        Gli atleti hanno precedenza nel proporre la sfida. Il
                        mister vota solo per sciogliere le parità. Eroe dimezza,
                        MVP azzera. La Vita copre la prima multa positiva alla
                        prossima presenza. Immunità al 12° escluse le sfide.
                      </p>
                      {Object.values(d.r.types)
                        .filter((k) => k.active)
                        .map((k) => (
                          <p key={k.label}>
                            {k.label} · {money(k.price)} {k.description}
                          </p>
                        ))}
                      {Object.entries(d.r.p).map(([k, v]) => (
                        <p key={k}>
                          {k} ·{" "}
                          {k.includes("Fascia") || k === "tolleranza"
                            ? v + " min"
                            : k.startsWith("ore")
                              ? v + " h"
                              : money(v)}
                        </p>
                      ))}
                    </details>
                  )}
                </div>
              </motion.div>
            </main>
            <nav>
              {tabs.map((x, i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={x}
                    className={page === x ? "active" : ""}
                    onClick={() => nav(x)}
                  >
                    <Icon />
                    {x}
                  </button>
                );
              })}
            </nav>
          </>
        )}
      </fieldset>
    </MotionConfig>
  );
}
