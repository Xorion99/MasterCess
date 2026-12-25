import {
  ArrowUpRight,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  List,
  CalendarDays,
} from "lucide-react";
import { local, when, type Game } from "../domain";
import { Form, DateField, date, type Act } from "./ui";
import css from "./sessions.module.css";

const states = ["Prevista", "Live", "Chiusa", "Annullata"] as const;
type Props = {
  games: Game[];
  now: number;
  can: boolean;
  act: Act;
  cursor?: number;
  move: (t: number) => void;
  filter: string | null;
  choose: (filter: string | null) => void;
  test: () => void;
  view: (id: string) => void;
};
const day = (t: number) => local(t).setLocale("it");
export function Sessions({
  games,
  now,
  can,
  act,
  cursor,
  move,
  filter,
  choose,
  test,
  view,
}: Props) {
  const live = games.filter((g) => g.state === "Live");
  const planned = games.filter((g) => g.state === "Prevista");
  const upcoming = planned.find((g) => g.t >= now);
  const pending = planned.filter((g) => g.t < now);
  const last = games.filter((g) => g.state === "Chiusa").at(-1);
  const featured = live[0] ?? upcoming;
  const focus =
    cursor ?? featured?.t ?? pending[0]?.t ?? last?.t ?? games[0]?.t ?? now;
  const month = day(focus).startOf("month");
  const byDate = new Map<string, Game[]>();
  for (const g of games) {
    const key = day(g.t).toISODate()!;
    const group = byDate.get(key) ?? [];
    group.push(g);
    byDate.set(key, group);
  }
  const selected = byDate.get(day(focus).toISODate()!) ?? [];
  const filtered = games.filter((g) => !filter || g.state === filter);
  function row(g: Game) {
    return (
      <button
        className={css.row + " wide"}
        key={g.id}
        onClick={() => view(g.id)}
      >
        <span>{when(g.t)}</span>
        <strong data-state={g.state}>{g.state}</strong>
        <ChevronRight size={16} />
      </button>
    );
  }
  function jump(step: number) {
    const target = month.plus({ months: step });
    move(
      games.find((g) => day(g.t).hasSame(target, "month"))?.t ??
        target.toMillis(),
    );
  }
  return (
    <div className={css.sessions}>
      <div className={css.highlights}>
        {featured ? (
          <button className={css.hero} onClick={() => view(featured.id)}>
            <span>
              {featured.state === "Live" ? "In corso" : "Prossima sessione"}{" "}
              <ArrowUpRight size={18} />
            </span>
            <strong>{day(featured.t).toFormat("cccc d LLLL")}</strong>
            <time>{day(featured.t).toFormat("HH:mm")}</time>
          </button>
        ) : (
          <p className={css.empty}>Nessun allenamento in programma</p>
        )}
        {last && (
          <button className={css.last} onClick={() => view(last.id)}>
            <CalendarCheck />
            <span>
              Ultima conclusa<strong>{when(last.t)}</strong>
            </span>
            <ChevronRight size={18} />
          </button>
        )}
      </div>
      {live.slice(1).map(row)}
      {live.length > 0 && upcoming && row(upcoming)}
      {pending.length > 0 && (
        <div>
          <small>Da verificare</small>
          {row(pending[0])}
          {pending.length > 1 && (
            <details>
              <summary>Altre da verificare ({pending.length - 1})</summary>
              {pending.slice(1).map(row)}
            </details>
          )}
        </div>
      )}
      <div className={css.calendar}>
        <div className={css.head}>
          {filter === null ? (
            <>
              <button aria-label="Mese precedente" onClick={() => jump(-1)}>
                <ChevronLeft size={19} />
              </button>
              <strong aria-live="polite">{month.toFormat("LLLL yyyy")}</strong>
              <button aria-label="Mese successivo" onClick={() => jump(1)}>
                <ChevronRight size={19} />
              </button>
            </>
          ) : (
            <strong>Tutte le sessioni</strong>
          )}
          <button
            className={css.toggle}
            onClick={() => choose(filter === null ? "" : null)}
          >
            {filter === null ? (
              <>
                <List size={17} />
                Elenco
              </>
            ) : (
              <>
                <CalendarDays size={17} />
                Calendario
              </>
            )}
          </button>
        </div>
        {filter === null ? (
          <>
            <div className={css.days}>
              {["Lu", "Ma", "Me", "Gi", "Ve", "Sa", "Do"].map((x) => (
                <span key={x}>{x}</span>
              ))}
              {Array.from({ length: month.daysInMonth! }, (_, i) => {
                const d = month.plus({ days: i });
                const items = byDate.get(d.toISODate()!) ?? [];
                const label = d.toFormat("cccc d LLLL yyyy");
                return (
                  <button
                    key={i}
                    style={
                      i === 0 ? { gridColumnStart: month.weekday } : undefined
                    }
                    aria-label={[
                      label,
                      ...items.map(
                        (g) => g.state + " " + day(g.t).toFormat("HH:mm"),
                      ),
                    ].join(", ")}
                    aria-current={
                      d.hasSame(day(now), "day") ? "date" : undefined
                    }
                    aria-pressed={
                      items.length > 0 && d.hasSame(day(focus), "day")
                    }
                    disabled={!items.length}
                    onClick={() => {
                      move(items[0].t);
                      if (items.length === 1) view(items[0].id);
                    }}
                  >
                    {i + 1}
                    <span>
                      {Array.from(new Set(items.map((g) => g.state))).map(
                        (x) => (
                          <i key={x} data-state={x} />
                        ),
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className={css.legend}>
              {states.map((x) => (
                <span key={x}>
                  <i data-state={x} />
                  {x}
                </span>
              ))}
            </div>
            {selected.length > 1 && selected.map(row)}
            {!games.some((g) => day(g.t).hasSame(month, "month")) && (
              <p>Nessuna sessione questo mese.</p>
            )}
          </>
        ) : (
          <>
            <select
              aria-label="Stato"
              value={filter}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">Tutti gli stati</option>
              {states.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            {filtered.length ? filtered.map(row) : <p>Nessuna sessione.</p>}
          </>
        )}
      </div>
      {can && (
        <div className={css.tools}>
          <details>
            <summary>+ Allenamento</summary>
            <Form
              label="Programma"
              submit={(f) => {
                act({ action: "schedule", data: date(f, "t") });
              }}
            >
              <DateField label="Inizio" k="t" />
            </Form>
          </details>
          <button onClick={test}>
            <FlaskConical size={16} />
            Sessione test
          </button>
        </div>
      )}
    </div>
  );
}
