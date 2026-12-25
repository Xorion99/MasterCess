import { useState, type ReactNode } from "react";
import {
  lateBands,
  local,
  stamp,
  when,
  money,
  type Game,
  type Season,
  type Rules,
  type Member,
  type Account,
} from "../domain";
export type Data = {
  accounts: Account[];
  me: Member;
  members: Member[];
  activation?: Record<string, string>;
  s?: Season;
  seasons: { id: string; name: string; closed: boolean }[];
  r: Rules;
  version: number;
  sound: boolean;
  seen: Record<string, number>;
  logo: string;
  audit: {
    actor: string;
    action: string;
    stamp: string;
    request: string;
    changes: unknown;
  }[];
};
export type Cmd = {
  action: string;
  uid?: string;
  game?: string;
  reason?: string;
  data?: unknown;
  file?: File;
};
export type Act = (cmd: Cmd, preview?: boolean) => void;
export const dt = (t: number) => local(t).toFormat("yyyy-MM-dd'T'HH:mm");
export const num = (f: FormData, k: string) => Number(f.get(k));
export const str = (f: FormData, k: string) => String(f.get(k) || "").trim();
export function Form({
  children,
  submit,
  label,
}: {
  children: ReactNode;
  submit: (f: FormData) => void;
  label: string;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(new FormData(e.currentTarget));
      }}
    >
      {children}
      <button className="primary">{label} →</button>
    </form>
  );
}
export function Field({
  label,
  k,
  type = "text",
  value,
  optional = false,
}: {
  label: string;
  k: string;
  type?: string;
  value?: string | number;
  optional?: boolean;
}) {
  return (
    <label>
      {label}
      <input required={!optional} type={type} name={k} defaultValue={value} />
    </label>
  );
}
export function DateField({
  label,
  k,
  t,
  optional = false,
}: {
  label: string;
  k: string;
  t?: number;
  optional?: boolean;
}) {
  return (
    <Field
      label={label}
      k={k}
      type="datetime-local"
      value={t ? dt(t) : undefined}
      optional={optional}
    />
  );
}
export const date = (f: FormData, k: string) => stamp(str(f, k));
export function Photo({ m }: { m: Member }) {
  return m.photo ? (
    <img alt="" className="avatar" src={"/api?asset=" + m.photo} />
  ) : (
    <b className="avatar">{m.name[0]}</b>
  );
}
export function Name({ m }: { m: Member }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Photo m={m} />
      {m.name}
      {m.coach ? " · Mister" : ""}
      {!m.active ? " · inattivo" : ""}
    </span>
  );
}
export function Ledger({
  a,
  s,
  g,
  act,
  d,
}: {
  a: Account;
  s: Season;
  g?: Game;
  act?: Act;
  d?: Data;
}) {
  const [filter, set] = useState("");
  const rows = a.entries.filter((e) =>
    g ? e.game === g.id : !filter || e.game === filter,
  );
  return (
    <>
      {!g && (
        <select
          aria-label="Filtra sessione"
          value={filter}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">Tutte le sessioni</option>
          {s.games
            .filter((h) => a.results[h.id])
            .map((h) => (
              <option key={h.id} value={h.id}>
                {when(h.t)}
              </option>
            ))}
        </select>
      )}
      {rows.length === 0 && <p>Nessun addebito.</p>}
      {rows.map((e) => (
        <article key={e.id}>
          <small>{when(e.t)}</small>
          <div className="line">
            <strong>{e.label}</strong>
            <b>
              {money(e.base)} → {money(e.net)}
            </b>
          </div>
          {e.steps.map((x) => (
            <p key={x.bonus}>
              {x.bonus} −{money(x.discount)} · resta {money(x.after)}
            </p>
          ))}
          <p>
            {e.void
              ? "Annullata"
              : e.food
                ? "Saldata in cibo"
                : !e.net
                  ? "Esente"
                  : e.paid === e.net
                    ? "Saldata in contanti"
                    : "Da saldare " + money(e.net - e.paid)}
          </p>
          {act && !e.food && !e.paid && !!e.net && e.code === "UNDER_NET" && (
            <button
              onClick={() =>
                act({ action: "food", uid: a.uid, data: e.id }, true)
              }
            >
              Cibo consegnato
            </button>
          )}
          {act && d?.me.admin && e.code === "EXTRA" && !e.void && (
            <button
              onClick={() => {
                const reason = prompt("Motivo eccezionale");
                if (reason)
                  act({ action: "void", uid: a.uid, data: e.id, reason }, true);
              }}
            >
              Annulla maggiorazione
            </button>
          )}
        </article>
      ))}
    </>
  );
}
export function Stats({ a, s }: { a: Account; s: Season }) {
  return (
    <>
      <div className="grid2">
        {Object.entries(a.stats).map(([k, n]) => (
          <p key={k}>
            {k} <strong>{n}</strong>
          </p>
        ))}
      </div>
      <p>
        Assenze {a.total - a.stats.Presenze} · Frequenza{" "}
        {a.total ? Math.round((a.stats.Presenze * 100) / a.total) + "%" : "—"}
      </p>
      <StatsDetails a={a} s={s} />
    </>
  );
}
export function StatsDetails({ a, s }: { a: Account; s: Season }) {
  const opening = s.open[a.uid];
  const results = Object.values(a.results),
    entries = a.entries.filter((e) => !["OPEN", "EXTRA"].includes(e.code));
  return (
    <>
      <p>
        {opening &&
        (opening.mvpCount || opening.heroCount || opening.clownCount) ? (
          <span className="block">
            Inclusi nello storico iniziale · MVP {opening.mvpCount ?? 0} · Eroe{" "}
            {opening.heroCount ?? 0} · Pagliaccio senza verdetto{" "}
            {opening.clownCount ?? 0}
          </span>
        ) : null}
        {["Vita", "Multa", "Pareggio"]
          .map(
            (x) =>
              x +
              " " +
              s.games.filter(
                (g) => a.results[g.id] && g.rows[a.uid].clown === x,
              ).length,
          )
          .join(" · ")}{" "}
        · Vite usate{" "}
        {entries.filter((e) => e.steps.some((b) => b.bonus === "Vita")).length}
      </p>
      <p>
        {[4, 8, 12]
          .map((n) => n + "° × " + results.filter((x) => x.streak === n).length)
          .join(" · ")}
      </p>
      {Array.from(new Set(entries.map((e) => e.label))).map((label) => {
        const es = entries.filter((e) => e.label === label),
          base = es.reduce((v, e) => v + e.base, 0),
          net = es.reduce((v, e) => v + e.net, 0);
        return (
          <p key={label}>
            {label} × {es.length} · {money(base)} → {money(net)} · risparmio{" "}
            {money(base - net)}
          </p>
        );
      })}
    </>
  );
}
export function Summary({
  s,
  g,
  list,
}: {
  s: Season;
  g: Game;
  list: Account[];
}) {
  return (
    <>
      <p>
        ⚡ Eroe {s.members[g.hero]?.name || "—"} · ★ MVP{" "}
        {s.members[g.mvp]?.name || "—"} · Regole v{g.rules.version}
      </p>
      {list.map((a) => {
        const result = a.results[g.id],
          r = g.rows[a.uid];
        return (
          result && (
            <section key={a.uid}>
              <div className="line">
                <Name m={s.members[a.uid]} />
                {!g.coach[a.uid] && <b>{r.status}</b>}
              </div>
              <p>
                {!g.coach[a.uid] && r.poll} {r.reason}{" "}
                {r.lateBand && " · " + lateBands(g.rules.p)[r.lateBand].range}{" "}
                {r.arrival && " · Arrivo " + when(r.arrival)}{" "}
                {r.notice &&
                  " · Avviso " +
                    (r.noticeFor || "") +
                    " " +
                    when(r.notice) +
                    (r.notice > g.t ? " (dopo l’inizio)" : "")}{" "}
                {r.clown && " · Pagliaccio " + r.clown}{" "}
                {r.phrase && " · Frase " + r.phrase}
              </p>
              <p>
                Serie {result.streak} · {result.active.join(" → ")}{" "}
                {result.a.last === g.t &&
                  " · Jolly usato, torna " + when(result.a.next)}{" "}
                {result.credit > 0 && money(result.credit) + " scaduti"}
              </p>
              <Ledger a={a} s={s} g={g} />
            </section>
          )
        );
      })}
    </>
  );
}
