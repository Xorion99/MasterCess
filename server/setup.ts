import { readFileSync } from "node:fs";
import { db, issue } from "./db";
import { defaults } from "../domain";
if (!process.env.DATABASE_URL) throw Error("DATABASE_URL mancante");
try {
  await db.begin(async (q) => {
    await q`select pg_advisory_xact_lock(301295)`;
    if (process.argv[2] === "migrate") {
      await q.unsafe(readFileSync("supabase/migrations/001.sql", "utf8"));
      await q`insert into club(id,rules) values(1,${q.json(defaults)}) on conflict do nothing`;
    } else {
      const name = process.argv[3]?.trim();
      if (
        !name ||
        process.argv[2] !== "bootstrap" ||
        (await q`select id from members limit 1`).length
      )
        throw Error("Nome mancante o gruppo già inizializzato");
      const [m] =
        await q`insert into members(name,admin) values(${name},true) returning id`;
      console.log("Codice privato valido 48 ore", await issue(q, m.id, true));
    }
  });
} finally {
  await db.end();
}
