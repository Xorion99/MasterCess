import { test, expect } from "@playwright/test";

test("Il link apre il primo accesso e rimuove il codice dalla barra degli indirizzi", async ({
  page,
}) => {
  const code = "ab".repeat(32);
  await page.route("**/api", (route) =>
    route.fulfill({ status: 401, json: { error: "Accesso richiesto" } }),
  );
  await page.goto("/#invito=" + code);
  await expect(page.getByLabel("Codice di attivazione")).toHaveValue(code);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText("Attiva account", { exact: true })).toBeVisible();
});
