import { expect, test } from "vitest";
import {
  assess,
  athleteIds,
  startRows,
  loyaltyNotices,
  blank,
  initial,
  defaults,
  hour,
  stamp,
  account,
  settlement,
  calendar,
  type Row,
  type Season,
  type Game,
} from "../domain";
const t = stamp("2026-03-27T21:30"),
  week = 168 * hour;
const present: Row = { ...blank(), status: "Presente" },
  abs: Row = { ...blank(), status: "Assente", poll: "Confermato" };
const ev = (...codes: string[]) =>
  codes.map((code, i) => ({ code, id: String(i) }));
function run(r: Partial<Row>, p = {}, coach = false) {
  return assess({ ...initial(), ...p }, { ...present, ...r }, coach, t);
}
const net = (r: ReturnType<typeof assess>) => r.fines.map((f) => f.net);
test.each([
  [5, 0],
  [6, 100],
  [10, 100],
  [11, 200],
  [15, 200],
  [16, 300],
])("R01–02 +%i", (m, v) =>
  expect(net(run({ arrival: t + m * 60000 }))).toEqual([v]),
);
test.each([
  [30, 180, 0],
  [13, 179, 100],
  [7, 10, 0],
  [20, null, 300],
  [5, 180, 0],
])("R03–06 %i", (m, n, v) => {
  const r = run({
    arrival: t + m! * 60000,
    notice: n ? t - n * 60000 : undefined,
  });
  expect(net(r)).toEqual([v]);
  expect(r.a.last).toBe(n && m! > 5 ? t : 0);
});
test("R07–10 DST", () => {
  const r = { arrival: t + 13 * 60000, notice: t - 3 * hour };
  expect(net(run(r, { next: t + 60000 }))).toEqual([200]);
  expect(net(run(r, { next: t }))).toEqual([0]);
  expect(net(run(r, {}, true))).toEqual([200]);
  expect(run(r).a.next).toBe(stamp("2026-04-03T22:30"));
  for (const n of [180, 179])
    expect(
      net(
        assess(
          initial(),
          { ...present, arrival: t - 70 * 60000, notice: t - (90 + n) * 60000 },
          false,
          t - 90 * 60000,
        ),
      ),
    ).toEqual([n === 180 ? 0 : 200]);
});
test("A01–06", () => {
  expect(run({ ...abs, poll: "Assente" }, { streak: 3 }).a.streak).toBe(0);
  for (const n of [180, 179, 0])
    expect(net(run({ ...abs, notice: n ? t - n * 60000 : undefined }))).toEqual(
      [n === 180 ? 0 : n ? 100 : 300],
    );
  expect(net(run({ ...abs, notice: t }, { next: t + 1 }))).toEqual([300]);
  expect(() => run({ ...abs, poll: "Ignoto" })).toThrow();
});
const pair = { events: ev("PHENOMENON", "UNDER_NET") };
test("B01–12", () => {
  expect(net(run(pair, { hero: true }))).toEqual([25, 150]);
  const win = assess(
    initial(),
    { ...present, ...pair },
    false,
    t,
    defaults,
    true,
    true,
  );
  expect(net(win)).toEqual([50, 300]);
  expect(
    net(run({ arrival: t + hour, events: ev("CHALLENGE") }, win.a)),
  ).toEqual([0, 0]);
  expect(run({ ...abs, notice: t - 4 * hour }, win.a).a.mvp).toBe(true);
  expect(net(run(abs, win.a))).toEqual([0]);
  expect(net(run(abs, { hero: true }))).toEqual([150]);
  expect(net(run(pair, { life: true }))).toEqual([0, 300]);
  expect(run({ clown: "Vita" }).a.life).toBe(true);
  expect(net(run({ clown: "Multa" }))).toEqual([200]);
  expect(net(run({ clown: "Pareggio" }))).toEqual([]);
  expect(run(abs, { life: true }).a.life).toBe(true);
  expect(run({}, win.a).a.mvp).toBe(false);
  expect(net(run(pair, { hero: true, life: true, streak: 3 }))).toEqual([
    0, 50,
  ]);
});
test("L01–07", () => {
  expect(
    net(
      run(
        { events: ev("PHENOMENON", "CHALLENGE", "CHALLENGE") },
        { streak: 3 },
      ),
    ),
  ).toEqual([0, 0, 50]);
  expect(net(run(pair, { streak: 7 }))).toEqual([0, 50]);
  const r = run(
    { events: ev("UNDER_NET", "CHALLENGE"), clown: "Multa" },
    { streak: 11 },
  );
  expect(net(r)).toEqual([0, 50, 0]);
  expect(r.a.streak).toBe(0);
  expect(run(abs, { streak: 11 }).a.cycles).toBe(0);
  expect(run({ arrival: t + hour }, { streak: 3 }).streak).toBe(4);
  expect(
    run({ events: ev("CHALLENGE") }, { hero: true, streak: 3 }).credit,
  ).toBe(75);
  expect(run({}, { streak: 11 }, true).streak).toBe(0);
});
test("C01–06", () => {
  for (const outcome of [
    "Rifiutato",
    "Raddoppio perso",
    "Raddoppio vinto",
  ] as const)
    expect(net(run({ events: [{ ...ev("CHALLENGE")[0], outcome }] }))).toEqual([
      outcome === "Rifiutato" ? 50 : outcome === "Raddoppio perso" ? 100 : 0,
    ]);
  expect(net(run({ events: ev("VS_COACH_LOSS") }))).toEqual([50]);
  expect(
    net(
      run(
        {
          events: ev("COACH_CHALLENGE_LOSS", ...Array(3).fill("COACH_ACE")),
          phrase: "No",
        },
        {},
        true,
      ),
    ),
  ).toEqual([300, 100, 100, 100, 100]);
  expect(net(run({ phrase: "Sì" }, {}, true))).toEqual([]);
});
function season() {
  return {
    id: "s",
    name: "s",
    start: t,
    end: t + week * 12,
    open: {},
    members: {},
    food: {},
    voids: {},
    payments: [],
    games: [0, 0.4, 1, 2].map((d, i): Game => ({
      id: String(i),
      t: t + d * week,
      rules: defaults,
      rows: { u: { ...present, events: i ? [] : ev("UNDER_NET") } },
      coach: { u: false },
      state: "Chiusa",
      hero: "",
      mvp: "",
    })),
  } as Season;
}
test("P01–12 replay", () => {
  const s = season(),
    read = () => account(s, "u");
  expect(read().extra).toBe(200);
  expect(read()).toEqual(read());
  s.voids["2:u:extra"] = "errore";
  expect(read().debt).toBe(400);
  s.food["0:u:0"] = t + hour;
  expect(read()).toMatchObject({ cash: 0, rank: 0, debt: 0 });
  s.food = {};
  s.payments.push({
    amount: 300,
    t: t + hour,
    id: "p",
    uid: "u",
    changes: [],
    by: "a",
  });
  expect(read()).toMatchObject({ rank: 300, debt: 0, extra: 0 });
  s.games[0].rows.u.events = [];
  expect(read().credit).toBe(300);
  for (const n of [100, 400]) expect(() => settlement(325, n)).toThrow();
  expect(() => settlement(325, 325)).not.toThrow();
  s.open.u = {
    cash: 500,
    rank: 1000,
    debt: 700,
    extra: 200,
    cut: t,
    at: t,
    hero: false,
    mvp: false,
    life: false,
    streak: 0,
  };
  s.games = [];
  s.payments = [];
  expect(read()).toMatchObject({ debt: 700, cash: 500, rank: 1000 });
});
test("S08", () => {
  const s = season();
  s.games.push(...calendar(s, defaults, t).map((t) => ({ ...s.games[0], t })));
  expect(calendar(s, defaults, t)).toEqual([]);
});
test("S01–02 snapshot e correzione di una presenza con replay", () => {
  const s = season();
  s.games[0].hero = "u";
  s.games[1].rows.u.events = ev("UNDER_NET");
  s.games[2].rows.u.events = ev("UNDER_NET");
  const first = account(s, "u");
  expect(first.results["1"].fines[0].net).toBe(150);
  s.games[1].rows.u = { ...abs, poll: "Assente" };
  const revised = account(s, "u");
  expect(revised.results["2"].fines[0].net).toBe(150);
  expect(revised.a.streak).toBe(2);
  expect(first.results["1"].fines[0].net).toBe(150);
});
test("Gli sconti non eccedono il residuo in ogni ciclo, con centesimi dispari", () => {
  for (let streak = 0; streak < 12; streak++)
    for (const price of [0, 1, 25, 51, 100, 301, 1001]) {
      const rules = structuredClone(defaults);
      rules.types.PHENOMENON.price = price;
      const result = assess(
        { ...initial(), streak, hero: true, life: true },
        { ...present, events: ev("PHENOMENON", "PHENOMENON", "UNDER_NET") },
        false,
        t,
        rules,
      );
      for (const f of result.fines) {
        expect(f.net).toBeGreaterThanOrEqual(0);
        expect(f.base - f.net).toBe(
          f.steps.reduce((v, s) => v + s.discount, 0),
        );
        for (const step of f.steps)
          expect(step.discount).toBeLessThanOrEqual(step.before);
      }
      if (streak === 0 && price)
        expect(result.fines[1].net).toBe(Math.ceil(price / 2));
    }
});
test("Credito manuale: vincoli per episodio e residuo", () => {
  expect(net(run({ ...pair, allocation: { "1": 75 } }, { streak: 3 }))).toEqual(
    [50, 225],
  );
  expect(() =>
    run({ ...pair, allocation: { "0": 51 } }, { streak: 3 }),
  ).toThrow();
  expect(() =>
    run({ ...pair, allocation: { "1": 101 } }, { streak: 3 }),
  ).toThrow();
});
test("Avviso di ritardo non sconta una successiva assenza", () => {
  const r = run({ ...abs, notice: t - hour * 5, noticeFor: "Ritardo" });
  expect(net(r)).toEqual([300]);
  expect(r.a.last).toBe(0);
});
test("Riconoscimenti storici cumulativi senza bonus, assenze o multe aggiuntive", () => {
  const s = season();
  s.open.u = {
    cash: 250,
    debt: 0,
    rank: 250,
    extra: 0,
    at: t - 1,
    cut: t - 1,
    streak: 0,
    mvp: false,
    hero: false,
    life: false,
    mvpCount: 3,
    heroCount: 1,
    clownCount: 1,
  };
  s.games = s.games.slice(0, 1);
  s.games[0].mvp = "u";
  const a = account(s, "u");
  expect(a.stats).toMatchObject({
    MVP: 4,
    Eroe: 1,
    Pagliaccio: 1,
    Presenze: 1,
    Multe: 1,
  });
  expect(a).toMatchObject({ total: 1, cash: 250, debt: 300, rank: 550 });
  expect(a.results["0"].active).toEqual([]);
  s.games = [];
  expect(account(s, "u")).toMatchObject({
    total: 0,
    debt: 0,
    a: { mvp: false, hero: false, life: false },
    stats: { MVP: 3, Eroe: 1, Pagliaccio: 1 },
  });
});
test("Avvio con tutti assenti anche se confermati, senza sovrascrivere presenze salvate", () => {
  const coach = { mister: true };
  const rows = startRows(
    {
      mister: blank(),
      u: blank(),
      v: { ...blank(), poll: "Assente" },
      w: abs,
      x: { ...blank(), poll: "Confermato" },
      y: { ...blank(), status: "Presente", lateBand: "medium" },
    },
    coach,
  );
  expect(athleteIds({ rows, coach })).toEqual(["u", "v", "w", "x", "y"]);
  expect(rows.mister.status).toBe("Presente");
  expect(rows.x).toMatchObject({ status: "Assente", poll: "Confermato" });
  expect(rows.y).toMatchObject({ status: "Presente", lateBand: "medium" });
  expect(rows.u).toMatchObject({ status: "Assente", poll: "Ignoto" });
  expect(rows.v.status).toBe("Assente");
  expect(rows.w.status).toBe("Assente");
});
test("Notifiche di fedeltà solo alla chiusura, una per traguardo e senza storico", () => {
  const s = season();
  s.games = Array.from({ length: 12 }, (_, i) => ({
    ...s.games[0],
    id: String(i),
    t: t + i * hour * 24,
  }));
  const notices = () => loyaltyNotices(s, account(s, "u"));
  expect(notices().map((x) => x.net)).toEqual([4, 8, 12]);
  expect(notices()).toEqual(notices());
  s.games[3].history = true;
  s.games[11].state = "Live";
  expect(notices().map((x) => x.net)).toEqual([8]);
  s.games[2].rows = { u: abs };
  expect(notices().map((x) => x.net)).toEqual([4, 8]);
});
test("Fasce senza orari inventati, jolly e tariffe della sessione", () => {
  for (const [lateBand, value] of [
    ["tolerance", 0],
    ["mild", 100],
    ["medium", 200],
    ["severe", 300],
  ] as const)
    expect(net(run({ lateBand }))).toEqual([value]);
  expect(net(run({ lateBand: "medium", notice: t - hour }))).toEqual([100]);
  expect(net(run({ lateBand: "severe", notice: t - 3 * hour }))).toEqual([0]);
  expect(
    net(run({ lateBand: "severe", notice: t - 3 * hour }, {}, true)),
  ).toEqual([300]);
  expect(() => run({ lateBand: "medium", notice: t + 16 * 60000 })).toThrow();
  expect(() => run({ ...abs, lateBand: "mild" })).toThrow();
  expect(() => run({ lateBand: "mild", arrival: t + 600000 })).toThrow();
  const s = season();
  s.games = s.games.slice(0, 1);
  s.games[0].rows.u = { ...present, lateBand: "medium" };
  s.games[0].rules = { ...defaults, p: { ...defaults.p, medio: 225 } };
  expect(account(s, "u")).toMatchObject({ debt: 225, stats: { Ritardi: 1 } });
});
test("Assenza senza motivo con decisione esplicita", () => {
  expect(net(run({ ...abs, poll: "Ignoto", decision: "Esente" }))).toEqual([]);
  expect(
    net(
      run({
        ...abs,
        poll: "Nessuna risposta",
        decision: "Applica tariffa",
        reason: "",
      }),
    ),
  ).toEqual([300]);
});
