import postgres from "postgres";
import { execFileSync } from "node:child_process";
const url = new URL(process.env.DATABASE_URL);
if (
  url.hostname !== "127.0.0.1" ||
  url.port !== "55439" ||
  !/^\/mastercess_test\d*$/.test(url.pathname)
)
  throw Error("Solo database locale nuovo per i test");
const name = url.pathname.slice(1);
url.pathname = "/postgres";
const sql = postgres(url.href);
try {
  await sql`create database ${sql(name)}`;
} finally {
  await sql.end();
}
execFileSync("npm", ["run", "db:migrate"], { stdio: "inherit" });
