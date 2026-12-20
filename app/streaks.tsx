import { money, type Rules, type Row, type Account } from "../domain";
import type { Data } from "./ui";
export function Progress({
  a,
  rules,
  row,
}: {
  a: Account;
  rules: Rules;
  row?: Row;
}) {
  const prior = a.a.streak,
    next =
      row?.status === "Presente"
        ? prior + 1
        : row?.status === "Assente"
          ? 0
          : prior;
  const milestone = next < 4 ? 4 : next < 8 ? 8 : 12;
  const label = (n: number) =>
    n === 12 ? "Immunità" : money(n === 4 ? rules.p.quarta : rules.p.ottava);
  return (
    <span className="progress">
      <span>
        <strong>{prior}/12</strong>
        {row && row.status !== "In attesa" && <> → {next}/12</>} ·{" "}
        {row?.status === "Assente"
          ? "Serie interrotta"
          : next !== prior && [4, 8, 12].includes(next)
            ? label(next) + " oggi"
            : label(milestone) + " tra " + (milestone - next) + " pres."}
      </span>
      <span className="segments" aria-hidden>
        {Array.from({ length: 12 }, (_, i) => (
          <i
            key={i}
            className={i < next ? (i < prior ? "done" : "pending") : ""}
          />
        ))}
      </span>
    </span>
  );
}
export function Streaks({ d }: { d: Data }) {
  const s = d.s!;
  return (
    <details className="streaks">
      <summary>Serie presenze · squadra</summary>
      <p>
        Presenze consecutive confermate alla chiusura. Un’assenza azzera la
        serie. Dopo la dodicesima si riparte da zero.
      </p>
      <p>
        4ª · {money(d.r.p.quarta)}　8ª · {money(d.r.p.ottava)}　12ª · Immunità
        personale
      </p>
      {d.accounts
        .filter((a) => s.members[a.uid].active && !s.members[a.uid].coach)
        .sort((a, b) => b.a.streak - a.a.streak)
        .map((a) => (
          <article key={a.uid}>
            <div className="line">
              <strong>{s.members[a.uid].name}</strong>
              <small>
                Record {a.a.best} · Cicli {a.a.cycles}
              </small>
            </div>
            <Progress a={a} rules={d.r} />
          </article>
        ))}
    </details>
  );
}
