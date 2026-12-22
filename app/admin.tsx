import { useState } from "react";
import {
  Form,
  Field,
  DateField,
  date,
  str,
  num,
  Name,
  type Act,
  type Data,
} from "./ui";
import { Live } from "./live";
import {
  catalog,
  stamp,
  blank,
  money,
  when,
  type Game,
  type Member,
} from "../domain";
export function Admin({ d, act }: { d: Data; act: Act }) {
  const { s, me, r, members } = d,
    [filter, set] = useState(""),
    [rule, edit] = useState(r);
  const [historical, setHistorical] = useState<Game>(),
    [paid, setPaid] = useState<Record<string, number>>({});
  function upload(uid?: string) {
    return (
      <label>
        {uid ? "Foto" : "Logo ufficiale"}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) act({ action: uid ? "photo" : "logo", uid, file });
          }}
        />
      </label>
    );
  }
  function member(m?: Member) {
    return (
      <Form
        label={m ? "Aggiorna" : "Genera invito"}
        submit={(f) =>
          act({
            action: m ? "edit" : "create",
            uid: m?.id,
            data: {
              name: str(f, "name"),
              coach: f.has("coach"),
              admin: f.has("admin"),
              active: f.has("active"),
              since: date(f, "since") || undefined,
            },
          })
        }
      >
        <Field label="Nome" k="name" value={m?.name} />
        {me.admin && (
          <>
            <DateField
              label="Ingresso nel gruppo"
              k="since"
              t={m?.since}
              optional={!m}
            />
            {(["active", "coach", "admin"] as const).map((k, i) => (
              <label key={k}>
                <input
                  type="checkbox"
                  name={k}
                  defaultChecked={m ? m[k] : i === 0}
                />
                {["Attivo", "Mister", "Amministratore"][i]}
              </label>
            ))}
          </>
        )}
      </Form>
    );
  }
  return (
    <>
      {me.admin && !s && (
        <section>
          <h3>Prima di scendere in campo</h3>
          <Form
            label="Crea stagione"
            submit={(f) =>
              act({
                action: "season",
                data: {
                  name: str(f, "name"),
                  start: date(f, "start"),
                  end: date(f, "end"),
                },
              })
            }
          >
            <Field label="Nome stagione" k="name" />
            <DateField label="Inizio" k="start" />
            <DateField label="Fine" k="end" />
          </Form>
        </section>
      )}
      <details>
        <summary>Nuovo membro</summary>
        {member()}
      </details>
      {members.map((m) => (
        <details key={m.id}>
          <summary>
            <Name m={m} />
            {d.activation?.[m.id] && <small> · {d.activation[m.id]}</small>}
          </summary>
          {upload(m.id)}
          {me.admin && (
            <>
              {m.active &&
                d.activation?.[m.id] &&
                d.activation[m.id] !== "Attivo" && (
                  <button
                    className="primary"
                    onClick={() => {
                      if (
                        confirm(
                          "Generare un nuovo invito per " +
                            m.name +
                            "? Il precedente non sarà più valido.",
                        )
                      )
                        act({ action: "reinvite", uid: m.id });
                    }}
                  >
                    Rigenera invito
                  </button>
                )}
              {member(m)}
              {["reset", "revoke"].map((action, i) => (
                <button
                  key={action}
                  onClick={() =>
                    confirm("Revocare tutti gli accessi di " + m.name + "?") &&
                    act({ action, uid: m.id })
                  }
                >
                  {i ? "Revoca accessi" : "Reimposta PIN"}
                </button>
              ))}
            </>
          )}
        </details>
      ))}
      {s && !s.final && (
        <details>
          <summary>Fine stagione</summary>
          <Form
            label={me.admin ? "Anteprima chiusura" : "Conferma spareggio"}
            submit={(f) =>
              act(
                {
                  action: me.admin ? "finish" : "winners",
                  data: {
                    king: str(f, "king"),
                    shit: str(f, "shit"),
                    dinner: str(f, "dinner"),
                  },
                },
                me.admin,
              )
            }
          >
            {(["king", "shit"] as const).map((k) => (
              <label key={k}>
                {k.toUpperCase()}
                <select name={k} defaultValue={s.selection?.[k]}>
                  <option value="">Nessuno</option>
                  {Object.values(s.members).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <Field
              label="Cena"
              k="dinner"
              value={s.selection?.dinner}
              optional
            />
          </Form>
        </details>
      )}
      {me.admin && (
        <>
          {upload()}
          {s && !s.final && (
            <details>
              <summary>Importa saldi iniziali e storico</summary>
              <p>
                Importi in centesimi. Imposta prima le date di ingresso.
                Inserisci lo storico in ordine cronologico, dopo la data di
                taglio.
              </p>
              <Form
                label="Anteprima saldo"
                submit={(f) =>
                  act(
                    {
                      action: "opening",
                      uid: str(f, "uid"),
                      data: {
                        ...Object.fromEntries(
                          [
                            "cash",
                            "debt",
                            "rank",
                            "extra",
                            "streak",
                            "mvpCount",
                            "heroCount",
                            "clownCount",
                          ].map((k) => [k, num(f, k)]),
                        ),
                        at: date(f, "at"),
                        cut: date(f, "cut"),
                        last: date(f, "last") || undefined,
                        hero: f.has("hero"),
                        life: f.has("life"),
                        mvp: f.has("mvp"),
                      },
                    },
                    true,
                  )
                }
              >
                <select name="uid" aria-label="Membro">
                  {Object.values(s.members)
                    .filter((m) => !s.open[m.id])
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                </select>
                {[
                  "cash",
                  "debt",
                  "rank",
                  "extra",
                  "streak",
                  "mvpCount",
                  "heroCount",
                  "clownCount",
                ].map((k, i) => (
                  <Field
                    key={k}
                    k={k}
                    label={
                      [
                        "Incassato",
                        "Debito residuo complessivo",
                        "Multe valide per ranking",
                        "Maggiorazioni",
                        "Serie",
                        "MVP storici",
                        "Eroe storici",
                        "Pagliaccio storici senza verdetto",
                      ][i]
                    }
                    type="number"
                    value={0}
                  />
                ))}
                <DateField k="at" label="Origine debito o credito" />
                <DateField k="cut" label="Dati fino al" />
                <DateField k="last" label="Ultimo jolly" optional />
                {["hero", "mvp", "life"].map((k, i) => (
                  <label key={k}>
                    <input name={k} type="checkbox" />
                    {["Eroe", "MVP", "Vita"][i]}
                  </label>
                ))}
              </Form>
              <Form
                label="Anteprima cassa globale"
                submit={(f) =>
                  act(
                    {
                      action: "global",
                      data: num(f, "cash"),
                      reason: str(f, "reason"),
                    },
                    true,
                  )
                }
              >
                <Field
                  k="cash"
                  label="Cash senza dettaglio (centesimi)"
                  type="number"
                />
                <Field k="reason" label="Motivazione" />
              </Form>
              <Form
                label="Ricostruisci allenamento"
                submit={(f) => {
                  const t = date(f, "t"),
                    eligible = Object.values(s.members).filter(
                      (m) => m.active && m.since <= t,
                    );
                  setPaid({});
                  setHistorical({
                    id: crypto.randomUUID(),
                    state: "Live",
                    history: true,
                    t,
                    rules: r,
                    hero: "",
                    mvp: "",
                    coach: Object.fromEntries(
                      eligible.map((m) => [m.id, m.coach]),
                    ),
                    rows: Object.fromEntries(
                      eligible.map((m) => [m.id, blank()]),
                    ),
                  });
                }}
              >
                <DateField k="t" label="Data storica" />
              </Form>
              {historical && (
                <div key={historical.id}>
                  <h3>{when(historical.t)}</h3>
                  <p>
                    Per ciascun saldo integrale ricevuto indica la data. Lascia
                    vuoti gli altri campi.
                  </p>
                  {Object.keys(historical.rows).map((uid) => (
                    <label key={uid}>
                      Incasso · {s.members[uid].name}
                      <input
                        type="datetime-local"
                        onChange={(e) => {
                          const next = { ...paid };
                          if (e.target.value) next[uid] = stamp(e.target.value);
                          else delete next[uid];
                          setPaid(next);
                        }}
                      />
                    </label>
                  ))}
                  <Live
                    g={historical}
                    list={d.accounts}
                    d={d}
                    act={(cmd) =>
                      act(
                        {
                          action: "reconstruct",
                          data: { t: historical.t, session: cmd.data, paid },
                        },
                        true,
                      )
                    }
                  />
                </div>
              )}
            </details>
          )}
          <details>
            <summary>Calendario e regole · v{r.version}</summary>
            <label>
              Ora di Roma
              <input
                type="time"
                value={rule.clock}
                onChange={(e) => edit({ ...rule, clock: e.target.value })}
              />
            </label>
            <div className="row">
              {["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"].map((x, i) => (
                <button
                  key={x}
                  className={rule.days.includes(i + 1) ? "on" : ""}
                  onClick={() =>
                    edit({
                      ...rule,
                      days: rule.days.includes(i + 1)
                        ? rule.days.filter((n) => n !== i + 1)
                        : [...rule.days, i + 1],
                    })
                  }
                >
                  {x}
                </button>
              ))}
            </div>
            <p>
              Fasce e tolleranza in minuti, durate in ore, importi in centesimi.
            </p>
            <div className="grid2">
              {Object.entries(rule.p).map(([k, v]) => (
                <label key={k}>
                  {k.replace(/[A-Z]/g, (x) => " " + x.toLowerCase())}
                  <input
                    type="number"
                    value={v}
                    onChange={(e) =>
                      edit({ ...rule, p: { ...rule.p, [k]: +e.target.value } })
                    }
                  />
                </label>
              ))}
            </div>
            {Object.entries(rule.types).map(([k, v]) => {
              const change = (x: Partial<typeof v>) =>
                edit({
                  ...rule,
                  types: { ...rule.types, [k]: { ...v, ...x } },
                });
              return (
                <details key={k}>
                  <summary>
                    {v.label} · {money(v.price)}
                  </summary>
                  <input
                    aria-label="Nome multa"
                    value={v.label}
                    onChange={(e) => change({ label: e.target.value })}
                  />
                  <input
                    aria-label="Descrizione"
                    value={v.description}
                    onChange={(e) => change({ description: e.target.value })}
                  />
                  <input
                    aria-label="Centesimi"
                    type="number"
                    value={v.price}
                    onChange={(e) => change({ price: +e.target.value })}
                  />
                  {(["active", "coach", "challenge"] as const)
                    .filter((x) => x === "active" || !Object.hasOwn(catalog, k))
                    .map((x, i) => (
                      <label key={x}>
                        <input
                          type="checkbox"
                          checked={v[x]}
                          onChange={(e) => change({ [x]: e.target.checked })}
                        />
                        {["Attiva", "Destinata al mister", "Sfida"][i]}
                      </label>
                    ))}
                </details>
              );
            })}
            <button
              onClick={() =>
                edit({
                  ...rule,
                  types: {
                    ...rule.types,
                    ["CUSTOM_" + Object.keys(rule.types).length]: {
                      label: "Nuova multa",
                      price: 0,
                      description: "",
                      active: true,
                      coach: false,
                      challenge: false,
                    },
                  },
                })
              }
            >
              + Tipo multa
            </button>
            <button
              className="primary"
              onClick={() =>
                confirm(
                  "Pubblicare la versione " +
                    (r.version + 1) +
                    " per i prossimi allenamenti e aggiornare le ricorrenze?",
                ) && act({ action: "rules", data: rule })
              }
            >
              Pubblica regole
            </button>
          </details>
          <details>
            <summary>Registro tecnico</summary>
            <input
              placeholder="Azione, operatore o data"
              value={filter}
              onChange={(e) => set(e.target.value)}
            />
            {d.audit.map((a) => {
              const title =
                a.action +
                " · " +
                members.find((m) => m.id === a.actor)?.name +
                " · " +
                when(Date.parse(a.stamp));
              return (
                title.toLowerCase().includes(filter.toLowerCase()) && (
                  <details key={a.request}>
                    <summary>{title}</summary>
                    <pre>{JSON.stringify(a.changes, null, 2)}</pre>
                  </details>
                )
              );
            })}
          </details>
        </>
      )}
    </>
  );
}
