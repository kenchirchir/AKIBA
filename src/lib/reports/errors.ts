export const reportErrorKeys = [
  "reasonRequired",
  "detailsRequired",
  "detailsTooLong",
  "unavailable",
  "tooMany",
  "generic",
] as const;

export type ReportErrorKey = (typeof reportErrorKeys)[number];

export type ReportFormState = {
  errors?: Partial<Record<string, ReportErrorKey>>;
  sent?: boolean;
};

export function isReportErrorKey(value: string): value is ReportErrorKey {
  return (reportErrorKeys as readonly string[]).includes(value);
}
