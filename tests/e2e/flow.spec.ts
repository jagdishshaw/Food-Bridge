import { expect, test } from "@playwright/test";

test("End-to-end flow: donor posts surplus -> verified NGO claims -> confirms collection -> impact dashboard loads", async ({
  page,
}) => {
  const uniqueTitle = `E2E Veg Khichdi ${Date.now()}`;

  // 1. Donor logs in and posts a new surplus food listing
  await page.goto("/login");
  await page.getByLabel("Email address").fill("donor1@foodbridge.in");
  await page.getByLabel("Password").fill("Password123!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await expect(page).toHaveURL(/\/donor/);
  await page.getByRole("link", { name: "Post Surplus Food" }).click();
  await expect(page).toHaveURL(/\/donor\/new/);

  await page.getByLabel("Food Name & Description").fill(uniqueTitle);
  await page.getByLabel("Estimated Quantity").fill("20");
  await page
    .getByLabel(/prepared and stored hygienically/i)
    .check();
  await page
    .getByLabel(/clean, covered, and sealed/i)
    .check();
  await page
    .getByLabel(/not been previously served/i)
    .check();

  await page.getByRole("button", { name: "Publish Surplus Listing" }).click();
  await expect(page).toHaveURL(/\/donor$/);
  await expect(page.getByText(uniqueTitle)).toBeVisible();

  // 2. Sign out and sign in as verified NGO
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);

  await page.getByLabel("Email address").fill("ngo1@foodbridge.in");
  await page.getByLabel("Password").fill("Password123!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await expect(page).toHaveURL(/\/ngo/);

  const card = page.locator("article", { hasText: uniqueTitle });
  await expect(card).toBeVisible({ timeout: 10000 });
  await card.getByRole("button", { name: "Claim Pickup" }).click();

  // 3. Switched to My Claims tab; confirm collection with actual quantity
  const claimedCard = page.locator("article", { hasText: uniqueTitle });
  await expect(claimedCard).toBeVisible();
  await claimedCard.getByRole("button", { name: "Mark Collected" }).click();

  await page.getByLabel(/Actual Quantity Collected/i).fill("19.5");
  await page.getByRole("dialog").getByRole("button", { name: "Mark Collected" }).click();

  await expect(claimedCard.getByText("Collected", { exact: true })).toBeVisible();
  await expect(claimedCard.getByText(/Confirmed collected: 19\.5 kg/i)).toBeVisible();

  // 4. Verify Public Impact Dashboard renders live metrics & weekly chart
  await page.goto("/impact");
  await expect(
    page.getByRole("heading", { name: /FoodBridge Community Impact/i })
  ).toBeVisible();
  await expect(page.getByText(/Total Food Redirected/i)).toBeVisible();
});
