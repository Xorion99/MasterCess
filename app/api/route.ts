import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import sharp from "sharp";
import { db, hash, verify, derive, issue, type Tx } from "../../server/db";
import { change, generate, input, roster, save } from "../../server/service";
import { board, check, name, type Season, type Rules } from "../../domain";
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (error: string, status = 400) => json({ error }, status);
function cookie(res: NextResponse, value: string) {
  res.cookies.set("mc", value, {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: value ? 7776000 : 0,
  });
  return res;
}
async function auth(q: Tx, req: NextRequest, b: Record<string, unknown>) {
  const activate = b.action === "activate",
    pin = z
      .string()
      .regex(/^\d{4,8}$/)
      .parse(b.pin);
  const login = activate
    ? z
        .string()
        .regex(/^[a-f0-9]{64}$/)
        .parse(b.code)
    : name.parse(b.name);
  if (activate) check(b.confirm === pin, "PIN diversi");
  await q`delete from attempts where expires<now()`;
  await q`delete from tokens where expires<now()`;
  const ip =
    req.headers.get("x-vercel-forwarded-for") ||
    req.headers.get("x-real-ip") ||
    "local";
  for (const [key, max] of [
    [hash("ip" + ip), 40],
    [hash("login" + login.toLowerCase()), 6],
  ] as const) {
    const [a] =
      await q`insert into attempts values(${key},1,now()+interval '15 minutes') on conflict(key) do update set n=attempts.n+1 returning n`;
    if (a.n > max) return fail("Troppi tentativi. Riprova tra 15 minuti.", 429);
  }
  const [m] = activate
    ? await q`select m.id from members m join tokens t on t.uid=m.id where m.active and t.invite and t.hash=${hash(login)} and t.expires>now() for update`
    : await q`select id,pin from members where lower(name)=lower(${login}) and active for update`;
  if (activate ? !m : !(await verify(pin, m?.pin)))
    return fail("Credenziali o invito non validi", 401);
  if (activate) {
    await q`delete from tokens where uid=${m.id}`;
    await q`update members set pin=${await derive(pin)} where id=${m.id}`;
  }
  await q`delete from attempts where key=${hash("login" + login.toLowerCase())}`;
  return cookie(json({ ok: true }), await issue(q, m.id, false));
}
async function storage(path: string, body?: ArrayBuffer) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  check(key && process.env.SUPABASE_URL, "Configura Storage privato");
  const res = await fetch(
    process.env.SUPABASE_URL + "/storage/v1/object/club/" + path,
    {
      method: body ? "POST" : "GET",
      headers: {
        apikey: key,
        ...(key.startsWith("sb_secret_")
          ? {}
          : { Authorization: "Bearer " + key }),
        "Content-Type": "image/webp",
      },
      body,
      cache: "no-store",
    },
  );
  check(res.ok, "Storage non disponibile");
  return res;
}
export async function POST(req: NextRequest) {
  if (
    !process.env.APP_ORIGIN ||
    req.headers.get("origin") !== process.env.APP_ORIGIN
  )
    return fail("Origine non valida", 403);
  if (Number(req.headers.get("content-length") || 0) > 4200000)
    return fail("Richiesta troppo grande", 413);
  try {
    const upload = req.headers.get("content-type")?.startsWith("multipart/");
    const form = upload ? await req.formData() : null;
    const b = form ? JSON.parse(String(form.get("cmd"))) : await req.json();
    return await db.begin(async (q) => {
      if (["login", "activate"].includes(b.action)) return auth(q, req, b);
      const [club] = await q`select * from club where id=1 for update`;
      const h = hash(req.cookies.get("mc")?.value || "");
      const [session] =
        await q`select m.id,m.sound,m.seen,t.issued from tokens t join members m on m.id=t.uid where t.hash=${h} and not invite and expires>now() and m.active`;
      if (!session) return fail("Accesso richiesto", 401);
      if (b.action === "logout") {
        await q`delete from tokens where hash=${h}`;
        return cookie(json({ ok: true }), "");
      }
      const members = await roster(q),
        me = members.find((m) => m.id === session.id)!;
      if (b.action === "prefs") {
        const { sound, seen } = z
          .object({
            sound: z.boolean(),
            seen: z
              .record(z.string().max(160), z.int())
              .refine((a) => Object.keys(a).length <= 5000),
          })
          .parse(b);
        await q`update members set sound=${sound},seen=${q.json(seen)} where id=${me.id}`;
        return json({ ok: true });
      }
      const [current] = await q`select data from seasons where not closed`;
      const s: Season | undefined = current?.data,
        r: Rules = club.rules;
      if (b.action === "read") {
        if (s && generate(s, r, Date.now())) {
          await save(q, s);
          await q`update club set version=version+1`;
          club.version++;
        }
        const seasons =
          await q`select id,data->>'name' as name,closed from seasons order by (data->>'start')::bigint desc`;
        const selected = b.season
          ? (
              await q`select data from seasons where id=${z.uuid().parse(b.season)}`
            )[0]?.data
          : s;
        const audit =
          me.admin && b.audit
            ? await q`select * from journal order by stamp desc limit 500`
            : [];
        const res = json({
          me,
          members,
          activation: me.admin
            ? Object.fromEntries(
                (
                  await q`select m.id, case
              when not m.active then 'Disabilitato'
              when m.pin is not null then 'Attivo'
              when exists (select 1 from tokens t where t.uid=m.id and t.invite and t.expires>now()) then 'Da attivare'
              else 'Invito scaduto o revocato' end as status from members m`
                ).map((row) => [row.id, row.status]),
              )
            : undefined,
          seasons,
          s: selected,
          accounts: selected ? board(selected) : [],
          r,
          version: club.version,
          sound: session.sound,
          seen: session.seen,
          logo: club.logo,
          audit,
        });
        if (Date.now() - Number(session.issued) > 86400000) {
          await q`delete from tokens where hash=${h}`;
          cookie(res, await issue(q, me.id, false));
        }
        return res;
      }
      const c = input.parse(b);
      if (!me.admin && !me.coach) return fail("Vietato", 403);
      const digest = hash(JSON.stringify(c));
      const [prior] =
        await q`select changes->>'digest' as digest from journal where request=${c.request} and actor=${me.id}`;
      if (prior)
        return prior.digest === digest
          ? json({ ok: true })
          : fail("Chiave già usata per un’altra richiesta", 409);
      if (club.version !== c.version)
        return fail(
          "Dati cambiati. Ricarica e verifica prima di confermare.",
          409,
        );
      if (c.preview)
        check(
          [
            "reconstruct",
            "close",
            "correct",
            "opening",
            "cash",
            "food",
            "adjust",
            "void",
            "global",
            "history",
            "finish",
          ].includes(c.action),
        );
      if (["photo", "logo"].includes(c.action)) {
        const file = form?.get("file");
        check(
          file instanceof File &&
            file.size <= 4000000 &&
            ["image/png", "image/jpeg", "image/webp"].includes(file.type) &&
            (c.action !== "logo" || me.admin),
        );
        const img = sharp(Buffer.from(await file.arrayBuffer()), {
          limitInputPixels: 24000000,
        });
        check(
          ["png", "jpeg", "webp"].includes((await img.metadata()).format || ""),
        );
        const out = await img
          .rotate()
          .resize(800, 800, { fit: "inside", withoutEnlargement: true })
          .webp()
          .toBuffer();
        c.data = crypto.randomUUID() + ".webp";
        await storage(String(c.data), new Uint8Array(out).buffer);
      }
      const before = structuredClone(
        s?.games.find((g) => g.id === c.game) ??
          members.find((m) => m.id === c.uid) ??
          (c.action === "rules" ? r : null),
      );
      const result = await change(q, me, c, s, r);
      if (c.preview) return json({ preview: result.s });
      await q`update club set version=version+1`;
      await q`insert into journal(request,actor,action,season,changes) values(${c.request},${me.id},${c.action},${result.s?.id || null},${q.json(JSON.parse(JSON.stringify({ digest, before, after: c.data, uid: c.uid, game: c.game, reason: c.reason })))})`;
      return json({ ok: true, code: result.code });
    });
  } catch (e) {
    if (e instanceof z.ZodError)
      return fail(
        "Controlla i campi: " +
          e.issues.map((i) => i.path.join(".")).join(", "),
      );
    if (e instanceof Error && e.message === "Vietato")
      return fail("Vietato", 403);
    if (e instanceof Error && "code" in e && e.code === "23505")
      return fail("Nome o operazione già presente");
    if (e instanceof Error && e.name === "RuleError") return fail(e.message);
    return fail("Operazione non riuscita. Verifica dati e connessione.", 500);
  }
}
export async function GET(req: NextRequest) {
  const [m] =
    await db`select uid from tokens join members on uid=id where active and not invite and expires>now() and hash=${hash(req.cookies.get("mc")?.value || "")}`;
  if (!m) return fail("Accesso richiesto", 401);
  const path = req.nextUrl.searchParams.get("asset") || "";
  if (!/^[a-f0-9-]{36}\.webp$/.test(path)) return fail("Foto assente", 404);
  return new Response((await storage(path)).body, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
    },
  });
}
