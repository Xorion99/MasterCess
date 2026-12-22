import { test, expect } from "@playwright/test";
import { db, issue } from "../server/db";
import { dt } from "../app/ui";
test("Accesso, sessione, pagamento, ranking e nuovo login", async ({
  page,
  request,
  baseURL,
}) => {
  expect(process.env.DATABASE_URL).toMatch(
    /^postgres:\/\/[^/]*@127\.0\.0\.1:55439\/mastercess_test[0-9]*$/,
  );
  const api = async (action: string, data = {}) =>
    request.post("/api", {
      headers: {
        Origin: baseURL!,
      },
      data: { action, ...data },
    });
  expect((await api("read")).status()).toBe(401);
  expect((await request.get("/api?asset=a.webp")).status()).toBe(401);
  if (
    (await db`select name from members`).every((m) =>
      /^Test [0-9]+$/.test(m.name),
    )
  )
    await db`truncate allocations,obligations,receipts,tokens,attempts,journal,seasons,members`;
  else throw Error("Database di test non isolato");
  const name = "Test " + Date.now(),
    now = Date.now();
  const code = await db.begin(async (q) => {
    const [m] =
      await q`insert into members(name,admin,since) values(${name},true,now()-interval '2 days') returning id`;
    return issue(q, m.id, true);
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const click = async (name: string) => button(name).click();
  const fill = async (k: string, v: string) =>
    page
      .locator('input[name="' + k + '"]:visible')
      .first()
      .fill(v);
  const ok = async () => {
    await expect(page.getByRole("status")).toContainText(
      "Operazione completata",
    );
    await click("OK");
  };
  page.on("pageerror", (err) => console.log(err.message));
  await page.goto("/");
  await expect(button("Entra")).toBeEnabled();
  await click("Cookie e note d’uso");
  await expect(page.getByRole("dialog")).toContainText("90 giorni");
  await click("Chiudi");
  for (const width of [320, 375, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.screenshot({ path: "/tmp/login" + width + ".png" });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Primo accesso? Attiva account");
  await fill("code", code);
  await fill("pin", "01234");
  await fill("confirm", "01234");
  await click("Attiva account");
  await click("Gestione");
  if (await page.locator("input[name=start]").count()) {
    await fill("name", "Campionato test");
    await fill("start", dt(now - 86400000));
    await fill("end", dt(now + 86400000 * 10));
    await click("Crea stagione →");
    await ok();
  }
  await click("Sessioni");
  const writes: string[] = [];
  page.on("request", (req) => {
    if (req.method() === "POST") writes.push(req.url());
  });
  await click("Stats");
  await expect(page.locator(".streaks")).toContainText("0/12");
  await click("Sessioni");
  await click("Sessione test");
  for (let day = 1; day <= 12; day++) {
    await expect(page.getByText("0/1 presenti")).toBeVisible();
    await click("Presenze");
    await page.getByRole("dialog").getByRole("checkbox").check();
    await click("Conferma presenze");
    await expect(page.getByText("1/1 presenti")).toBeVisible();
    const choose = async () =>
      page.getByRole("dialog").getByRole("button", { name }).click();
    if (day === 1) {
      await page.screenshot({ path: "/tmp/field-actions.png", fullPage: true });
      await click("Presenze");
      await page.getByRole("dialog").getByRole("checkbox").uncheck();
      await click("Conferma presenze");
      await click("Assenze non comunicate");
      await page.getByRole("dialog").getByRole("checkbox").check();
      await click("Conferma assenze");
      await expect(
        page.getByText("Applica tariffa", { exact: true }),
      ).toBeVisible();
      await click("Assente");
      await page.getByLabel("Decisione").selectOption("Esente");
      await click("Conferma");
      await expect(page.getByText("0/1 presenti")).toBeVisible();
      await click("Segna presente puntuale");
      await click("Ritardo");
      await choose();
      await expect(page.getByRole("radio")).toHaveCount(4);
      await page.getByRole("radio", { name: /Ritardo medio/ }).check();
      await expect(page.getByRole("dialog")).toContainText("2,00");
      await page.screenshot({ path: "/tmp/late-options.png" });
      await click("Conferma");
      await expect(button("Ritardo medio")).toBeVisible();
      await click("Segna presente puntuale");
      for (const award of ["MVP", "Eroe"]) {
        await click(award);
        await choose();
        await click("Conferma");
      }
    }
    await page.getByRole("button", { name: /Il Fenomeno/ }).click();
    await choose();
    await click("Conferma");
    await click("Anteprima test");
    await expect(
      page.getByText(new RegExp("Serie " + day + " ·")),
    ).toBeVisible();
    await click("Concludi test");
    await expect(button("Scarica PNG")).toBeVisible();
    if (day === 1) {
      const download = page.waitForEvent("download");
      await click("Scarica PNG");
      await (await download).saveAs("/tmp/mc-sim.png");
    }
    if (day < 12) await click("Simula il giorno successivo");
  }
  await click("Esci dal test");
  expect(writes).toEqual([]);
  await click("Stats");
  await expect(page.locator(".streaks")).toContainText("0/12");
  await click("Sessioni");
  expect(await db`select * from obligations`).toHaveLength(0);
  for (let day = 4; day >= 1; day--) {
    await page.getByText("+ Allenamento", { exact: true }).click();
    await fill("t", dt(now - day * 60000));
    await click("Programma →");
    await ok();
    await page
      .locator("button.wide")
      .filter({ hasText: "Prevista" })
      .first()
      .click();
    await click("Avvia sessione");
    await ok();
    await expect(page.getByText("0/1 presenti")).toBeVisible();
    await click("Presenze");
    await page.getByRole("dialog").getByRole("checkbox").check();
    await click("Conferma presenze");
    await expect(page.getByText("1/1 presenti")).toBeVisible();
    if (day === 4) {
      await page.getByRole("button", { name: /Il Fenomeno/ }).click();
      await page.getByRole("dialog").getByRole("button", { name }).click();
      await page.getByLabel("Quantità").fill("3");
      await click("Conferma");
    }
    await click("Anteprima chiusura");
    await click("Conferma operazione");
    await ok();
    await expect(button("Scarica PNG")).toBeVisible();
    await click("Sessioni");
  }
  await click("Notifiche 4");
  await page.getByRole("button", { name: /Vita · 4 presenze/ }).click();
  await ok();
  await expect(button("Notifiche 3")).toBeVisible();
  await click("Stats");
  await expect(page.locator(".streaks")).toContainText("4/12");
  await page.reload();
  await page.getByRole("navigation").getByText("Cassa").click();
  await page.locator("summary").filter({ hasText: name }).click();
  await click("Salda tutto →");
  await click("Conferma operazione");
  await ok();
  await click("Ranking");
  await expect(page.locator("summary").filter({ hasText: name })).toContainText(
    "1,50",
  );
  await click("Profilo");
  await click("Cookie e note d’uso");
  await expect(page.getByRole("dialog")).toContainText("Premi e cassa");
  await page.keyboard.press("Escape");
  await click("Esci");
  await fill("name", name);
  await fill("pin", "01234");
  await click("Entra");
  await expect(page.locator(".hero h2")).toContainText("0,00");
  await page.waitForTimeout(500);
  for (const width of [320, 375, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "/tmp/home.png", fullPage: true });
  await page.context().setOffline(true);
  await expect(page.getByRole("status")).toContainText("offline");
  await page.context().setOffline(false);
  expect(
    (await db`select sum(amount)::int as paid from allocations`)[0].paid,
  ).toBe(150);
});
test("Permessi, conflitti, revoca e rate limit", async ({
  playwright,
  baseURL,
}) => {
  expect(process.env.DATABASE_URL).toMatch(
    /@127\.0\.0\.1:55439\/mastercess_test[0-9]*$/,
  );
  const ctx = () =>
    playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Origin: baseURL! },
    });
  const admin = await ctx(),
    athlete = await ctx(),
    coach = await ctx();
  const post = (client: typeof admin, action: string, b = {}) =>
    client.post("/api", { data: { action, ...b } });
  const [owner] =
    await db`select name from members where admin and active and name like 'Test %' limit 1`;
  expect(
    (await post(admin, "login", { name: owner.name, pin: "01234" })).ok(),
  ).toBe(true);
  const read = async () => await (await post(admin, "read")).json();
  const create = async (client: typeof admin, isCoach: boolean) => {
    const version = (await read()).version,
      name = "Test " + Date.now();
    const { code } = await (
      await post(admin, "create", {
        request: crypto.randomUUID(),
        version,
        data: { name, coach: isCoach, admin: false },
      })
    ).json();
    const pending = await read();
    const id = pending.members.find(
      (m: { name: string }) => m.name === name,
    ).id;
    expect(pending.activation[id]).toBe("Da attivare");
    const renewed = await post(admin, "reinvite", {
      uid: id,
      version: pending.version,
      request: crypto.randomUUID(),
    });
    const activation = {
      code: (await renewed.json()).code,
      pin: "0012",
      confirm: "0012",
    };
    expect(
      (await post(client, "activate", { ...activation, code })).status(),
    ).toBe(401);
    expect((await post(client, "activate", activation)).ok()).toBe(true);
    expect((await post(client, "activate", activation)).status()).toBe(401);
    expect((await read()).activation[id]).toBe("Attivo");
    return id;
  };
  const uid = await create(athlete, false);
  await create(coach, true);
  const state = await read(),
    cmd = { uid, request: crypto.randomUUID(), version: state.version };
  expect((await post(athlete, "cash", cmd)).status()).toBe(403);
  expect((await post(coach, "reset", cmd)).status()).toBe(403);
  const other = { ...cmd, request: crypto.randomUUID() };
  const results = await Promise.all([
    post(admin, "reset", cmd),
    post(admin, "reset", other),
  ]);
  expect(results.map((r) => r.status()).sort()).toEqual([200, 409]);
  expect(
    (await post(admin, "reset", results[0].ok() ? cmd : other)).status(),
  ).toBe(200);
  expect((await post(athlete, "read")).status()).toBe(401);
  for (let i = 0; i < 7; i++)
    expect(
      (
        await post(athlete, "login", { name: "inesistente", pin: "1234" })
      ).status(),
    ).toBe(i === 6 ? 429 : 401);
  await db.end();
});
