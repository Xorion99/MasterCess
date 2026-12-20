import { project } from "./service";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { db } from "./db";
import { board, check, type Season } from "../domain";
const tables = ["club", "members", "seasons", "journal"] as const;
const key = Buffer.from(process.env.BACKUP_KEY || "", "hex");
const file = process.argv[3];
check(
  key.length === 32 && file && process.env.DATABASE_URL,
  "Specifica BACKUP_KEY, DATABASE_URL e percorso archivio",
);
const schema = readFileSync("supabase/migrations/001.sql", "utf8");
function seal(data: string) {
  const iv = randomBytes(12),
    c = createCipheriv("aes-256-gcm", key, iv);
  const payload = Buffer.concat([c.update(data, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), payload]);
}
function unseal(data: Buffer) {
  const c = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
  c.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([c.update(data.subarray(28)), c.final()]).toString();
}
async function storage(id: string, base64?: string) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  check(secret && process.env.SUPABASE_URL && /^[a-f0-9-]+\.webp$/.test(id));
  const res = await fetch(
    process.env.SUPABASE_URL + "/storage/v1/object/club/" + id,
    {
      headers: {
        ...(secret.startsWith("sb_secret_")
          ? {}
          : { Authorization: "Bearer " + secret }),
        apikey: secret,
        "Content-Type": "image/webp",
      },
      method: base64 ? "POST" : "GET",
      body: base64 ? Buffer.from(base64, "base64") : undefined,
    },
  );
  check(res.ok, "Errore asset " + res.status);
  return Buffer.from(await res.arrayBuffer()).toString("base64");
}
function totals(rows: { data: Season }[]) {
  return rows
    .map(({ data }) => [
      data.id,
      ...board(data)
        .map((a) => [
          a.uid,
          a.rank,
          a.cash,
          a.credit,
          a.debt,
          a.extra,
          a.entries.length,
        ])
        .sort(),
    ])
    .sort();
}
try {
  if (process.argv[2] === "backup") {
    const data = await db.begin(
      "isolation level repeatable read read only",
      async (q) => {
        const rows: Record<string, unknown> = {};
        for (const table of tables)
          rows[table] = await q`select * from ${q(table)}`;
        const assets =
          await q`select photo as path from members where photo is not null union select logo from club where logo is not null union select changes->>'after' from journal where action in ('photo','logo')`;
        const summary = totals(await q`select data from seasons`);
        return {
          schema,
          rows,
          assets: assets.map((a) => a.path as string),
          summary,
        };
      },
    );
    const photos: Record<string, string> = {};
    for (const path of data.assets) photos[path] = await storage(path);
    writeFileSync(file + ".assets", seal(JSON.stringify(photos)), {
      mode: 0o600,
      flag: "wx",
    });
    writeFileSync(file, seal(JSON.stringify(data)), {
      mode: 0o600,
      flag: "wx",
    });
    console.log(
      "Backup completato",
      data.summary.length,
      "stagioni",
      data.assets.length,
      "asset",
    );
  } else if (process.argv[2] === "restore") {
    check(
      process.env.RESTORE_EMPTY_DATABASE === "yes",
      "Richiesto database isolato vuoto",
    );
    const data = JSON.parse(unseal(readFileSync(file)));
    check(data.schema === schema, "Usa la stessa versione delle migrazioni");
    const photos = JSON.parse(unseal(readFileSync(file + ".assets")));
    await db.begin(async (q) => {
      check(
        !(await q`select to_regclass('members') as found`)[0].found,
        "Destinazione già inizializzata",
      );
      await q.unsafe(schema);
      for (const table of tables) {
        const rows =
          await q`insert into ${q(table)} select * from jsonb_populate_recordset(null::${q(table)},${q.json(data.rows[table])}::jsonb) returning 1`;
        check(rows.length === data.rows[table].length);
      }
      for (const season of data.rows.seasons) await project(q, season.data);
      check(
        JSON.stringify(totals(await q`select data from seasons`)) ===
          JSON.stringify(data.summary),
        "Saldi discordanti",
      );
      for (const id of data.assets) {
        check(photos[id]);
        await storage(id, photos[id]);
      }
    });
    console.log("Ripristino verificato. Sessioni e inviti esclusi.");
  } else throw Error("Azione sconosciuta");
} finally {
  await db.end();
}
