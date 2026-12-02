import { expect, test } from "@playwright/test";
import { logInAsAdmin } from "./helpers";
import { shopName } from "./test-data";

test("a buyer reports a tailor and the admin dismisses the report", async ({
  page,
}) => {
  await page.goto(`/garments/${process.env.E2E_GARMENT_ID}`);
  await page.getByRole("button", { name: "Report this tailor" }).click();
  const sheet = page.getByRole("dialog", { name: "Report this tailor" });
  await sheet.getByRole("button", { name: "Send report" }).click();
  await expect(sheet.getByText("Choose a reason.")).toBeVisible();

  await sheet.getByLabel("What went wrong?").selectOption("payment-upfront");
  await sheet
    .getByLabel("What happened?")
    .fill("Asked for the full price on MoMo before any fitting.");
  await sheet.getByRole("button", { name: "Send report" }).click();
  await expect(sheet.getByRole("status")).toContainText("Thank you");
  await sheet.getByText("Close", { exact: true }).click();
  await expect(sheet).toBeHidden();

  await logInAsAdmin(page);
  await page.goto("/admin/reports");
  const card = page.getByRole("listitem").filter({ hasText: shopName });
  await expect(card.getByText("1 report from 1 visitor")).toBeVisible();
  await expect(card.getByText("Asked me to pay before we met")).toBeVisible();

  await card.getByRole("button", { name: "Dismiss reports" }).click();
  await expect(page.getByRole("status")).toContainText(
    "The reports are dismissed",
  );
  await expect(page.getByText(shopName)).toHaveCount(0);

  await page.goto("/admin/reports?view=reviewed");
  await expect(page.getByText(shopName).first()).toBeVisible();
});
