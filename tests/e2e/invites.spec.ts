import { expect, test } from "@playwright/test";
import { logInAsTailor } from "./helpers";
import { shopName } from "./test-data";

test("a verified tailor's invite link opens sign-up with their shop name", async ({
  page,
}) => {
  await page.goto(`/join?invite=${process.env.E2E_TAILOR_ID}`);
  await expect(
    page.getByText(`${shopName} invited you to AKIBA`),
  ).toBeVisible();

  await page.goto(`/join?invite=${process.env.E2E_PENDING_TAILOR_ID}`);
  await expect(page.getByText("invited you to AKIBA")).toHaveCount(0);

  await logInAsTailor(page);
  await expect(
    page.getByRole("heading", { name: "Invite another tailor" }),
  ).toBeVisible();
  await expect(
    page.getByText("0 tailors joined through your link · 0 verified"),
  ).toBeVisible();
});
