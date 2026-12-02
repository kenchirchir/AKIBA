export const reportReasons = [
  "not-a-tailor",
  "payment-upfront",
  "fake-photos",
  "disappeared",
  "abusive",
  "other",
] as const;

export type ReportReason = (typeof reportReasons)[number];

export const maxReportDetails = 500;
export const minOtherDetails = 10;
export const maxReportsPerVisitorPerDay = 5;

export const reportOutcomes = ["dismissed", "actioned"] as const;

export type ReportOutcome = (typeof reportOutcomes)[number];

export const reportViews = ["open", "reviewed"] as const;

export type ReportView = (typeof reportViews)[number];
