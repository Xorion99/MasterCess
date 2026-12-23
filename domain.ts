import { z } from "zod";
import { DateTime } from "luxon";
export const zone = "Europe/Rome",
  hour = 3600000;
export const local = (t: number) => DateTime.fromMillis(t, { zone });
export const stamp = (v: string) => DateTime.fromISO(v, { zone }).toMillis();
export const when = (t: number) =>
  local(t).setLocale("it").toFormat("ccc dd LLL yyyy · HH:mm");
export const money = (c: number) =>
  (c / 100).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
export function check(
  value: unknown,
  message = "Dati non validi",
): asserts value {
  if (!value) throw Object.assign(Error(message), { name: "RuleError" });
}
const cents = z.int().min(0).max(10000000),
  positive = z.int().positive().max(10000),
  time = z.int().positive().max(4102444800000);
export const name = z.string().trim().min(2).max(50);
const kind = z.object({
  label: name,
  description: z.string().max(300),
  price: cents,
  coach: z.boolean(),
  challenge: z.boolean(),
  active: z.boolean(),
});
const type = (
  label: string,
  price: number,
  coach = false,
  challenge = false,
  description = "",
) => ({ label, price, coach, challenge, active: true, description });
export const catalog = {
  UNDER_NET: type(
    "Paste / Sotto rete",
    300,
    false,
    false,
    "Gesto offensivo sotto rete. Puoi portare da mangiare.",
  ),
  PHENOMENON: type(
    "Il Fenomeno",
    50,
    false,
    false,
    "Dice «Facile!» e poi sbaglia.",
  ),
  CHALLENGE: type("Sfida persa", 50, false, true),
  VS_COACH_LOSS: type("Contro il mister", 50, false, true),
  COACH_CHALLENGE_LOSS: type("Voi contro di me", 300, true, true),
  COACH_ACE: type("Paradise · Ace subito", 100, true),
  COACH_DEMO: type("Maestro di tecnica… forse", 100, true),
};
export const params = {
  tolleranza: 5,
  secondaFascia: 10,
  terzaFascia: 15,
  lieve: 100,
  medio: 200,
  grave: 300,
  orePreavviso: 3,
  sconto: 100,
  assenza: 300,
  assenzaAvvisata: 100,
  oreJolly: 168,
  pagliaccio: 200,
  frase: 100,
  raddoppio: 100,
  quarta: 100,
  ottava: 300,
  maggiorazione: 100,
  oreScatto: 168,
};
export const rules = z
  .object({
    version: positive,
    p: z.object(
      Object.fromEntries(Object.keys(params).map((k) => [k, cents])) as Record<
        keyof typeof params,
        typeof cents
      >,
    ),
    types: z.record(z.string().regex(/^[A-Z][A-Z_0-9]{1,39}$/), kind),
    days: z.array(z.int().min(1).max(7)).min(1).max(7),
    clock: z.iso.time({ precision: -1 }),
  })
  .refine(
    ({ p, types }) =>
      p.tolleranza < p.secondaFascia &&
      p.secondaFascia < p.terzaFascia &&
      p.oreJolly &&
      p.oreScatto &&
      p.assenzaAvvisata <= p.assenza &&
      Object.keys(catalog).every((k) => types[k]),
  );
export type Rules = z.infer<typeof rules>;
export const defaults: Rules = {
  version: 1,
  p: params,
  types: catalog,
  days: [1, 5],
  clock: "21:30",
};
export const order = ["Immunità", "Eroe", "Vita", "Credito"];
export function lateBands(p: Rules["p"]) {
  return {
    tolerance: {
      label: "In tolleranza",
      range: "Entro " + p.tolleranza + " min",
      price: 0,
      max: p.tolleranza,
    },
    mild: {
      label: "Ritardo lieve",
      range: p.tolleranza + 1 + "–" + p.secondaFascia + " min",
      price: p.lieve,
      max: p.secondaFascia,
    },
    medium: {
      label: "Ritardo medio",
      range: p.secondaFascia + 1 + "–" + p.terzaFascia + " min",
      price: p.medio,
      max: p.terzaFascia,
    },
    severe: {
      label: "Ritardo importante",
      range: "Da " + (p.terzaFascia + 1) + " min",
      price: p.grave,
      max: Infinity,
    },
  };
}
export const row = z.object({
  lateBand: z.enum(["tolerance", "mild", "medium", "severe"]).optional(),
  poll: z.enum(["Ignoto", "Confermato", "Assente", "Nessuna risposta"]),
  status: z.enum(["In attesa", "Presente", "Assente"]),
  notice: time.optional(),
  noticeFor: z.enum(["Ritardo", "Assenza"]).optional(),
  arrival: time.optional(),
  decision: z.enum(["Esente", "Applica tariffa"]).optional(),
  reason: z.string().max(300).optional(),
  phrase: z.enum(["Sì", "No"]).optional(),
  clown: z.enum(["Vita", "Multa", "Pareggio"]).optional(),
  order: z
    .array(z.string())
    .length(4)
    .refine((a) => order.every((k) => a.includes(k))),
  allocation: z.record(z.string(), cents).optional(),
  events: z
    .array(
      z.object({
        id: z.uuid(),
        code: z.string().max(40),
        outcome: z
          .enum(["Persa", "Raddoppio perso", "Raddoppio vinto", "Rifiutato"])
          .optional(),
      }),
    )
    .max(500),
});
export type Row = z.infer<typeof row>;
export const blank = (): Row => ({
  status: "In attesa",
  poll: "Ignoto",
  order,
  events: [],
});
export const draft = z.object({
  rows: z.record(z.uuid(), row),
  hero: z.union([z.uuid(), z.literal("")]),
  mvp: z.union([z.uuid(), z.literal("")]),
});
export type Draft = z.infer<typeof draft>;
export type Game = Draft & {
  id: string;
  t: number;
  state: "Prevista" | "Live" | "Chiusa" | "Annullata";
  key?: string;
  manual?: boolean;
  history?: boolean;
  coach: Record<string, boolean>;
  rules: Rules;
  closed?: number;
  reason?: string;
};
const historicCount = z.int().min(0).max(10000).optional();
export const opening = z.object({
  mvpCount: historicCount,
  heroCount: historicCount,
  clownCount: historicCount,
  cash: cents,
  debt: cents,
  rank: cents,
  extra: cents,
  at: time,
  cut: time,
  last: time.optional(),
  available: time.optional(),
  streak: z.int().min(0).max(11),
  hero: z.boolean(),
  mvp: z.boolean(),
  life: z.boolean(),
});
export type Member = {
  id: string;
  name: string;
  active: boolean;
  coach: boolean;
  admin: boolean;
  photo: string | null;
  since: number;
};
export type Season = {
  id: string;
  name: string;
  start: number;
  end: number;
  members: Record<string, Member>;
  games: Game[];
  open: Record<string, z.infer<typeof opening>>;
  payments: {
    id: string;
    uid: string;
    t: number;
    amount: number;
    by: string;
    changes: { delta: number; reason: string; by: string; t: number }[];
  }[];
  food: Record<string, number>;
  voids: Record<string, string>;
  global?: { amount: number; note: string };
  selection?: { king: string; shit: string; dinner: string };
  final?: { king: string; shit: string; dinner: string };
};
export function calendar(s: Season, r: Rules, now: number) {
  const list: number[] = [];
  for (
    let day = local(Math.max(now, s.start)).startOf("day");
    day.toMillis() <= Math.min(s.end, now + 56 * 24 * hour);
    day = day.plus({ days: 1 })
  ) {
    const t = stamp(day.toISODate() + "T" + r.clock);
    if (
      t >= now &&
      t <= s.end &&
      r.days.includes(day.weekday) &&
      !s.games.some((g) => g.key === day.toISODate() || g.t === t)
    )
      list.push(t);
  }
  return list;
}
export function initial() {
  return {
    streak: 0,
    best: 0,
    cycles: 0,
    last: 0,
    next: 0,
    hero: false,
    mvp: false,
    life: false,
  };
}
export type Progress = ReturnType<typeof initial>;
export function assess(
  old: Progress,
  r: Row,
  coach: boolean,
  t: number,
  rule = defaults,
  hero = false,
  mvp = false,
  close = t + 24 * hour,
) {
  const p = rule.p,
    a = { ...old },
    here = r.status === "Presente";
  check(!r.lateBand || !r.arrival, "Specifica solo la fascia di ritardo");
  const band = r.lateBand ? lateBands(p)[r.lateBand] : undefined;
  if (band && r.notice && r.noticeFor !== "Assenza")
    check(
      r.notice < t + (band.max + 1) * 60000,
      "Avviso successivo alla fascia di ritardo",
    );
  check(r.status !== "In attesa", "Completa le presenze");
  check(
    here ||
      (!r.events.length &&
        !r.arrival &&
        !band &&
        !r.clown &&
        !hero &&
        !mvp &&
        !r.phrase),
    "Verifica eventi e premi degli assenti",
  );
  check(coach ? !hero && !mvp && !r.clown : !r.phrase, "Ruolo incompatibile");
  check(
    !r.notice ||
      r.notice <= (r.noticeFor === "Assenza" ? close : r.arrival || close),
    "Avviso successivo all’evento",
  );
  check(
    !r.arrival || (r.arrival >= t && r.arrival <= close),
    "Arrivo fuori sessione",
  );
  const fine = (
    id: string,
    code: string,
    label: string,
    base: number,
    challenge = false,
  ) => ({
    id,
    code,
    label,
    base,
    net: base,
    challenge,
    steps: [] as {
      bonus: string;
      before: number;
      discount: number;
      after: number;
    }[],
  });
  const fines: ReturnType<typeof fine>[] = [];
  function reduce(f: ReturnType<typeof fine>, bonus: string, discount: number) {
    check(discount >= 0 && discount <= f.net, "Allocazione non valida");
    const before = f.net;
    f.net -= discount;
    if (discount) f.steps.push({ bonus, before, discount, after: f.net });
  }
  const minutes = Math.floor(((r.arrival || t) - t) / 60000);
  const late =
    band?.price ??
    (minutes <= p.tolleranza
      ? 0
      : minutes <= p.secondaFascia
        ? p.lieve
        : minutes <= p.terzaFascia
          ? p.medio
          : p.grave);
  const unknown =
    !here && !coach && ["Ignoto", "Nessuna risposta"].includes(r.poll);
  if (unknown)
    check(r.decision, "Scegli se applicare la tariffa per l’assenza");
  const base = here
    ? late
    : !coach &&
        (r.poll === "Confermato" ||
          (unknown && r.decision === "Applica tariffa"))
      ? p.assenza
      : 0;
  if (base || r.arrival || band) {
    const f = fine(
      "auto",
      here ? "LATE" : "ABSENCE",
      here ? (band?.label ?? "Ritardo") : "Assenza",
      base,
    );
    if (
      !coach &&
      r.notice &&
      (!r.noticeFor || r.noticeFor === (here ? "Ritardo" : "Assenza")) &&
      t >= old.next
    ) {
      reduce(
        f,
        "Jolly",
        r.notice <= t - p.orePreavviso * hour
          ? base
          : here
            ? Math.min(base, p.sconto)
            : base - p.assenzaAvvisata,
      );
      if (f.net < base) {
        a.last = t;
        a.next = t + p.oreJolly * hour;
      }
    }
    fines.push(f);
  }
  check(new Set(r.events.map((e) => e.id)).size === r.events.length);
  for (const e of r.events) {
    const k = rule.types[e.code];
    check(
      Object.hasOwn(rule.types, e.code) && k.active && k.coach === coach,
      "Multa non applicabile",
    );
    check(!e.outcome || e.code === "CHALLENGE");
    fines.push(
      fine(
        e.id,
        e.code,
        k.label + (e.outcome ? " · " + e.outcome : ""),
        e.outcome === "Raddoppio perso"
          ? p.raddoppio
          : e.outcome === "Raddoppio vinto"
            ? 0
            : k.price,
        k.challenge,
      ),
    );
  }
  if (r.clown === "Multa")
    fines.push(fine("clown", "CLOWN", "Pagliaccio", p.pagliaccio));
  if (r.phrase === "No")
    fines.push(fine("phrase", "CATCH", "U PACCHIU", p.frase));
  const streak = here && !coach ? old.streak + 1 : 0;
  a.streak = streak % 12;
  a.best = Math.max(old.best, streak);
  if (streak === 12) a.cycles++;
  let credit = streak === 4 ? p.quarta : streak === 8 ? p.ottava : 0;
  const useful = !coach && (here || fines.some((f) => f.net > 0));
  const active =
    useful && old.mvp
      ? ["MVP"]
      : r.order.filter(
          (k) =>
            ({
              Immunità: streak === 12,
              Eroe: useful && old.hero,
              Vita: here && !coach && old.life,
              Credito: credit > 0,
            })[k],
        );
  if (r.allocation)
    check(
      active.includes("Credito") &&
        Object.keys(r.allocation).every((id) => fines.some((f) => f.id === id)),
      "Rivedi allocazione credito",
    );
  for (const k of active)
    for (const f of fines) {
      if (k === "Credito") {
        const n = r.allocation
          ? (r.allocation[f.id] ?? 0)
          : Math.min(f.net, credit);
        check(n <= credit, "Credito superato");
        reduce(f, k, n);
        credit -= n;
      } else if (k === "Vita") {
        if (f.net) {
          reduce(f, k, f.net);
          break;
        }
      } else if (k === "Eroe") reduce(f, k, Math.floor(f.net / 2));
      else if (k === "MVP" || !f.challenge) reduce(f, k, f.net);
    }
  if (useful) {
    a.hero = hero;
    a.mvp = mvp;
  }
  if (here) a.life = r.clown === "Vita";
  return { a, fines, credit, active, streak };
}

export type Entry = {
  id: string;
  t: number;
  game: string;
  label: string;
  code: string;
  base: number;
  net: number;
  steps: ReturnType<typeof assess>["fines"][number]["steps"];
  food: boolean;
  void: boolean;
  paid: number;
  allocations: Record<string, number>;
};
export function account(s: Season, uid: string) {
  const o = s.open[uid],
    entries: Entry[] = [],
    results: Record<string, ReturnType<typeof assess>> = {};
  let a = initial(),
    cash = o?.cash || 0,
    rank = o?.rank || 0,
    extra = o?.extra || 0,
    timer = 0;
  if (o)
    a = {
      ...a,
      ...o,
      best: o.streak,
      last: o.last || 0,
      next: o.available || (o.last ? o.last + 168 * hour : 0),
    };
  const funds: { id: string; left: number }[] = [];
  const charge = (
    id: string,
    t: number,
    game: string,
    code: string,
    label: string,
    net: number,
    base = net,
    steps: Entry["steps"] = [],
  ) => {
    const e = {
      id,
      t,
      game,
      code,
      label,
      net,
      base,
      steps,
      food: false,
      void: !!s.voids[id],
      paid: 0,
      allocations: {},
    };
    entries.push(e);
    return e;
  };
  if (o?.debt) charge(uid, o.at, "", "OPEN", "Residuo iniziale", o.debt);
  const balance = () =>
    entries.reduce((n, e) => n + (e.food || e.void ? 0 : e.net - e.paid), 0);
  function allocate() {
    for (const e of entries)
      if (!e.food && !e.void && e.paid < e.net)
        for (const f of funds) {
          const n = Math.min(f.left, e.net - e.paid);
          if (n) {
            e.paid += n;
            f.left -= n;
            e.allocations[f.id] = (e.allocations[f.id] || 0) + n;
          }
        }
    if (!balance()) timer = 0;
  }
  const events = [
    ...s.games.filter((g) => g.state === "Chiusa").map((g) => ({ t: g.t, g })),
    ...s.payments.filter((p) => p.uid === uid).map((p) => ({ t: p.t, p })),
    ...Object.entries(s.food).map(([id, t]) => ({ id, t })),
  ].sort((a, b) => a.t - b.t);
  for (const event of events) {
    if ("p" in event) {
      const p = event.p,
        amount = p.amount + p.changes.reduce((n, c) => n + c.delta, 0);
      check(amount >= 0);
      cash += amount;
      funds.push({ id: p.id, left: amount });
    } else if ("id" in event) {
      if (!event.id.includes(uid)) continue;
      const e = entries.find((x) => x.id === event.id);
      check(
        e && e.code === "UNDER_NET" && !e.paid && e.net && !e.food,
        "Saldo in cibo incompatibile",
      );
      e.food = true;
      rank -= e.net;
    } else {
      const { g } = event,
        p = g.rules.p;
      const first = entries.find((e) => !e.food && !e.void && e.net > e.paid);
      if (first && g.t - Math.max(timer, first.t) >= p.oreScatto * hour) {
        const e = charge(
          g.id + ":" + uid + ":extra",
          g.t,
          g.id,
          "EXTRA",
          "Maggiorazione",
          p.maggiorazione,
        );
        timer = g.t;
        if (!e.void) extra += e.net;
      }
      if (g.rows[uid]) {
        const result = assess(
          a,
          g.rows[uid],
          g.coach[uid],
          g.t,
          g.rules,
          g.hero === uid,
          g.mvp === uid,
          g.closed,
        );
        results[g.id] = result;
        a = result.a;
        for (const f of result.fines) {
          charge(
            g.id + ":" + uid + ":" + f.id,
            g.t,
            g.id,
            f.code,
            f.label,
            f.net,
            f.base,
            f.steps,
          );
          rank += f.net;
        }
      }
    }
    allocate();
  }
  const games = s.games.filter((g) => results[g.id]),
    count = (fn: (g: Game) => boolean) => games.filter(fn).length;
  const stats = {
    MVP: (o?.mvpCount ?? 0) + count((g) => g.mvp === uid),
    Eroe: (o?.heroCount ?? 0) + count((g) => g.hero === uid),
    Pagliaccio: (o?.clownCount ?? 0) + count((g) => !!g.rows[uid].clown),
    Ritardi: count((g) => !!(g.rows[uid].arrival || g.rows[uid].lateBand)),
    Fedeltà: a.best,
    Multe: entries.filter((e) => !["EXTRA", "OPEN"].includes(e.code)).length,
    Presenze: count((g) => !g.coach[uid] && g.rows[uid].status === "Presente"),
  };
  return {
    uid,
    a,
    cash,
    rank,
    extra,
    entries,
    results,
    stats,
    total: games.length,
    debt: balance(),
    credit: funds.reduce((n, f) => n + f.left, 0),
    food: entries.reduce((n, e) => n + (e.food ? e.net : 0), 0),
  };
}
export function board(s: Season) {
  return Object.keys(s.members)
    .map((id) => account(s, id))
    .sort((a, b) => a.rank - b.rank);
}
export type Account = ReturnType<typeof account>;
export function settlement(debt: number, n: number) {
  check(n === debt && n > 0, "È necessario saldare l’intero debito corrente");
}

// Il sondaggio non determina la presenza in campo.
export function athleteIds(g: Pick<Game, "rows" | "coach">) {
  return Object.keys(g.rows).filter((id) => !g.coach[id]);
}

export function startRows(
  rows: Draft["rows"],
  coach: Game["coach"],
): Draft["rows"] {
  return Object.fromEntries(
    Object.entries(rows).map(([id, r]) => [
      id,
      coach[id] && r.status !== "Presente"
        ? { ...r, status: "Presente" }
        : r.status === "In attesa"
          ? { ...r, status: "Assente" }
          : r,
    ]),
  );
}

export function loyaltyNotices(s: Season, a: Account) {
  return s.games.flatMap((g) => {
    const n = a.results[g.id]?.streak;
    if (g.state !== "Chiusa" || g.history || ![4, 8, 12].includes(n)) return [];
    const title = n === 4 ? "Vita" : n === 8 ? "Super Vita" : "Immunità";
    const benefit =
      n === 12
        ? "Esenzione dalle multe personali"
        : money(n === 4 ? g.rules.p.quarta : g.rules.p.ottava) + " di credito";
    return [
      {
        id: "loyalty:" + g.id + ":" + a.uid,
        game: g.id,
        t: g.t,
        net: n,
        label:
          title +
          " · " +
          n +
          " presenze consecutive · " +
          benefit +
          " in questo allenamento",
        title,
      },
    ];
  });
}
