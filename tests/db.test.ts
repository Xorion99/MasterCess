import { test, expect, afterAll } from "vitest";
import { db, issue, hash, verify, derive } from "../server/db";
import { change } from "../server/service";
import { board, blank, defaults, type Member, type Season } from "../domain";
afterAll(() => db.end());
test("Ruoli, revoca e unicità invito", async () => {
  expect(process.env.DATABASE_URL).toContain("@127.0.0.1:55439/");
  await expect(
    db.begin(async (q) => {
      const [m] = await q<
        Member[]
      >`insert into members(name) values(${"Prova " + crypto.randomUUID()}) returning *`;
      const raw = await issue(q, m.id, true);
      expect(
        (await q`select * from tokens where hash=${hash(raw)}`).length,
      ).toBe(1);
      const c = {
        request: crypto.randomUUID(),
        version: 0,
        uid: m.id,
        action: "reset",
        data: {},
      };
      for (const coach of [false, true])
        await expect(
          change(q, { ...m, coach }, c, undefined, defaults),
        ).rejects.toThrow("Vietato");
      await change(q, { ...m, admin: true }, c, undefined, defaults);
      expect(
        await q`select * from tokens where hash=${hash(raw)}`,
      ).toHaveLength(0);
      throw Error("rollback");
    }),
  ).rejects.toThrow("rollback");
});
test("Il PIN mantiene gli zeri", async () => {
  const v = await derive("0012");
  expect(await verify("0012", v)).toBe(true);
  expect(await verify("12", v)).toBe(false);
});
test("S03–07 import atomico, unicità, saldi e blocchi di fine stagione", async () => {
  expect(process.env.DATABASE_URL).toContain("@127.0.0.1:55439/");
  await expect(
    db.begin(async (q) => {
      const [m] = await q<
        Member[]
      >`insert into members(name,admin,since) values(${"Prova " + crypto.randomUUID()},true,now()-interval '30 days') returning *`;
      await q`update seasons set closed=true where not closed`;
      const now = Date.now(),
        t = now - 3600000,
        season = crypto.randomUUID();
      const s: Season = {
        id: season,
        name: "Prova",
        start: t - 1000,
        end: now,
        members: { [m.id]: { ...m, since: t - 10000 } },
        games: [],
        payments: [],
        open: {},
        food: {},
        voids: {},
      };
      const cmd = {
        request: crypto.randomUUID(),
        season,
        action: "reconstruct",
        version: 0,
        data: {
          t,
          session: {
            rows: {
              [m.id]: {
                ...blank(),
                status: "Presente",
                events: [{ id: crypto.randomUUID(), code: "UNDER_NET" }],
              },
            },
            hero: m.id,
            mvp: "",
          },
          paid: {},
        },
      };
      const preview = await change(
        q,
        m,
        { ...cmd, preview: true },
        structuredClone(s),
        defaults,
      );
      expect(board(preview.s!)[0].debt).toBe(300);
      expect(await q`select * from seasons where id=${season}`).toHaveLength(0);
      await change(q, m, cmd, s, defaults);
      await expect(change(q, m, cmd, s, defaults)).rejects.toThrow("occupata");
      const finish = {
        request: crypto.randomUUID(),
        season,
        version: 0,
        action: "finish",
        data: { king: "", shit: "", dinner: "" },
      };
      await expect(change(q, m, finish, s, defaults)).rejects.toThrow("debiti");
      const paid = {
        ...cmd,
        request: crypto.randomUUID(),
        uid: m.id,
        action: "cash",
        data: { amount: 300, t: now },
      };
      await change(q, m, paid, s, defaults);
      expect(board(s)[0].rank).toBe(300);
      expect(
        (await q`select * from allocations where season=${season}`)[0].amount,
      ).toEqual("300");
      await expect(change(q, m, paid, s, defaults)).rejects.toThrow("debito");
      await change(q, m, finish, s, defaults);
      expect(s.final).toBeDefined();
      throw Error("rollback");
    }),
  ).rejects.toThrow("rollback");
});
