import { test, expect } from "@playwright/test";
test("Installazione da Safari e apertura dalla Home", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1",
  });
  await page.goto("/installa");
  await expect(page.getByText("Apri come app web")).toBeVisible();
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "standalone", { value: true }),
  );
  await page.reload();
  await expect(page).toHaveURL(baseURL + "/");
  await page.close();
});
test("Android richiede un tocco e gestisce annullamento e conferma", async ({
  page,
}) => {
  await page.goto("/installa");
  await expect(page.getByText("Chrome", { exact: true })).toBeVisible();
  for (const outcome of ["dismissed", "accepted"]) {
    await page.evaluate(
      (outcome) =>
        window.dispatchEvent(
          Object.assign(new Event("beforeinstallprompt"), {
            prompt: async () => {},
            userChoice: Promise.resolve({ outcome }),
          }),
        ),
      outcome,
    );
    await page.getByRole("button", { name: "Installa app" }).click();
    if (outcome === "dismissed")
      await expect(page.getByText("Chrome", { exact: true })).toBeVisible();
  }
  await expect(page.getByText("Ci siamo!")).toBeVisible();
});
