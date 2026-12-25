import { useState } from "react";
import {
  ChevronDown,
  Search,
  CircleCheck,
  PiggyBank,
  ReceiptText,
  Timer,
  Utensils,
} from "lucide-react";
import { money, when, type Season } from "../domain";
import {
  Photo,
  Form,
  Field,
  DateField,
  Ledger,
  date,
  str,
  type Data,
  type Act,
} from "./ui";
import css from "./cash.module.css";

function parseMoney(v: string) {
  if (!/^\d{1,8}([.,]\d{1,2})?$/.test(v)) return 0;
  const [whole, part = ""] = v.split(/[.,]/);
  return Number(whole) * 100 + Number(part.padEnd(2, "0"));
}

export function Cash({
  d,
  s,
  can,
  act,
}: {
  d: Data;
  s: Season;
  can: boolean;
  act: Act;
}) {
  const [query, search] = useState("");
  const [onlyDue, filter] = useState(false);
  const list = d.accounts;
  const sum = (key: "cash" | "rank" | "extra" | "food" | "debt") =>
    list.reduce((v, a) => v + a[key], 0);
  const cash = sum("cash") + (s.global?.amount ?? 0);
  const debt = sum("debt");
  const due = list.filter((a) => a.debt > 0);
  const matured = sum("rank") + sum("extra");
  const pct = matured ? Math.round((cash / matured) * 100) : null;
  const visible = (onlyDue ? due : list)
    .filter((a) =>
      s.members[a.uid].name.toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        b.debt - a.debt ||
        s.members[a.uid].name.localeCompare(s.members[b.uid].name, "it"),
    );
  return (
    <div className={css.cash}>
      <div className={css.overview}>
        <div className={css.wallet}>
          <div className={css.balance}>
            <div>
              <span>
                <PiggyBank size={17} />
                Contanti in cassa
              </span>
              <strong>{money(cash)}</strong>
            </div>
            <img src="/mastercess.webp" alt="MasterCess" />
          </div>
          <div className={css.progress} aria-hidden="true">
            <div style={{ width: (pct ?? 0) + "%" }} />
          </div>
          <div className={css.caption}>
            <span>{pct === null ? "— riscosso" : pct + "% riscosso"}</span>
            <span>
              Da riscuotere <strong>{money(debt)}</strong>
            </span>
          </div>
        </div>
        <div className={css.totals}>
          {(
            [
              ["Multe nette", sum("rank") + sum("food"), ReceiptText],
              ["Maggiorazioni", sum("extra"), Timer],
              ["Cibo", sum("food"), Utensils],
            ] as const
          ).map(([label, n, Icon]) => (
            <div key={label}>
              <Icon size={18} />
              {label}
              <strong>{money(n)}</strong>
            </div>
          ))}
        </div>
      </div>
      {s.global && (
        <p>
          Contanti senza dettaglio {money(s.global.amount)} · {s.global.note}
        </p>
      )}
      <div className={css.head}>
        <h3>Saldi</h3>
        {list.length > 0 &&
          (due.length ? (
            <span>{due.length} da saldare</span>
          ) : (
            <span className={css.clear}>
              <CircleCheck size={16} />
              Tutti in regola
            </span>
          ))}
      </div>
      <div className={css.tools}>
        <label>
          <Search size={17} />
          <input
            aria-label="Cerca per nome"
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Cerca per nome"
          />
        </label>
        <button aria-pressed={onlyDue} onClick={() => filter(!onlyDue)}>
          Da saldare · {due.length}
        </button>
      </div>
      {!visible.length && (
        <p role="status">
          {onlyDue && !due.length
            ? "Nessun saldo in sospeso."
            : query
              ? "Nessun nome trovato."
              : "Nessun membro in questa stagione."}
        </p>
      )}
      {visible.map((a) => {
        const m = s.members[a.uid];
        return (
          <details className={css.person} key={a.uid}>
            <summary>
              <Photo m={m} />
              <span className={css.identity}>
                {m.name}
                {m.coach ? " · Mister" : ""}
                {!m.active ? " · inattivo" : ""}
                <span>Versato {money(a.cash)}</span>
              </span>
              {a.debt > 0 ? (
                <span className={css.due}>
                  Deve<strong>{money(a.debt)}</strong>
                </span>
              ) : (
                <CircleCheck
                  aria-label="In regola"
                  size={18}
                  className={css.clear}
                />
              )}
              <ChevronDown size={16} />
            </summary>
            <div className={css.body}>
              {s.open[a.uid] && (
                <p>
                  Saldo di apertura al {when(s.open[a.uid].cut)} · Cash{" "}
                  {money(s.open[a.uid].cash)} · Debito{" "}
                  {money(s.open[a.uid].debt)}
                </p>
              )}
              <p>
                Credito {money(a.credit)} · Maggiorazioni {money(a.extra)} ·
                Cibo {money(a.food)}
              </p>
              <Ledger a={a} s={s} act={can ? act : undefined} d={d} />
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
                        p.amount + p.changes.reduce((n, x) => n + x.delta, 0),
                      )}
                    </p>
                    {can && (
                      <button
                        onClick={() => {
                          const delta = Number(
                            prompt("Differenza in centesimi con segno"),
                          );
                          const reason = prompt("Motivo errore materiale");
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
            </div>
          </details>
        );
      })}
    </div>
  );
}
