import { describe, expect, it } from "vitest";
import { reportFieldErrors, reportSchema } from "@/lib/reports/validation";

const valid = {
  tailorId: "00000000-0000-4000-8000-000000000301",
  garmentId: "00000000-0000-4000-8000-000000000302",
  reason: "payment-upfront",
  details: "  Asked for the full price on MoMo before any fitting.  ",
};

describe("report form", () => {
  it("accepts a complete report and trims the details", () => {
    expect(reportSchema.parse(valid)).toEqual({
      ...valid,
      details: "Asked for the full price on MoMo before any fitting.",
    });
  });

  it("allows a report from a tailor page with no garment and no details", () => {
    expect(
      reportSchema.parse({ ...valid, garmentId: "", details: "   " }),
    ).toMatchObject({ garmentId: null, details: null });
  });

  it("needs a reason from the list", () => {
    const parsed = reportSchema.safeParse({ ...valid, reason: "spam" });
    expect(reportFieldErrors(parsed.error!)).toEqual({
      reason: "reasonRequired",
    });
  });

  it("needs details when the reason is something else", () => {
    const parsed = reportSchema.safeParse({
      ...valid,
      reason: "other",
      details: "bad",
    });
    expect(reportFieldErrors(parsed.error!)).toEqual({
      details: "detailsRequired",
    });
  });

  it("refuses details longer than 500 characters and unknown tailors", () => {
    const parsed = reportSchema.safeParse({
      ...valid,
      tailorId: "not-a-tailor",
      details: "x".repeat(501),
    });
    expect(reportFieldErrors(parsed.error!)).toEqual({
      tailorId: "unavailable",
      details: "detailsTooLong",
    });
  });
});
