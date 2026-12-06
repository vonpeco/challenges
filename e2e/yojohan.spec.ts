import { devices, expect, test } from "@playwright/test";

test.describe("Android navigation", () => {
  const { viewport, deviceScaleFactor, isMobile, hasTouch, userAgent } = devices["Pixel 7"];
  test.use({ viewport, deviceScaleFactor, isMobile, hasTouch, userAgent });

  test("keeps all sections and quick access reachable", async ({ page }) => {
    await page.route("**/api/animelist?**", route => route.fulfill({ json: { data: [], paging: {} } }));
    await page.route("https://api.jikan.moe/v4/seasons/**", route => route.fulfill({json:{data:[],pagination:{has_next_page:false}}}));
    await page.goto("./");
    await expect(page).toHaveTitle("yojohan.");
    await expect(page.locator(".brand [lang=ja]")).toHaveText("四畳半");

    const navigation = page.getByRole("navigation", { name: "Navegación principal" });
    await expect(navigation).toHaveCSS("position", "fixed");
    const quickAccess = page.getByRole("button", { name: "Abrir acceso rápido" });
    const navBounds = (await navigation.boundingBox())!;
    const quickBounds = (await quickAccess.boundingBox())!;
    expect(quickBounds.y + quickBounds.height).toBeLessThan(navBounds.y);

    const sections = ["Anime Feed", "Ask Peco", "Dashboard", "Config", "Challenges", "Stats", "Import", "Settings", "Schedule", "Seasonal"];
    await expect(navigation.getByRole("button")).toHaveCount(sections.length);
    for (const section of sections) {
      const button = navigation.getByRole("button", { name: section, exact: true });
      await expect(button.locator("svg.lucide")).toHaveAttribute("aria-hidden", "true");
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await button.tap();
      await expect(button).toHaveAttribute("aria-current", "page");
      await expect(navigation.locator('[aria-current="page"]')).toHaveCount(1);
      await expect(page.locator(".topbar")).toContainText(section);
    }
    await quickAccess.tap();
    await expect(page.getByRole("combobox", { name: "Perfil activo del acceso rápido" })).toBeVisible();
  });
});

test("brands the opening screen before the app loads", async ({ page }) => {
  await page.route("**/assets/*.js", route => route.abort());
  await page.goto("./");
  const loading = page.getByRole("status");
  await expect(loading).toContainText("yojohan.");
  await expect(loading).toContainText("四畳半");
  await expect(loading).toContainText("Your own little anime galaxy.");
  await expect.poll(() => loading.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
});

test("public deep links resolve the brand and existing PWA identity", async ({ page, request }) => {
  await page.route("**/api/animelist?**", route => route.fulfill({ json: { data: [], paging: {} } }));
  await page.route("**/api/publication?slug=vonpeco-challenges", route => route.fulfill({ json: { publication: { challenges: [
    { id: "legacy", name: "Challenge publicado", categories: [] }
  ] } } }));
  await page.goto("./share/vonpeco-challenges");
  const brand = page.locator(".public-identity");
  await expect(brand).toContainText("yojohan.");
  await expect(page.locator(".public-footer")).toContainText("yojohan. · 四畳半");
  await expect(brand.locator("[lang=ja]")).toHaveText("四畳半");
  await expect(brand).toContainText("Your own little anime galaxy.");
  await expect.poll(() => brand.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Challenges", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Challenge publicado" })).toBeVisible();

  const manifestHref = (await page.locator('link[rel="manifest"]').getAttribute("href"))!;
  const manifest = await request.get(new URL(manifestHref, page.url()).href);
  expect(manifest.ok()).toBe(true);
  expect(await manifest.json()).toMatchObject({
    name: "yojohan.",
    short_name: "yojohan.",
    description: "Your own little anime galaxy.",
    id: "./",
    start_url: "./",
    scope: "./"
  });
});
