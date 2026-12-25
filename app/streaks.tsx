import { useState } from "react";
import { ChartNoAxesColumn, ChevronDown, Flame, Search } from "lucide-react";
import {
  athleteIds,
  local,
  money,
  when,
  type Season,
  type Account,
} from "../domain";
import { Photo, Stats, Ledger, type Data } from "./ui";
import css from "./streaks.module.css";

function AttendanceChart({ s }: { s: Season }) {
  const [id, pick] = useState("");
  const recent = s.games
    .filter((g) => g.state === "Chiusa")
    .sort((a, b) => a.t - b.t)
    .slice(-6)
    .map((g) => {
      const ids = athleteIds(g);
      const count = ids.filter((u) => g.rows[u].status === "Presente").length;
      return {
        g,
        count,
        total: ids.length,
        rate: ids.length ? count / ids.length : 0,
      };
    });
  const selected = recent.find((x) => x.g.id === id) ?? recent.at(-1);
  return (
    <div className={css.chart}>
      <div className={css.head}>
        <ChartNoAxesColumn size={19} />
        Presenze{" "}
        <span>
          {recent.length === 1
            ? "Ultima sessione"
            : recent.length
              ? "Ultime " + recent.length + " sessioni"
              : ""}
        </span>
      </div>
      {selected ? (
        <>
          <div className={css.readout} aria-live="polite">
            <strong>
              {selected.total ? Math.round(selected.rate * 100) + "%" : "—"}
            </strong>
            <div>
              {when(selected.g.t)}
              <span>
                {selected.count} presenti · {selected.total - selected.count}{" "}
                assenti
              </span>
            </div>
          </div>
          <div className={css.plot}>
            {recent.map(({ g, count, total, rate }) => (
              <button
                key={g.id}
                aria-pressed={selected.g.id === g.id}
                aria-label={
                  when(g.t) + ", " + count + " su " + total + " presenti"
                }
                onClick={() => pick(g.id)}
              >
                <span>
                  <i style={{ height: rate * 100 + "%" }} />
                </span>
                {local(g.t).toFormat("dd/MM")}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p>Il grafico apparirà alla chiusura del primo allenamento.</p>
      )}
    </div>
  );
}

function bonus(a: Account) {
  return [a.a.mvp && "MVP", a.a.hero && "Eroe", a.a.life && "Vita"].filter(
    Boolean,
  );
}
export function PlayerStats({ d, now }: { d: Data; now: number }) {
  const s = d.s!;
  const [filter, choose] = useState("Tutti");
  const [query, search] = useState("");
  const close = (a: Account) =>
    !s.members[a.uid].coach && s.members[a.uid].active && a.a.streak % 4 === 3;
  const near = d.accounts.filter(close);
  const visible = d.accounts
    .filter(
      (a) =>
        s.members[a.uid].name
          .toLowerCase()
          .includes(query.trim().toLowerCase()) &&
        (filter === "Tutti" ||
          (filter === "A un passo" ? close(a) : bonus(a).length > 0)),
    )
    .sort(
      (a, b) =>
        b.a.streak - a.a.streak ||
        s.members[a.uid].name.localeCompare(s.members[b.uid].name, "it"),
    );
  return (
    <div className="streaks">
      <div className={css.overview}>
        <AttendanceChart s={s} />
        <div className={css.rewards}>
          <div className={css.head}>
            <Flame size={20} />
            Premi fedeltà
          </div>
          <div className={css.steps}>
            {["4ª", "8ª", "12ª"].map((n, i) => (
              <div key={n}>
                {n}
                <strong>
                  {[money(d.r.p.quarta), money(d.r.p.ottava), "Immunità"][i]}
                </strong>
              </div>
            ))}
          </div>
          <p>La serie si aggiorna a ogni chiusura. Un’assenza la interrompe.</p>
        </div>
      </div>
      <div className={css.controls}>
        {["Tutti", "A un passo", "Con bonus"].map((k) => (
          <button key={k} aria-pressed={filter === k} onClick={() => choose(k)}>
            {k}
            {k === "A un passo" ? " · " + near.length : ""}
          </button>
        ))}
      </div>
      <label className={css.search}>
        <Search size={17} />
        <input
          aria-label="Cerca per nome"
          placeholder="Cerca per nome"
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      {!visible.length && (
        <p role="status">
          {query
            ? "Nessun nome trovato."
            : filter === "A un passo"
              ? "Nessun atleta a una presenza dal premio."
              : filter === "Con bonus"
                ? "Nessun bonus in attesa."
                : "Nessun membro in questa stagione."}
        </p>
      )}
      {visible.map((a) => {
        const m = s.members[a.uid],
          p = a.a,
          bonuses = bonus(a);
        const used = a.entries.flatMap((e) => e.steps);
        const next = p.streak < 4 ? 4 : p.streak < 8 ? 8 : 12;
        return (
          <details key={a.uid} className={css.player}>
            <summary>
              <div className={css.line}>
                <Photo m={m} />
                <strong>
                  {m.name}
                  {m.coach ? " · Mister" : ""}
                  {!m.active ? " · inattivo" : ""}
                  {a.uid === d.me.id && <em>Tu</em>}
                </strong>
                {!m.coach && <b>{p.streak}/12</b>}
                <ChevronDown size={16} />
              </div>
              {!m.coach && (
                <div className={css.path}>
                  <div className={css.track} aria-hidden="true">
                    {Array.from({ length: 12 }, (_, i) => (
                      <i key={i} data-filled={i < p.streak} />
                    ))}
                  </div>
                  <span data-near={close(a)}>
                    {next === 12
                      ? "Immunità"
                      : money(next === 4 ? d.r.p.quarta : d.r.p.ottava)}{" "}
                    tra {next - p.streak}{" "}
                    {next - p.streak === 1 ? "presenza" : "presenze"}
                  </span>
                  {bonuses.length > 0 && <strong>{bonuses.join(" · ")}</strong>}
                </div>
              )}
            </summary>
            <div className={css.body}>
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
              {m.coach ? <p>Multe {a.stats.Multe}</p> : <Stats a={a} s={s} />}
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
            </div>
          </details>
        );
      })}
    </div>
  );
}
