import { describe, expect, it } from "vitest";
import { shopDetailsSchema, signUpSchema } from "@/lib/auth/validation";

const valid = {
  fullName: "Aline Uwase",
  phone: "0788 000 001",
  pin: "48213",
  district: "gasabo",
  sector: "kimironko",
  tailoringTypes: ["dressmaking"],
  years: "6",
  months: "2",
  shopAddress: "Kimironko Market, stall 42",
  terms: "on",
};
const inviter = "00000000-0000-4000-8000-000000000401";

describe("tailor invites at sign-up", () => {
  it("keeps the inviting shop when the link has one", () => {
    expect(signUpSchema.parse({ ...valid, invitedBy: inviter })).toMatchObject({
      invitedBy: inviter,
    });
  });

  it("signs up without an invite", () => {
    expect(signUpSchema.parse({ ...valid, invitedBy: "" })).toMatchObject({
      invitedBy: null,
    });
  });

  it("refuses an invite that is not a shop ID", () => {
    expect(
      signUpSchema.safeParse({ ...valid, invitedBy: "someone" }).success,
    ).toBe(false);
  });

  it("carries the invite into the saved shop details", () => {
    const details = {
      fullName: "Aline Uwase",
      district: "gasabo",
      sector: "kimironko",
      shopAddress: "Kimironko Market, stall 42",
      tailoringTypes: ["dressmaking"],
      tailoringSince: "2020-01-01",
    };
    expect(
      shopDetailsSchema.parse({ ...details, invitedBy: inviter }).invitedBy,
    ).toBe(inviter);
    expect(shopDetailsSchema.parse(details).invitedBy).toBeUndefined();
  });
});
