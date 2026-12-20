import { money, when } from "../domain";
import { Name, Stats, Ledger, type Data } from "./ui";
export function PlayerStats({ d, now }: { d: Data; now: number }) {
  const s = d.s!;
  return (
    <div className="streaks">
      <p>
        Serie di presenze consecutive · aggiornata a ogni chiusura. Un’assenza
        interrompe la serie.
      </p>
      <div className="milestones">
        <b>4ª · {money(d.r.p.quarta)}</b>
        <b>8ª · {money(d.r.p.ottava)}</b>
        <b>12ª · Immunità</b>
      </div>
      {[...d.accounts]
        .sort(
          (a, b) =>
            b.a.streak - a.a.streak ||
            s.members[a.uid].name.localeCompare(s.members[b.uid].name, "it"),
        )
        .map((a) => {
          const m = s.members[a.uid],
            p = a.a,
            bonuses = [
              p.mvp && "MVP",
              p.hero && "Eroe",
              p.life && "Vita",
            ].filter(Boolean);
          const used = a.entries.flatMap((e) => e.steps);
          const next = p.streak < 4 ? 4 : p.streak < 8 ? 8 : 12;
          return (
            <details key={a.uid}>
              <summary>
                <Name m={m} />
                {!m.coach && (
                  <span className="progress">
                    <span>
                      <strong>{p.streak}/12</strong> ·{" "}
                      {next === 12
                        ? "Immunità"
                        : money(next === 4 ? d.r.p.quarta : d.r.p.ottava)}{" "}
                      tra {next - p.streak}{" "}
                      {next - p.streak === 1 ? "presenza" : "presenze"}
                    </span>
                    <span className="segments" aria-hidden>
                      {Array.from({ length: 12 }, (_, i) => (
                        <i key={i} className={i < p.streak ? "done" : ""} />
                      ))}
                    </span>
                  </span>
                )}
              </summary>
              {!m.coach && (
                <>
                  <p>
                    Record {p.best}/12 · Cicli completati {p.cycles}
                  </p>
                  <p>
                    Jolly{" "}
                    {p.next <= now ? "disponibile" : "dal " + when(p.next)}
                    {p.last > 0 && " · Ultimo uso " + when(p.last)}
                  </p>
                  <p>Bonus in attesa · {bonuses.join(", ") || "Nessuno"}</p>
                </>
              )}
              <Stats a={a} s={s} />
              <h3>Cassa</h3>
              <p>
                Versato {money(a.cash)} · Debito {money(a.debt)} · Credito{" "}
                {money(a.credit)}
              </p>
              <p>
                Multe nette {money(a.rank + a.food)} · Cibo {money(a.food)} ·
                Maggiorazioni {money(a.extra)}
              </p>
              {Array.from(new Set(used.map((x) => x.bonus))).map((k) => (
                <p key={k}>
                  {k} · risparmio{" "}
                  {money(
                    used
                      .filter((x) => x.bonus === k)
                      .reduce((n, x) => n + x.discount, 0),
                  )}
                </p>
              ))}
              <details>
                <summary>Storico multe e bonus applicati</summary>
                <Ledger s={s} a={a} />
              </details>
            </details>
          );
        })}
    </div>
  );
}
