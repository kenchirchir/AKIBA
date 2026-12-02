import { expect, test, type Locator, type Page } from "@playwright/test";
import { garmentName } from "./test-data";

async function clickAndWaitForAction(page: Page, target: Locator) {
  await Promise.all([
    page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        Boolean(response.request().headers()["next-action"]),
    ),
    target.click(),
  ]);
}

test("a buyer upvotes a story once and can take it back", async ({ page }) => {
  await page.goto(`/garments/${process.env.E2E_GARMENT_ID}`);
  const upvote = page.getByRole("button", { name: "Upvote this story" });
  await expect(upvote).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByText("No upvotes yet")).toBeVisible();

  await clickAndWaitForAction(page, upvote);
  await expect(upvote).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("1 upvote", { exact: true })).toBeVisible();

  await page.reload();
  await expect(upvote).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("1 upvote", { exact: true })).toBeVisible();

  await page.goto("/garments?sort=upvoted&q=e2e");
  await expect(
    page.getByRole("link", { name: "Most upvoted" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(page.getByText(garmentName)).toBeVisible();

  await page.goto(`/garments/${process.env.E2E_GARMENT_ID}`);
  await clickAndWaitForAction(page, upvote);
  await expect(upvote).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByText("No upvotes yet")).toBeVisible();
});
