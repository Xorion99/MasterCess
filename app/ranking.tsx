import { useRef } from "react";
import {
  Crown,
  ChevronDown,
  ArrowDownToLine,
  ChartNoAxesColumn,
  Trophy,
} from "lucide-react";
import { money, type Account, type Season } from "../domain";
import { Photo, Stats } from "./ui";
import css from "./ranking.module.css";

type Stat = keyof Account["stats"];
type Props = {
  s: Season;
  list: Account[];
  viewer: string;
  metric: string;
  change: (metric: string) => void;
};
function ShitIcon() {
  return (
    <svg width="34" height="34" aria-hidden="true" viewBox="0 0 48 48">
      <path
        fill="currentColor"
        d="M7 43Q-1 35 9 30Q4 22 15 19Q11 14 21 11L19 3Q36 7 33 18Q44 21 39 30Q50 36 41 43Z"
      />
      <path stroke="black" strokeWidth="4" d="M16 28l5 2m6 0 5-2" />
    </svg>
  );
}

export function Ranking({ s, list, viewer, metric, change }: Props) {
  const mine = useRef<HTMLDetailsElement>(null);
  if (!list.length) return <p>Nessun partecipante in questa stagione.</p>;
  const cash = metric === "KING & SHIT";
  const keys = Object.keys(list[0].stats) as Stat[];
  const value = (a: Account) => (cash ? a.rank : a.stats[metric as Stat]);
  const sorted = [...list].sort(
    (a, b) => (value(a) - value(b)) * (cash ? 1 : -1),
  );
  const highest = value(cash ? sorted[sorted.length - 1] : sorted[0]);
  const position = (a: Account) =>
    sorted.findIndex((x) => value(x) === value(a)) + 1;
  const format = (a: Account) => (cash ? money(a.rank) : value(a));
  const self = sorted.find((a) => a.uid === viewer);
  const group = (key: Stat) =>
    key === "Fedeltà"
      ? Math.max(...list.map((a) => a.a.best))
      : list.reduce((sum, a) => sum + a.stats[key], 0);
  function leaders(score: number) {
    const tied = sorted.filter((a) => value(a) === score);
    if (cash && list.length === 1) return <span>Titolo in attesa</span>;
    if (!cash && score === 0) return <span>Nessun risultato</span>;
    if (tied.length === 1) return <span>{s.members[tied[0].uid].name}</span>;
    return (
      <details key={metric + score}>
        <summary>
          {tied.length} a pari merito <ChevronDown size={15} />
        </summary>
        {tied.map((a) => (
          <div key={a.uid}>{s.members[a.uid].name}</div>
        ))}
      </details>
    );
  }
  return (
    <div className={css.ranking}>
      <div className={css.top}>
        {cash ? (
          ["KING", "SHIT"].map((title, i) => {
            const score = i ? highest : value(sorted[0]);
            return (
              <div className={css.card} key={title}>
                <div className={css.title}>
                  {i ? <ShitIcon /> : <Crown size={32} aria-hidden="true" />}
                  {title}
                </div>
                <small>{i ? "Lo sponsor della cena" : "Il più virtuoso"}</small>
                <strong>{money(score)}</strong>
                {leaders(score)}
              </div>
            );
          })
        ) : (
          <>
            <div className={css.card}>
              <div className={css.title}>
                <Trophy size={24} />
                In testa
              </div>
              <strong>{highest}</strong>
              {leaders(highest)}
            </div>
            <div className={css.card}>
              <div className={css.title}>
                <ChartNoAxesColumn size={24} />
                Gruppo
              </div>
              <strong>{group(metric as Stat)}</strong>
              <span>
                {metric === "Fedeltà"
                  ? "Record di presenze consecutive"
                  : metric + " · totale"}
              </span>
            </div>
          </>
        )}
      </div>
      <div className={css.controls}>
        <select
          aria-label="Classifica"
          value={metric}
          onChange={(e) => change(e.target.value)}
        >
          {["KING & SHIT", ...keys].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        {self && (
          <button
            aria-label={"Vai alla tua posizione, numero " + position(self)}
            onClick={() => {
              const el = mine.current;
              if (el) {
                el.open = true;
                el.querySelector("summary")?.focus({ preventScroll: true });
                el.scrollIntoView({ block: "start" });
              }
            }}
          >
            Tu · #{position(self)} <ArrowDownToLine size={16} />
          </button>
        )}
      </div>
      <p className={css.hint}>
        {cash
          ? "Multe nette dalla più bassa alla più alta. Esclusi cibo e maggiorazioni."
          : metric === "Fedeltà"
            ? "Record di presenze consecutive nel ciclo."
            : "Dal valore più alto al più basso."}
      </p>
      {sorted.map((a) => {
        const m = s.members[a.uid],
          isMe = a.uid === viewer;
        return (
          <details
            className={css.entry}
            key={a.uid}
            ref={isMe ? mine : undefined}
            data-self={isMe}
          >
            <summary>
              <span className={css.number}>#{position(a)}</span>
              <Photo m={m} />
              <div className={css.player}>
                <div>
                  {m.name}
                  {isMe && <em>Tu</em>}
                  {m.coach ? " · Mister" : ""}
                  {!m.active ? " · inattivo" : ""}
                </div>
                <div className={css.track} aria-hidden="true">
                  <div
                    style={{
                      width: highest ? (value(a) * 100) / highest + "%" : "0%",
                    }}
                  />
                </div>
              </div>
              <strong>{format(a)}</strong>
              <ChevronDown size={16} />
            </summary>
            <div className={css.stats}>
              <Stats a={a} s={s} />
            </div>
          </details>
        );
      })}
      <details className={css.group}>
        <summary>
          <ChartNoAxesColumn size={18} />
          Statistiche di gruppo
          <ChevronDown size={18} />
        </summary>
        {keys.map((k) => (
          <button
            key={k}
            onClick={() => {
              change(k);
              window.scrollTo(0, 0);
            }}
          >
            {k === "Fedeltà" ? "Record fedeltà" : k}
            <b>{group(k)}</b>
          </button>
        ))}
      </details>
    </div>
  );
}
