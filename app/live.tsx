import { useState, useRef } from "react";
import {
  Clock3,
  UserMinus,
  Star,
  Zap,
  Swords,
  Drama,
  Volleyball,
  MessageCircle,
  SlidersHorizontal,
  ClipboardList,
  X,
} from "lucide-react";
import {
  lateBands,
  assess,
  initial,
  money,
  stamp,
  local,
  athleteIds,
  startRows,
  type Game,
  type Draft,
  type Row,
  type Account,
} from "../domain";
import { dt, Name, type Act, type Data } from "./ui";

const actions = {
  late: "Ritardo",
  absent: "Assenza",
  hero: "Eroe",
  mvp: "MVP",
  clown: "Pagliaccio",
  phrase: "U PACCHIU",
  poll: "Conferme",
  bonus: "Ordine bonus e credito",
};
const polls = ["Ignoto", "Confermato", "Assente", "Nessuna risposta"];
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
    canEditPhrase = !d.me.coach,
    closed = g.state === "Chiusa",
    live = g.state !== "Prevista",
    types = g.rules.types;
  const [draft, set] = useState<Draft>(() => ({
    rows: live && !closed ? startRows(g.rows, g.coach) : g.rows,
    hero: g.hero,
    mvp: g.mvp,
  }));
  const { rows } = draft,
    ids = Object.keys(rows),
    athletes = athleteIds(g),
    present = athletes.filter((u) => rows[u].status === "Presente");
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, modeSet] = useState(""),
    [selection, pick] = useState<string[]>([]),
    [edit, update] = useState<Row>(),
    [qty, count] = useState(1),
    [out, result] =
      useState<NonNullable<Row["events"][number]["outcome"]>>("Persa");
  const kind = types[mode],
    award = mode === "hero" || mode === "mvp",
    multi = kind?.challenge,
    id = selection[0],
    r = edit,
    coach = g.coach[id];
  const price =
    mode === "CHALLENGE" && out === "Raddoppio perso"
      ? g.rules.p.raddoppio
      : mode === "CHALLENGE" && out === "Raddoppio vinto"
        ? 0
        : kind?.price;
  const eligible = ids.filter((u) =>
    ["poll", "absent", "late"].includes(mode)
      ? !g.coach[u]
      : rows[u].status === "Presente" &&
        g.coach[u] === (kind?.coach ?? mode === "phrase"),
  );
  const prev = list.find((a) => a.uid === id)?.a || initial();
  let estimate = list.find((a) => a.uid === id)?.results[g.id];
  if (r && !closed)
    try {
      estimate = assess(prev, r, coach, g.t, g.rules);
    } catch {}
  const patch = (x: Partial<Row>) => update((old) => old && { ...old, ...x });
  function choose(u: string, key = mode) {
    if (types[key]?.challenge) {
      pick(
        selection.includes(u)
          ? selection.filter((x) => x !== u)
          : [...selection, u],
      );
      return;
    }
    if (dialog.current) dialog.current.scrollTop = 0;
    pick([u]);
    const row = { ...rows[u] };
    if (key === "absent" || key === "late") {
      row.status = key === "absent" ? "Assente" : "Presente";
      const scope = key === "late" ? "Ritardo" : "Assenza";
      if (row.noticeFor !== scope) row.notice = undefined;
      row.noticeFor = scope;
      if (key === "late") {
        row.decision = undefined;
        row.reason = undefined;
      }
      if (key === "absent") {
        row.arrival = undefined;
        row.lateBand = undefined;
      }
    }
    update(row);
  }
  function open(key: string, u?: string) {
    modeSet(key);
    update(undefined);
    pick([]);
    count(1);
    result("Persa");
    if (u) choose(u, key);
    dialog.current?.showModal();
    if (dialog.current) dialog.current.scrollTop = 0;
  }
  function replace(u: string, row: Row) {
    set({ ...draft, rows: { ...rows, [u]: row } });
  }
  const attendance = useRef<HTMLDialogElement>(null);
  const [checked, mark] = useState<string[]>([]);
  function hasActions(u: string) {
    return Boolean(
      rows[u].events.length ||
      rows[u].phrase ||
      rows[u].clown ||
      draft.hero === u ||
      draft.mvp === u,
    );
  }
  const absences = useRef<HTMLDialogElement>(null);
  const [unreported, selectUnreported] = useState<string[]>([]);
  const absentPlayers = ids.filter(
    (u) => rows[u].status === "Assente" && !g.coach[u],
  );
  const needsDecision = (u: string) =>
    ["Ignoto", "Nessuna risposta"].includes(rows[u].poll);
  const selectable = absentPlayers.filter(
    (u) => needsDecision(u) && !rows[u].notice,
  );
  function confirmAbsences() {
    const next = { ...rows };
    for (const u of selectable) {
      next[u] = {
        ...rows[u],
        decision: unreported.includes(u) ? "Applica tariffa" : "Esente",
      };
    }
    set({ ...draft, rows: next });
    absences.current?.close();
  }
  function confirmAttendance() {
    const next = { ...rows };
    for (const u of athletes) {
      const row = rows[u];
      const status = checked.includes(u) ? "Presente" : "Assente";
      if (row.status !== status) {
        const keepNotice =
          row.noticeFor === (status === "Presente" ? "Ritardo" : "Assenza");
        next[u] = {
          ...row,
          status,
          arrival: undefined,
          lateBand: undefined,
          decision: undefined,
          reason: undefined,
          notice: keepNotice ? row.notice : undefined,
          noticeFor: keepNotice ? row.noticeFor : undefined,
        };
      }
    }
    set({ ...draft, rows: next });
    attendance.current?.close();
  }
  function apply() {
    if (!id) return;
    if (mode === "absent" && hasActions(id)) {
      alert(
        "Rimuovi prima premi, valutazioni e multe di gioco di questo partecipante.",
      );
      return;
    }
    if (award) set({ ...draft, [mode]: id });
    else if (kind) {
      const next = { ...rows };
      for (const u of selection)
        next[u] = {
          ...rows[u],
          events: [
            ...rows[u].events,
            ...Array.from({ length: multi ? 1 : qty }, () => ({
              id: crypto.randomUUID(),
              code: mode,
              outcome: mode === "CHALLENGE" ? out : undefined,
            })),
          ],
        };
      set({ ...draft, rows: next });
    } else if (r)
      replace(id, { ...r, noticeFor: r.notice ? r.noticeFor : undefined });
    dialog.current?.close();
  }
  function submit(close: boolean) {
    if (Object.values(rows).some((x) => x.notice && !x.noticeFor)) {
      alert("Indica il tipo di avviso");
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
        data: {
          ...draft,
          rows: Object.fromEntries(
            ids.map((u) => {
              const row = rows[u];
              return [
                u,
                absentPlayers.includes(u) && needsDecision(u) && !row.decision
                  ? { ...row, decision: "Esente" }
                  : row,
              ];
            }),
          ),
        },
        reason: reason || undefined,
      },
      close,
    );
  }
  const select = (
    key: "poll" | "decision" | "clown" | "phrase" | "noticeFor",
    label: string,
    options: string[],
  ) => (
    <label>
      {label}
      <select
        required={key === "decision" || key === "noticeFor"}
        value={r?.[key] || ""}
        onChange={(e) => patch({ [key]: e.target.value || undefined })}
      >
        {key !== "poll" && <option value="">Da valutare</option>}
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
  const tile = (key: string) => {
    const k = types[key],
      Icon =
        key === "late"
          ? Clock3
          : key === "absent"
            ? UserMinus
            : key === "mvp"
              ? Star
              : key === "hero"
                ? Zap
                : key === "clown"
                  ? Drama
                  : key === "phrase"
                    ? MessageCircle
                    : key === "poll"
                      ? ClipboardList
                      : key === "bonus"
                        ? SlidersHorizontal
                        : k.challenge
                          ? Swords
                          : Volleyball;
    return (
      <button key={key} className="actionTile" onClick={() => open(key)}>
        <Icon />
        <span>
          {k?.label || actions[key as keyof typeof actions]}
          {k && <small>{money(k.price)}</small>}
          {(key === "hero" || key === "mvp") && draft[key] && (
            <small>{s.members[draft[key]].name}</small>
          )}
        </span>
      </button>
    );
  };
  if (!ids.length) return <p>Nessun convocato.</p>;
  const unknown =
    mode === "absent" &&
    !coach &&
    r &&
    ["Ignoto", "Nessuna risposta"].includes(r.poll);
  return (
    <>
      {live && (
        <>
          <div className="line">
            <h3>In campo</h3>
            <b>
              {present.length}/{athletes.length} presenti
            </b>
          </div>
          <button
            type="button"
            className="primary wide"
            onClick={() => {
              mark(present);
              attendance.current?.showModal();
              if (attendance.current) attendance.current.scrollTop = 0;
            }}
          >
            <ClipboardList size={20} /> Presenze
          </button>
          <dialog
            className="picker"
            ref={attendance}
            aria-labelledby="attendance-title"
          >
            <div className="line">
              <h3 id="attendance-title">Presenze</h3>
              <button
                aria-label="Annulla"
                onClick={() => attendance.current?.close()}
              >
                <X />
              </button>
            </div>
            <p>Spunta chi è in campo. Chi resta senza spunta è assente.</p>
            {athletes.map((u) => (
              <label className="attendanceRow" key={u}>
                <input
                  type="checkbox"
                  checked={checked.includes(u)}
                  disabled={hasActions(u)}
                  onChange={(e) =>
                    mark(
                      e.target.checked
                        ? [...checked, u]
                        : checked.filter((x) => x !== u),
                    )
                  }
                />
                <span>
                  <Name m={s.members[u]} />
                  {hasActions(u) ? (
                    <small>
                      Rimuovi prima premi, valutazioni e multe di gioco.
                    </small>
                  ) : rows[u].lateBand || rows[u].arrival ? (
                    <small>Ritardo registrato</small>
                  ) : rows[u].poll === "Confermato" ? (
                    <small>Confermato al sondaggio</small>
                  ) : null}
                </span>
              </label>
            ))}
            <div className="attendanceFooter">
              <strong aria-live="polite">
                {checked.length} presenti · {athletes.length - checked.length}{" "}
                assenti
              </strong>
              <button className="primary wide" onClick={confirmAttendance}>
                Conferma presenze
              </button>
            </div>
          </dialog>
          <div className="grid2 exceptions">
            <button
              className="actionTile"
              onClick={() => {
                selectUnreported(
                  selectable.filter(
                    (u) => rows[u].decision === "Applica tariffa",
                  ),
                );
                absences.current?.showModal();
                if (absences.current) absences.current.scrollTop = 0;
              }}
            >
              <UserMinus />
              <span>Assenze non comunicate</span>
            </button>
            {tile("late")}
          </div>
          <dialog
            className="picker"
            ref={absences}
            aria-labelledby="absences-title"
          >
            <div className="line">
              <h3 id="absences-title">Assenze non comunicate</h3>
              <button
                aria-label="Annulla"
                onClick={() => absences.current?.close()}
              >
                <X />
              </button>
            </div>
            {selectable.length ? (
              <p>
                Spunta chi non ha avvisato. Tariffa base{" "}
                {money(g.rules.p.assenza)}. Chi lasci senza spunta è esente.
              </p>
            ) : (
              <p>Nessuna assenza da segnalare.</p>
            )}
            {absentPlayers.map((u) =>
              selectable.includes(u) ? (
                <label className="attendanceRow" key={u}>
                  <input
                    type="checkbox"
                    checked={unreported.includes(u)}
                    onChange={(e) =>
                      selectUnreported(
                        e.target.checked
                          ? [...unreported, u]
                          : unreported.filter((x) => x !== u),
                      )
                    }
                  />
                  <Name m={s.members[u]} />
                </label>
              ) : (
                <p key={u}>
                  <Name m={s.members[u]} />
                  <small>
                    {rows[u].notice
                      ? "Avviso registrato · vedi riepilogo"
                      : rows[u].poll === "Confermato"
                        ? "Presenza confermata al sondaggio · tariffa automatica"
                        : "Assenza comunicata · esente"}
                  </small>
                </p>
              ),
            )}
            {selectable.length > 0 && (
              <button className="primary wide" onClick={confirmAbsences}>
                Conferma assenze
              </button>
            )}
          </dialog>
          <h3>Premi</h3>
          <div className="grid2 prizes">
            {tile("mvp")}
            {tile("hero")}
          </div>
          <h3>Multe e sfide</h3>
          <div className="fieldActions">
            {Object.keys(types)
              .filter(
                (k) =>
                  types[k].active &&
                  ids.some((u) => g.coach[u] === types[k].coach),
              )
              .map(tile)}
            {tile("clown")}
            {canEditPhrase && ids.some((u) => g.coach[u]) && tile("phrase")}
          </div>
          <details>
            <summary>Conferme e ordine dei bonus</summary>
            {tile("poll")}
            {tile("bonus")}
          </details>
        </>
      )}
      {!live && (
        <div className="row">
          {tile("poll")}
          <button
            onClick={() =>
              set({
                ...draft,
                rows: Object.fromEntries(
                  ids.map((u) => [
                    u,
                    g.coach[u] ? rows[u] : { ...rows[u], poll: "Confermato" },
                  ]),
                ),
              })
            }
          >
            Tutti confermati
          </button>
        </div>
      )}
      <h3>{live ? "Riepilogo" : "Sondaggio"}</h3>
      {live && (
        <p>
          Apri Presenze per spuntare chi è in campo. Usa Assenze non comunicate
          per segnalare chi non ha avvisato. Chi aveva confermato al sondaggio è
          già soggetto alla tariffa. Tocca Assente per registrare un avviso.
        </p>
      )}
      {ids.map((u) => {
        if (g.coach[u] && (!live || !hasActions(u))) return null;
        const x = rows[u],
          abs = x.status === "Assente";
        if (
          live &&
          !abs &&
          !x.arrival &&
          !x.lateBand &&
          !x.events.length &&
          !x.clown &&
          !x.phrase &&
          !x.notice &&
          x.status === "Presente" &&
          x.poll !== "Assente"
        )
          return null;
        return (
          <article key={u}>
            <Name m={s.members[u]} />
            {!live && <button onClick={() => open("poll", u)}>{x.poll}</button>}
            {live && (
              <div className="row">
                {!g.coach[u] && (abs || x.lateBand || x.arrival) && (
                  <button onClick={() => open(abs ? "absent" : "late", u)}>
                    {abs
                      ? "Assente"
                      : x.lateBand
                        ? lateBands(g.rules.p)[x.lateBand].label
                        : "Ritardo " + local(x.arrival!).toFormat("HH:mm")}
                  </button>
                )}
                {!g.coach[u] &&
                  (abs ||
                    x.lateBand ||
                    x.arrival ||
                    x.status === "In attesa") && (
                    <button
                      onClick={() =>
                        replace(u, {
                          ...x,
                          status: "Presente",
                          arrival: undefined,
                          lateBand: undefined,
                          notice: undefined,
                          noticeFor: undefined,
                          decision: undefined,
                          reason: undefined,
                        })
                      }
                    >
                      Segna presente puntuale
                    </button>
                  )}
                {abs &&
                  !g.coach[u] &&
                  ["Ignoto", "Nessuna risposta"].includes(x.poll) && (
                    <small>{x.decision || "Esente"}</small>
                  )}
                {!g.coach[u] && !abs && x.poll === "Assente" && (
                  <small>Presente dopo aver dichiarato assenza</small>
                )}
                {x.clown && (
                  <button onClick={() => open("clown", u)}>
                    Pagliaccio · {x.clown}
                  </button>
                )}
                {x.phrase && !canEditPhrase && (
                  <small>Frase · {x.phrase}</small>
                )}
                {x.phrase && canEditPhrase && (
                  <button onClick={() => open("phrase", u)}>
                    Frase · {x.phrase}
                  </button>
                )}
              </div>
            )}
            {x.notice && (
              <small>
                Avviso {x.noticeFor} · {local(x.notice).toFormat("dd/MM HH:mm")}
              </small>
            )}
            {x.events.map((e, i) => (
              <div className="line" key={e.id}>
                <span>
                  {types[e.code]?.label} {e.outcome}
                </span>
                <div className="row">
                  {i > 0 && (
                    <button
                      aria-label="Anticipa episodio"
                      onClick={() => {
                        const events = [...x.events];
                        events.splice(i - 1, 0, ...events.splice(i, 1));
                        replace(u, { ...x, events });
                      }}
                    >
                      ↑
                    </button>
                  )}
                  <button
                    aria-label="Rimuovi errore"
                    onClick={() =>
                      replace(u, {
                        ...x,
                        events: x.events.filter((y) => y !== e),
                      })
                    }
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </article>
        );
      })}
      <dialog className="picker" ref={dialog} aria-labelledby="picker-title">
        <div className="line">
          <h3 id="picker-title">
            {kind?.label || actions[mode as keyof typeof actions]}
          </h3>
          <button aria-label="Chiudi" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          {multi && <p>Seleziona i perdenti · {selection.length} scelti</p>}
          {award && draft[mode] && (
            <button
              type="button"
              onClick={() => {
                set({ ...draft, [mode]: "" });
                dialog.current?.close();
              }}
            >
              Rimuovi vincitore
            </button>
          )}
          {!eligible.length && <p>Nessun giocatore idoneo.</p>}
          {!id || multi ? (
            eligible.map((u) => (
              <button
                type="button"
                key={u}
                className={"line wide " + (selection.includes(u) ? "on" : "")}
                aria-pressed={selection.includes(u)}
                onClick={() => choose(u)}
              >
                <Name m={s.members[u]} />
                {rows[u].status === "Assente"
                  ? "Assente"
                  : selection.includes(u)
                    ? "✓"
                    : ""}
              </button>
            ))
          ) : (
            <button
              type="button"
              className="line wide"
              onClick={() => {
                pick([]);
                update(undefined);
              }}
            >
              <Name m={s.members[id]} />
              Cambia
            </button>
          )}
          {id && (
            <>
              {kind && !multi && (
                <label>
                  Quantità
                  <input
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={qty || ""}
                    onChange={(e) => count(+e.target.value)}
                  />
                </label>
              )}
              {mode === "CHALLENGE" && (
                <label>
                  Esito
                  <select
                    value={out}
                    onChange={(e) => result(e.target.value as typeof out)}
                  >
                    {[
                      "Persa",
                      "Rifiutato",
                      "Raddoppio perso",
                      "Raddoppio vinto",
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              )}
              {kind && (
                <p>
                  Importo base {money(price * qty)} {multi ? "a persona" : ""}
                </p>
              )}
              {r && (
                <>
                  {(mode === "poll" || (mode === "absent" && !coach)) &&
                    select("poll", "Sondaggio WhatsApp", polls)}
                  {unknown && (
                    <>
                      {select("decision", "Decisione", [
                        "Esente",
                        "Applica tariffa",
                      ])}
                      <label>
                        Motivo · facoltativo
                        <input
                          maxLength={300}
                          value={r.reason || ""}
                          onChange={(e) => patch({ reason: e.target.value })}
                        />
                      </label>
                    </>
                  )}
                  {mode === "late" && (
                    <fieldset className="delayOptions">
                      <legend>Ritardo dall’inizio · importo base</legend>
                      {r.arrival && (
                        <p>
                          Arrivo registrato alle{" "}
                          {local(r.arrival).toFormat("HH:mm")}. Seleziona una
                          fascia solo per sostituirlo.
                        </p>
                      )}
                      {Object.entries(lateBands(g.rules.p)).map(([key, b]) => (
                        <label key={key}>
                          <input
                            type="radio"
                            name="lateBand"
                            required={!r.arrival}
                            checked={r.lateBand === key}
                            onChange={() =>
                              patch({
                                lateBand: key as Row["lateBand"],
                                arrival: undefined,
                              })
                            }
                          />
                          <span>
                            {b.label}
                            <small>{b.range}</small>
                          </span>
                          <strong>{money(b.price)}</strong>
                        </label>
                      ))}
                    </fieldset>
                  )}
                  {["late", "absent", "poll"].includes(mode) && (
                    <label>
                      Avviso · facoltativo
                      <input
                        type="datetime-local"
                        value={r.notice ? dt(r.notice) : ""}
                        onChange={(e) =>
                          patch({
                            notice: e.target.value
                              ? stamp(e.target.value)
                              : undefined,
                          })
                        }
                      />
                    </label>
                  )}
                  {mode === "poll" &&
                    r.notice &&
                    select("noticeFor", "Tipo avviso", ["Ritardo", "Assenza"])}
                  {mode === "clown" &&
                    select("clown", "Verdetto del mister", [
                      "Vita",
                      "Pareggio",
                      "Multa",
                    ])}
                  {mode === "phrase" &&
                    select("phrase", "Ha detto U PACCHIU?", ["Sì", "No"])}
                  {mode === "bonus" && (
                    <>
                      {r.order.map((k, i) => (
                        <button
                          type="button"
                          key={k}
                          onClick={() =>
                            patch({
                              order: [k, ...r.order.filter((x) => x !== k)],
                            })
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
                      <button
                        type="button"
                        onClick={() => patch({ allocation: undefined })}
                      >
                        Ripristina automatico
                      </button>
                    </>
                  )}
                  {estimate &&
                    (mode !== "late" || r.lateBand || r.arrival) &&
                    ["absent", "late", "bonus"].includes(mode) && (
                      <p>
                        Totale provvisorio ·{" "}
                        {money(estimate.fines.reduce((n, f) => n + f.net, 0))} ·{" "}
                        {estimate.active.join(", ")}{" "}
                        {!coach &&
                          (prev.next <= g.t
                            ? " · Jolly disponibile"
                            : " · Jolly usato")}
                      </p>
                    )}
                </>
              )}
              <button className="primary wide" type="submit">
                Conferma
              </button>
            </>
          )}
        </form>
      </dialog>
      <div className="row sessionFooter">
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
