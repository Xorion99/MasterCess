import { Progress } from "./streaks";
import { useState } from "react";
import {
  assess,
  initial,
  money,
  stamp,
  type Game,
  type Row,
  type Draft,
  type Account,
} from "../domain";
import { dt, Name, type Act, type Data } from "./ui";
export function Live({
  g,
  d,
  act,
  list,
  simulation = false,
}: {
  g: Game;
  d: Data;
  act: Act;
  list: Account[];
  simulation?: boolean;
}) {
  const s = d.s!,
    closed = g.state === "Chiusa",
    live = g.state !== "Prevista";
  const [draft, set] = useState<Draft>({
    rows: g.rows,
    hero: g.hero,
    mvp: g.mvp,
  });
  const [id, select] = useState(Object.keys(g.rows)[0]),
    [qty, count] = useState(1),
    [losers, pick] = useState<string[]>([]),
    [out, result] = useState("Persa");
  const { rows } = draft,
    r = rows[id],
    coach = g.coach[id],
    ids = Object.keys(rows);
  function patch(x: Partial<Row>, all = false) {
    set({
      ...draft,
      rows: Object.fromEntries(
        ids.map((u) => [u, all || u === id ? { ...rows[u], ...x } : rows[u]]),
      ),
    });
  }
  function buttons(challenge: boolean) {
    const targets = challenge ? losers : [id];
    return (
      <div className="grid2">
        {Object.entries(g.rules.types)
          .filter(
            ([, k]) =>
              k.active &&
              k.challenge === challenge &&
              targets.length &&
              targets.every((u) => g.coach[u] === k.coach),
          )
          .map(([code, k]) => {
            const outcome =
              code === "CHALLENGE"
                ? (out as Row["events"][number]["outcome"])
                : undefined;
            return (
              <button
                key={code}
                className="red"
                onClick={() => {
                  const next = { ...rows };
                  for (const u of targets)
                    next[u] = {
                      ...rows[u],
                      events: [
                        ...rows[u].events,
                        ...Array.from({ length: challenge ? 1 : qty }, () => ({
                          id: crypto.randomUUID(),
                          code,
                          outcome,
                        })),
                      ],
                    };
                  set({ ...draft, rows: next });
                  count(1);
                  pick([]);
                }}
              >
                {k.label} ·{" "}
                {money(
                  outcome === "Raddoppio perso"
                    ? g.rules.p.raddoppio
                    : outcome === "Raddoppio vinto"
                      ? 0
                      : k.price,
                )}
              </button>
            );
          })}
      </div>
    );
  }
  function submit(close: boolean) {
    if (Object.values(rows).some((x) => x.notice && !x.noticeFor)) {
      alert("Indica il tipo di avviso per ogni orario inserito");
      return;
    }
    if (
      Object.values(rows).some((x) => x.notice) &&
      !confirm("Confermi gli orari degli avvisi ricevuti?")
    )
      return;
    const reason = closed
      ? prompt("Quale errore materiale stai correggendo?")
      : "";
    if (closed && !reason) return;
    act(
      {
        action: closed ? "correct" : close ? "close" : "draft",
        game: g.id,
        data: draft,
        reason: reason || undefined,
      },
      close,
    );
  }
  if (!r) return <p>Nessun convocato.</p>;
  const account = list.find((a) => a.uid === id),
    prev = account?.a || initial();
  const present = ids.filter((u) => rows[u].status === "Presente");
  let estimate = account?.results[g.id];
  try {
    if (!closed) estimate = assess(prev, r, coach, g.t, g.rules);
  } catch {}
  const choice = (
    key: "phrase" | "clown" | "poll" | "decision" | "noticeFor",
    label: string,
    options: string[],
  ) => (
    <label>
      {label}
      <select
        value={r[key] || ""}
        onChange={(e) => patch({ [key]: e.target.value || undefined })}
      >
        {key !== "poll" && <option value="">Da valutare</option>}
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
  return (
    <>
      <div className="row">
        <button onClick={() => patch({ poll: "Confermato" }, true)}>
          Tutti confermati
        </button>
        {live && (
          <button onClick={() => patch({ status: "Presente" }, true)}>
            Tutti presenti
          </button>
        )}
      </div>
      <div className="split">
        <section>
          <h3>Convocati</h3>
          {!closed && (
            <p>
              Serie confermata → provvisoria. Il mister è escluso dalla fedeltà.
            </p>
          )}
          {ids.map((u) => (
            <button
              key={u}
              className={"line wide " + (u === id ? "on" : "")}
              onClick={() => select(u)}
            >
              <Name m={s.members[u]} />
              <small>
                {live ? rows[u].status : rows[u].poll} · {rows[u].events.length}
              </small>
              {!closed &&
                !g.coach[u] &&
                list
                  .filter((a) => a.uid === u)
                  .map((a) => (
                    <Progress
                      key={u}
                      a={a}
                      rules={g.rules}
                      row={live ? rows[u] : undefined}
                    />
                  ))}
            </button>
          ))}
        </section>
        <section key={id}>
          <h3>{s.members[id].name}</h3>
          {choice("poll", "Sondaggio WhatsApp", [
            "Ignoto",
            "Confermato",
            "Assente",
            "Nessuna risposta",
          ])}
          {live && (
            <div className="row">
              {(["Presente", "Assente", "In attesa"] as const).map((status) => (
                <button
                  className={r.status === status ? "on" : ""}
                  key={status}
                  onClick={() =>
                    patch({
                      status,
                      arrival: status === "Presente" ? r.arrival : undefined,
                    })
                  }
                >
                  {status}
                </button>
              ))}
            </div>
          )}
          {(["notice", "arrival"] as const).map(
            (k) =>
              (k === "notice" || r.status === "Presente") && (
                <label key={k}>
                  {k === "notice"
                    ? "Avviso · facoltativo"
                    : "Arrivo solo se in ritardo"}
                  <input
                    type="datetime-local"
                    value={r[k] ? dt(r[k]) : ""}
                    onChange={(e) =>
                      patch({
                        [k]: e.target.value ? stamp(e.target.value) : undefined,
                      })
                    }
                  />
                </label>
              ),
          )}
          {r.notice &&
            choice("noticeFor", "Cosa ha comunicato?", ["Ritardo", "Assenza"])}
          {!coach &&
            r.status === "Assente" &&
            ["Ignoto", "Nessuna risposta"].includes(r.poll) && (
              <>
                {choice("decision", "Assenza", ["Esente", "Applica tariffa"])}
                <input
                  placeholder="Motivo obbligatorio"
                  value={r.reason || ""}
                  onChange={(e) => patch({ reason: e.target.value })}
                />
              </>
            )}
          {r.status === "Presente" && (
            <>
              {coach
                ? choice("phrase", "Ha detto U PACCHIU?", ["Sì", "No"])
                : choice("clown", "Pagliaccio · verdetto del mister", [
                    "Vita",
                    "Pareggio",
                    "Multa",
                  ])}
              <div className="line">
                <h3>Multa rapida</h3>
                <select
                  aria-label="Quantità"
                  className="short"
                  value={qty}
                  onChange={(e) => count(+e.target.value)}
                >
                  {Array.from({ length: 30 }, (_, i) => (
                    <option key={i} value={i + 1}>
                      × {i + 1}
                    </option>
                  ))}
                </select>
              </div>
              {buttons(false)}
            </>
          )}
          {r.events.map((e, i) => (
            <div className="line" key={e.id}>
              <span>
                {g.rules.types[e.code]?.label} {e.outcome}
              </span>
              <div className="row">
                {i > 0 && (
                  <button
                    aria-label="Anticipa episodio"
                    onClick={() => {
                      const events = [...r.events];
                      events.splice(i - 1, 0, ...events.splice(i, 1));
                      patch({ events });
                    }}
                  >
                    ↑
                  </button>
                )}
                <button
                  aria-label="Rimuovi errore"
                  onClick={() =>
                    patch({ events: r.events.filter((x) => x !== e) })
                  }
                >
                  ×
                </button>
              </div>
            </div>
          ))}
          {live && !coach && (
            <details>
              <summary>Ordine bonus e credito</summary>
              {r.order.map((k, i) => (
                <button
                  key={k}
                  onClick={() =>
                    patch({ order: [k, ...r.order.filter((x) => x !== k)] })
                  }
                >
                  {i + 1}. {k} ↑
                </button>
              ))}
              <p>
                Tocca per portare in testa. Credito automatico in ordine
                cronologico.
              </p>
              {(
                estimate?.fines ||
                r.events.map((e) => ({ id: e.id, label: e.code }))
              ).map((f) => (
                <label key={f.id}>
                  {f.label} · assegna centesimi
                  <input
                    type="number"
                    min="0"
                    value={r.allocation?.[f.id] ?? ""}
                    onChange={(e) =>
                      patch({
                        allocation: {
                          ...r.allocation,
                          [f.id]: +e.target.value,
                        },
                      })
                    }
                  />
                </label>
              ))}
              <button onClick={() => patch({ allocation: undefined })}>
                Ripristina automatico
              </button>
            </details>
          )}
          {estimate && (
            <p>
              Provvisorio ·{" "}
              {money(estimate.fines.reduce((n, f) => n + f.net, 0))} ·{" "}
              {estimate.active.join(", ")}{" "}
              {!coach &&
                " · Serie " +
                  estimate.streak +
                  " · Jolly " +
                  (prev.next <= g.t ? "disponibile" : "usato")}
            </p>
          )}
        </section>
      </div>
      {live && (
        <>
          <details>
            <summary>Sfide · scegli i perdenti</summary>
            {present.map((u) => (
              <label key={u}>
                <input
                  type="checkbox"
                  checked={losers.includes(u)}
                  onChange={(e) =>
                    pick(
                      e.target.checked
                        ? [...losers, u]
                        : losers.filter((x) => x !== u),
                    )
                  }
                />
                {s.members[u].name}
              </label>
            ))}
            <select
              aria-label="Esito"
              value={out}
              onChange={(e) => result(e.target.value)}
            >
              {["Persa", "Rifiutato", "Raddoppio perso", "Raddoppio vinto"].map(
                (x) => (
                  <option key={x}>{x}</option>
                ),
              )}
            </select>
            {buttons(true)}
          </details>
          <div className="grid2">
            {(["hero", "mvp"] as const).map((k) => (
              <label key={k}>
                {k === "hero" ? "⚡ Eroe" : "★ MVP"}
                <select
                  value={draft[k]}
                  onChange={(e) => set({ ...draft, [k]: e.target.value })}
                >
                  <option value="">Nessun vincitore</option>
                  {present
                    .filter((u) => !g.coach[u])
                    .map((u) => (
                      <option key={u} value={u}>
                        {s.members[u].name}
                      </option>
                    ))}
                </select>
              </label>
            ))}
          </div>
        </>
      )}
      <div className="row stickybar">
        {!simulation && !closed && !g.history && (
          <button onClick={() => submit(false)}>Salva bozza</button>
        )}
        {live && (
          <button className="primary" onClick={() => submit(true)}>
            Anteprima {simulation ? "test" : closed ? "correzione" : "chiusura"}
          </button>
        )}
      </div>
    </>
  );
}
