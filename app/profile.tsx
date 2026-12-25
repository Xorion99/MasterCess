import {
  Clock3,
  Crown,
  Drama,
  Flame,
  LogOut,
  ReceiptText,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { money, type Account } from "../domain";
import { Ledger, Photo, StatsDetails, type Act, type Data } from "./ui";
import css from "./profile.module.css";

function Attendance({ account }: { account: Account }) {
  const { stats, total } = account;
  const count = stats.Presenze;
  const ratio = total ? count / total : 0;
  return (
    <div className={css.attendance}>
      <div className={css.donut}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" stroke="#33414f" />
          <circle
            cx="60"
            cy="60"
            r="52"
            stroke="currentColor"
            pathLength={100}
            strokeDasharray={`${100 * ratio} 100`}
            transform="rotate(-90 60 60)"
          />
        </svg>
        <div>
          <strong>{total ? Math.round(ratio * 100) + "%" : "—"}</strong>
          Frequenza
        </div>
      </div>
      <div className={css.counts}>
        <div>
          Presenze <strong>{count}</strong>
        </div>
        <div>
          Assenze <strong>{total - count}</strong>
        </div>
        <div>
          Sessioni <strong>{total}</strong>
        </div>
      </div>
    </div>
  );
}

function Loyalty({ account }: { account: Account }) {
  const { streak, best } = account.a;
  const next = streak < 4 ? 4 : streak < 8 ? 8 : 12;
  return (
    <div className={css.panel}>
      <div className={css.title}>
        <Flame size={20} />
        Fedeltà <small>Record {best}</small>
      </div>
      <div className={css.series}>
        <strong>{streak}</strong> / 12 consecutive
      </div>
      <div className={css.track} aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} data-filled={i < streak} />
        ))}
      </div>
      <div className={css.marks}>
        <span>4ª · Vita</span>
        <span>8ª · Super vita</span>
        <span>12ª · Immunità</span>
      </div>
      <p>
        {next - streak === 1
          ? "Manca 1 presenza"
          : "Mancano " + (next - streak) + " presenze"}{" "}
        {next === 4
          ? "alla Vita"
          : next === 8
            ? "alla Super vita"
            : "all’immunità"}
      </p>
    </div>
  );
}

function Awards({ stats }: { stats: Account["stats"] }) {
  const awards = [
    ["MVP", Crown, "#f8cd4a"],
    ["Eroe", Zap, "#65dfc1"],
    ["Pagliaccio", Drama, "#c0a4ff"],
  ] as const;
  const max = Math.max(1, ...awards.map(([key]) => stats[key]));
  return (
    <div className={css.panel}>
      <div className={css.title}>Premi e verdetti</div>
      {awards.map(([key, Icon, color]) => (
        <div key={key} className={css.bar}>
          <Icon size={18} color={color} />
          {key}
          <div aria-hidden="true">
            <div
              style={{
                background: color,
                width: (stats[key] * 100) / max + "%",
              }}
            />
          </div>
          <strong>{stats[key]}</strong>
        </div>
      ))}
    </div>
  );
}

export function Profile({
  d,
  account: a,
  act,
}: {
  d: Data;
  account?: Account;
  act: Act;
}) {
  const { me, s, sound } = d;
  const Speaker = sound ? Volume2 : VolumeX;
  return (
    <div className={css.profile}>
      <div className={css.hero}>
        <div className={css.player}>
          <Photo m={me} />
          <div>
            <small>{me.coach ? "Mister" : "Atleta"}</small>
            <strong>{me.name}</strong>
          </div>
        </div>
        {a && !me.coach && <Attendance account={a} />}
      </div>
      <div className={css.controls}>
        <button
          aria-pressed={sound}
          onClick={() =>
            act({
              action: "prefs",
              data: null,
              ...{ sound: !sound, seen: d.seen },
            })
          }
        >
          <Speaker size={17} />
          Audio {sound ? "attivo" : "spento"}
        </button>
        <button onClick={() => act({ action: "logout" })}>
          <LogOut size={17} />
          Esci
        </button>
      </div>
      {a && s && (
        <>
          <div className={css.grid}>
            {!me.coach && (
              <>
                <Awards stats={a.stats} />
                <Loyalty account={a} />
              </>
            )}
          </div>
          <div className={css.metrics}>
            <div>
              <ReceiptText size={17} /> Multe<strong>{a.stats.Multe}</strong>
            </div>
            {!me.coach && (
              <div>
                <Clock3 size={17} /> Ritardi<strong>{a.stats.Ritardi}</strong>
              </div>
            )}
            <div>
              Da saldare<strong>{money(a.debt)}</strong>
            </div>
          </div>
          <details>
            <summary>Storico, bonus e risparmi</summary>
            <StatsDetails a={a} s={s} />
          </details>
          <h3>Addebiti</h3>
          <Ledger key={s.id} a={a} s={s} />
        </>
      )}
    </div>
  );
}
