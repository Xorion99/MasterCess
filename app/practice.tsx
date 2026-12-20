import { useState } from "react";
import {
  blank,
  board,
  draft,
  local,
  when,
  type Rules,
  type Season,
  type Game,
} from "../domain";
import { Live } from "./live";
import { Summary, type Data, type Act } from "./ui";
import { Recap } from "./recap";

function nextGame(s: Season, rules: Rules, from: number): Game {
  const players = Object.values(s.members).filter((m) => m.active);
  return {
    id: crypto.randomUUID(),
    rules,
    state: "Live",
    t: from,
    rows: Object.fromEntries(
      players.map((m) => [m.id, { ...blank(), status: "Presente" }]),
    ),
    coach: Object.fromEntries(players.map((m) => [m.id, m.coach])),
    hero: "",
    mvp: "",
  };
}
export function Practice({ d, exit }: { d: Data; exit: () => void }) {
  const [s, setSeason] = useState(() => structuredClone(d.s!));
  const [g, start] = useState(() =>
    nextGame(s, d.r, Math.floor(Date.now() / 60000) * 60000),
  );
  const [result, show] = useState<Season>(),
    [finished, finish] = useState(false),
    [error, say] = useState("");
  const list = board(s);
  const simulate: Act = (cmd) => {
    try {
      const input = draft.parse(cmd.data);
      const missing = Object.keys(input.rows).filter(
        (id) => input.rows[id].status === "In attesa",
      );
      if (missing.length)
        throw Error(
          "Completa le presenze di " +
            missing.map((id) => s.members[id].name).join(", "),
        );
      const end: Game = {
        ...g,
        ...input,
        state: "Chiusa",
        closed: g.t + 4 * 3600000,
      };
      const copy = { ...s, games: [...s.games, end] };
      board(copy);
      show(copy);
      say("");
    } catch (e) {
      say(
        e instanceof Error && e.name !== "ZodError"
          ? e.message
          : "Controlla i dati inseriti.",
      );
    }
    window.scrollTo(0, 0);
  };
  const last = result?.games.at(-1);
  return (
    <>
      <div className="practice">
        <strong>TEST · Solo su questo dispositivo</strong>
        <button onClick={exit}>Esci dal test</button>
      </div>
      <p>
        {when(g.t)} · Parti dai dati della squadra. Tutte le modifiche
        spariscono quando esci o ricarichi la pagina.
      </p>
      {error && <p role="alert">{error}</p>}
      <div hidden={!!result}>
        <Live
          key={g.id}
          g={g}
          d={{ ...d, s }}
          list={list}
          act={simulate}
          simulation
        />
      </div>
      {result && last && (
        <>
          <h3>{finished ? "Test concluso" : "Anteprima di prova"}</h3>
          {finished ? (
            <>
              <Recap s={result} g={last} list={board(result)} test />
              <button
                onClick={() => {
                  setSeason(result);
                  start(
                    nextGame(
                      result,
                      d.r,
                      local(g.t).plus({ days: 1 }).toMillis(),
                    ),
                  );
                  show(undefined);
                  finish(false);
                  window.scrollTo(0, 0);
                }}
              >
                Simula il giorno successivo
              </button>
            </>
          ) : (
            <div className="row">
              <button onClick={() => show(undefined)}>Modifica prova</button>
              <button
                className="primary"
                onClick={() => {
                  finish(true);
                  window.scrollTo(0, 0);
                }}
              >
                Concludi test
              </button>
            </div>
          )}
          <Summary s={result} g={last} list={board(result)} />
        </>
      )}
    </>
  );
}
