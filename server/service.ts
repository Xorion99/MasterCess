import { z } from "zod";
import { randomUUID } from "node:crypto";
import { issue, type Tx } from "./db";
import {
  defaults,
  startRows,
  account,
  board,
  blank,
  calendar,
  check,
  draft,
  local,
  name,
  opening,
  rules,
  settlement,
  type Game,
  type Member,
  type Season,
  type Rules,
} from "../domain";
const id = z.uuid(),
  t = z.int().positive().max(4102444800000),
  amount = z.int().positive().max(1000000000);
export const input = z.object({
  action: z.string().max(30),
  request: id,
  version: z.int(),
  uid: id.optional(),
  game: id.optional(),
  season: id.optional(),
  data: z.unknown().optional(),
  reason: z.string().trim().max(500).optional(),
  preview: z.boolean().optional(),
});
type Command = z.infer<typeof input>;
export async function roster(q: Tx) {
  return await q<
    Member[]
  >`select id,name,active,coach,admin,photo,(extract(epoch from since)*1000)::float8 as since from members order by name`;
}
function schedule(
  s: Season,
  r: Rules,
  time: number,
  history = false,
  key?: string,
) {
  check(
    time >= s.start &&
      time <= s.end &&
      !s.games.some((g) => g.t === time && g.state !== "Annullata"),
    "Data fuori stagione o già occupata",
  );
  check(
    !s.games.some((g) => g.state === "Chiusa" && g.t >= time),
    "Rispetta l’ordine cronologico",
  );
  const g: Game = {
    id: randomUUID(),
    t: time,
    state: "Prevista",
    rules: r,
    history,
    key,
    rows: {},
    coach: {},
    hero: "",
    mvp: "",
  };
  s.games.push(g);
  sync(g, s);
}
function sync(g: Game, s: Season) {
  for (const m of Object.values(s.members)) {
    if (m.active && m.since <= g.t) {
      g.rows[m.id] ??= blank();
      g.coach[m.id] = m.coach;
    } else {
      delete g.rows[m.id];
      delete g.coach[m.id];
    }
  }
}
export function generate(s: Season, r: Rules, now: number) {
  const dates = calendar(
    s,
    r,
    Math.max(
      now,
      ...s.games.filter((g) => g.state === "Chiusa").map((g) => g.t + 1),
    ),
  );
  for (const time of dates)
    schedule(s, r, time, false, local(time).toISODate()!);
  return dates.length;
}
export async function save(q: Tx, s: Season) {
  await q`insert into seasons values(${s.id},${!!s.final},${q.json(s)}) on conflict(id) do update set data=excluded.data,closed=excluded.closed`;
}
export async function change(
  q: Tx,
  me: Member,
  c: Command,
  s: Season | undefined,
  r: Rules,
) {
  const { action: k, uid, game, data: d, reason, request } = c,
    now = Date.now(),
    members = await roster(q);
  const member = members.find((x) => x.id === uid);
  let code: string | undefined;
  const manager = me.admin || me.coach;
  check(manager, "Vietato");
  if (
    ![
      "create",
      "photo",
      "schedule",
      "move",
      "cancel",
      "start",
      "draft",
      "close",
      "correct",
      "cash",
      "food",
      "adjust",
      "winners",
    ].includes(k)
  )
    check(me.admin, "Vietato");
  if (k === "create") {
    const a = z
      .object({
        name,
        admin: z.boolean(),
        coach: z.boolean(),
        since: t.optional(),
      })
      .parse(d);
    check(me.admin || (!a.admin && !a.coach && !a.since), "Vietato");
    const [m] =
      await q`insert into members(name,admin,coach,since) values(${a.name},${a.admin},${a.coach},${new Date(a.since || now)}) returning id`;
    code = await issue(q, m.id, true);
  } else if (k === "reinvite") {
    check(uid && member?.active);
    const [pending] =
      await q`select id from members where id=${uid} and active and pin is null for update`;
    check(pending, "Account già attivato. Aggiorna la pagina.");
    await q`delete from tokens where uid=${uid} and invite`;
    code = await issue(q, uid, true);
  } else if (k === "reset" || k === "revoke") {
    check(member && uid);
    await q`delete from tokens where uid=${uid}`;
    if (k === "reset") {
      await q`update members set pin=null where id=${uid}`;
      code = await issue(q, uid, true);
    }
  } else if (k === "edit") {
    check(member && uid);
    const a = z
      .object({
        name,
        active: z.boolean(),
        admin: z.boolean(),
        coach: z.boolean(),
        since: t,
      })
      .parse(d);
    check(
      (a.active && a.admin) ||
        members.some((m) => m.id !== uid && m.active && m.admin),
      "Serve almeno un amministratore attivo",
    );
    if (!a.active) await q`delete from tokens where uid=${uid}`;
    await q`update members set name=${a.name},active=${a.active},admin=${a.admin},coach=${a.coach},since=${new Date(!member.active && a.active ? now : a.since)} where id=${uid}`;
  } else if (k === "photo" || k === "logo") {
    const path = z
      .string()
      .regex(/^[a-f0-9-]{36}\.webp$/)
      .parse(d);
    if (k === "photo") {
      check(member && uid);
      await q`update members set photo=${path} where id=${uid}`;
    } else await q`update club set logo=${path}`;
  } else if (k === "rules") {
    const a = rules.parse(d);
    for (const [code, kind] of Object.entries(defaults.types))
      check(
        a.types[code].coach === kind.coach &&
          a.types[code].challenge === kind.challenge,
        "Il destinatario e la categoria dei tipi di sistema sono fissi",
      );
    a.version = r.version + 1;
    for (const key of Object.keys(r.types))
      check(a.types[key], "Disattiva i tipi esistenti senza eliminarli");
    await q`update club set rules=${q.json(a)}`;
    if (s) {
      if (a.clock !== r.clock || String(a.days) !== String(r.days))
        s.games = s.games.filter(
          (g) =>
            !g.key ||
            g.manual ||
            g.t <= now ||
            g.state !== "Prevista" ||
            Object.values(g.rows).some(
              (x) => JSON.stringify(x) !== JSON.stringify(blank()),
            ),
        );
      for (const g of s.games) if (g.state === "Prevista") g.rules = a;
      generate(s, a, now);
    }
  } else if (k === "season") {
    check(!s, "Stagione già aperta");
    const a = z.object({ name, start: t, end: t }).parse(d);
    check(a.start < a.end, "Intervallo stagione non valido");
    s = {
      ...a,
      id: request,
      members: Object.fromEntries(
        members.filter((m) => m.active).map((m) => [m.id, m]),
      ),
      open: {},
      games: [],
      payments: [],
      voids: {},
      food: {},
    };
    generate(s, r, now);
  } else {
    check(s && c.season === s.id, "Stagione non disponibile");
    const g = s.games.find((g) => g.id === game);
    if (k === "reconstruct") {
      const x = z.object({ t, session: draft, paid: z.record(id, t) }).parse(d);
      check(x.t <= now, "Data futura");
      schedule(s, r, x.t, true);
      const h = s.games.at(-1)!;
      check(
        !s.games.some(
          (y) => y.t < x.t && ["Live", "Prevista"].includes(y.state),
        ),
        "Completa prima le sessioni precedenti",
      );
      check(
        Object.keys(h.rows).length &&
          Object.keys(h.rows).sort().join() ===
            Object.keys(x.session.rows).sort().join(),
        "Convocati cambiati",
      );
      check(
        (!x.session.hero || h.rows[x.session.hero]) &&
          (!x.session.mvp || h.rows[x.session.mvp]),
      );
      Object.assign(h, x.session, {
        id: request,
        state: "Chiusa",
        closed: now,
      });
      for (const [u, received] of Object.entries(x.paid)) {
        check(
          h.rows[u] && received >= x.t && received <= now,
          "Data incasso fuori periodo",
        );
        const amount = account(s, u).debt;
        check(amount > 0, "Nessun debito da saldare");
        s.payments.push({
          id: randomUUID(),
          uid: u,
          t: received,
          amount,
          changes: [],
          by: me.id,
        });
      }
    } else if (k === "schedule" || k === "history") {
      const time = t.parse(d);
      check(time >= now || me.admin || time >= now - 86400000, "Vietato");
      check(k !== "history" || time <= now);
      schedule(s, r, time, k === "history");
    } else if (k === "global") {
      check(
        !s.global && !Object.values(s.open).some((o) => o.cash) && reason,
        "Verifica cash iniziale e motivazione",
      );
      s.global = { amount: amount.parse(d), note: reason };
    } else if (k === "opening") {
      check(uid && s.members[uid] && !s.open[uid]);
      const o = opening.parse(d);
      check(
        o.cut <= now &&
          o.at <= o.cut &&
          (!o.last || o.last <= o.cut) &&
          (!s.global || !o.cash) &&
          !s.games.some(
            (g) => g.rows[uid] && g.t <= o.cut && g.state !== "Annullata",
          ) &&
          !s.payments.some((p) => p.uid === uid),
        "Periodo sovrapposto o date incoerenti",
      );
      check(
        !s.members[uid].coach ||
          (!o.hero && !o.mvp && !o.life && !o.streak && !o.last),
      );
      s.open[uid] = {
        ...o,
        available: o.last ? o.last + r.p.oreJolly * 3600000 : undefined,
      };
    } else if (k === "finish" || k === "winners") {
      const list = board(s);
      check(
        s.games.every((g) => ["Chiusa", "Annullata"].includes(g.state)) &&
          !list.some((a) => a.debt || a.credit),
        "Risolvi sessioni, debiti ed eccedenze",
      );
      const result = z
        .object({
          king: z.string(),
          shit: z.string(),
          dinner: z.string().max(200),
        })
        .parse(d);
      if (list.length > 1) {
        check(
          result.king !== result.shit &&
            list.find((a) => a.uid === result.king)?.rank === list[0].rank &&
            list.find((a) => a.uid === result.shit)?.rank === list.at(-1)?.rank,
          "Verifica vincitori",
        );
        if (
          list[0].rank === list[1].rank ||
          list.at(-1)?.rank === list.at(-2)?.rank
        )
          check(
            me.coach || JSON.stringify(s.selection) === JSON.stringify(result),
            "Il mister deve decidere la parità",
          );
      } else check(!result.king && !result.shit);
      if (k === "winners") {
        check(me.coach, "Vietato");
        s.selection = result;
      } else s.final = result;
    } else if (["cash", "food", "void", "adjust"].includes(k)) {
      check(uid && s.members[uid]);
      const a = account(s, uid);
      if (k === "cash") {
        const x = z.object({ amount, t }).parse(d);
        check(
          x.t <= now &&
            x.t > (s.open[uid]?.cut || 0) &&
            x.t >=
              Math.max(
                0,
                ...a.entries
                  .filter((e) => e.net > e.paid && !e.food && !e.void)
                  .map((e) => e.t),
              ),
          "Data pagamento non valida",
        );
        settlement(a.debt, x.amount);
        s.payments.push({ ...x, id: request, uid, by: me.id, changes: [] });
      } else if (k === "adjust") {
        const x = z
          .object({ id, delta: z.int().min(-1000000000).max(1000000000) })
          .parse(d);
        const p = s.payments.find((p) => p.uid === uid && p.id === x.id);
        check(p && reason && x.delta, "Motiva la rettifica");
        p.changes.push({ delta: x.delta, reason, by: me.id, t: now });
      } else {
        const e = a.entries.find((e) => e.id === d);
        check(e);
        if (k === "food") {
          check(e.code === "UNDER_NET" && !e.food && !e.paid && e.net);
          s.food[e.id] = now;
        } else {
          check(
            e.code === "EXTRA" && !e.void && reason,
            "Motiva l’annullamento",
          );
          s.voids[e.id] = reason;
        }
      }
    } else {
      check(g && g.state !== "Annullata", "Sessione non disponibile");
      if (g.history) check(me.admin, "Vietato");
      if (k === "move") {
        const time = t.parse(d);
        check(
          g.state === "Prevista" &&
            time >= s.start &&
            time <= s.end &&
            !s.games.some(
              (h) =>
                h !== g &&
                (h.t === time || (h.state === "Chiusa" && h.t >= time)),
            ),
        );
        g.t = time;
        g.manual = true;
        sync(g, s);
      } else if (k === "cancel") {
        check(g.state !== "Chiusa" && reason, "Indica il motivo");
        g.state = "Annullata";
        g.reason = reason;
      } else if (k === "start") {
        check(
          g.state === "Prevista" && g.t <= now + hourLimit,
          "Avvio consentito da un’ora prima",
        );
        g.rules = r;
        g.state = "Live";
        g.rows = startRows(g.rows, g.coach);
      } else {
        check(["draft", "close", "correct"].includes(k));
        check(
          k === "correct"
            ? g.state === "Chiusa" && reason
            : g.state === "Live" || (k === "draft" && g.state === "Prevista"),
          "Stato o motivazione non validi",
        );
        const a = draft.parse(d);
        check(
          Object.keys(a.rows).sort().join() ===
            Object.keys(g.rows).sort().join() &&
            (!a.hero || a.rows[a.hero]) &&
            (!a.mvp || a.rows[a.mvp]),
          "Verifica convocati e premi",
        );
        Object.assign(g, a);
        g.manual = true;
        if (k !== "draft") {
          check(
            Object.values(a.rows).every((x) => !x.notice || x.noticeFor),
            "Specifica il tipo di avviso",
          );
          check(
            g.t <= now &&
              !s.games.some(
                (h) => h.t < g.t && ["Live", "Prevista"].includes(h.state),
              ),
            "Sessione futura o antecedenti da risolvere",
          );
          check(Object.keys(g.rows).length, "Nessun convocato");
          g.state = "Chiusa";
          g.closed ??= now;
        }
      }
    }
  }
  if (s) {
    if (["create", "edit", "photo"].includes(k)) {
      for (const m of await roster(q))
        if (m.active || s.members[m.id]) s.members[m.id] = m;
      for (const g of s.games)
        if (g.state === "Prevista" && g.t > now) sync(g, s);
    }
    for (const g of s.games)
      if (g.state !== "Annullata")
        for (const u in g.rows)
          check(
            g.t > (s.open[u]?.cut || 0),
            "Sovrapposizione con saldi iniziali",
          );
    board(s);
    if (!c.preview) {
      await save(q, s);
      if (
        [
          "reconstruct",
          "close",
          "correct",
          "cash",
          "adjust",
          "opening",
          "food",
          "void",
          "finish",
        ].includes(k)
      )
        await project(q, s);
    }
  }
  return { code, s };
}
const hourLimit = 3600000;

export async function project(q: Tx, s: Season) {
  const accounts = board(s);
  await q`delete from allocations where season=${s.id}`;
  await q`delete from obligations where season=${s.id}`;
  const receipts = s.payments.map((p) => ({
    season: s.id,
    uid: p.uid,
    payment: p.id,
    operator_id: p.by,
    received: new Date(p.t),
    original: p.amount,
  }));
  const entries = accounts.flatMap((a) =>
    a.entries.map((e) => ({
      season: s.id,
      uid: a.uid,
      episode: e.id,
      game: e.game || null,
      occurred: new Date(e.t),
      code: e.code,
      base: e.base,
      net: e.net,
      paid: e.paid,
      food: e.food,
      voided: e.void,
      trace: q.json(e.steps),
    })),
  );
  const allocations = accounts.flatMap((a) =>
    a.entries.flatMap((e) =>
      Object.entries(e.allocations).map(([payment, amount]) => ({
        season: s.id,
        uid: a.uid,
        episode: e.id,
        payment,
        amount,
      })),
    ),
  );
  for (let i = 0; i < receipts.length; i += 500)
    await q`insert into receipts ${q(receipts.slice(i, i + 500))} on conflict do nothing`;
  for (let i = 0; i < entries.length; i += 500)
    await q`insert into obligations ${q(entries.slice(i, i + 500))}`;
  for (let i = 0; i < allocations.length; i += 500)
    await q`insert into allocations ${q(allocations.slice(i, i + 500))}`;
}
