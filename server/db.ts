import { supabaseCA } from "./supabase-ca";
import postgres from "postgres";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
export const db = postgres(process.env.DATABASE_URL!, {
  ...(process.env.DATABASE_URL &&
  new URL(process.env.DATABASE_URL).hostname.endsWith(".pooler.supabase.com")
    ? { ssl: { ca: supabaseCA, rejectUnauthorized: true } }
    : {}),
  prepare: false,
  max: 4,
  idle_timeout: 10,
});
export type Tx = postgres.TransactionSql;
export const token = () => randomBytes(32).toString("hex");
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export function derive(pin: string, salt = token()) {
  return new Promise<string>((resolve, reject) =>
    scrypt(
      pin,
      salt,
      64,
      { N: 65536, r: 8, p: 2, maxmem: 100663296 },
      (err, b) => (err ? reject(err) : resolve(salt + "." + b.toString("hex"))),
    ),
  );
}
export async function verify(pin: string, value: string | null) {
  const computed = await derive(pin, value?.split(".")[0]);
  return !!value && timingSafeEqual(Buffer.from(value), Buffer.from(computed));
}
export async function issue(q: Tx, id: string, invite: boolean) {
  const raw = token();
  await q`insert into tokens values(${hash(raw)},${id},${invite}, now()+${invite ? "48 hours" : "90 days"}::interval)`;
  return raw;
}
