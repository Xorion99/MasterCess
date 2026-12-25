import { test, expect } from "@playwright/test";
import { defaults } from "../domain";

test("Indietro ripristina calendario e schede senza duplicati", async ({
  page,
}) => {
  const me = { id: "player", name: "Leo", active: true };
  const game = {
    id: "match",
    state: "Prevista",
    t: Date.now() + 86400000,
    rows: {},
    coach: {},
    rules: defaults,
  };
  const s = {
    id: "season",
    name: "Test",
    members: { player: me },
    games: [game],
    open: {},
    payments: [],
  };
  await page.route("**/api", (route) =>
    route.fulfill({
      json: {
        me,
        members: [me],
        accounts: [],
        s,
        seasons: [s],
        seen: {},
        r: defaults,
        version: 1,
      },
    }),
  );
  await page.goto("/");
  const tab = (name: string) =>
    page.getByRole("navigation").getByRole("button", { name, exact: true });
  const back = () => page.evaluate(() => history.back());
  await tab("Sessioni").click();
  await tab("Sessioni").click();
  await page.getByRole("button", { name: "Elenco" }).click();
  await page.getByLabel("Stato", { exact: true }).selectOption("Prevista");
  await page.locator("button.wide").filter({ hasText: "Prevista" }).click();
  await expect(page.getByText("← Calendario")).toBeVisible();
  await back();
  await expect(page.getByLabel("Stato", { exact: true })).toHaveValue(
    "Prevista",
  );
  await page.locator("button.wide").filter({ hasText: "Prevista" }).click();
  await page.getByText("← Calendario").click();
  await expect(page.getByLabel("Stato", { exact: true })).toHaveValue(
    "Prevista",
  );
  await back();
  await expect(page.locator("h1")).toContainText("Ciao");
  await tab("Cassa").click();
  await tab("Profilo").click();
  await page.getByText("Leggi regolamento").click();
  await back();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("h1")).toHaveText("Profilo");
  await back();
  await expect(page.locator("h1")).toHaveText("Cassa");
  await back();
  await expect(page.locator("h1")).toContainText("Ciao");
});
