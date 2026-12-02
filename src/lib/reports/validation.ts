import { z } from "zod";
import { fieldErrors } from "@/lib/form-errors";
import { isReportErrorKey, type ReportErrorKey } from "./errors";
import { maxReportDetails, minOtherDetails, reportReasons } from "./options";

export const reportSchema = z
  .object({
    tailorId: z.uuid({ error: "unavailable" }),
    garmentId: z
      .union([z.uuid(), z.literal("")], { error: "generic" })
      .transform((value) => value || null),
    reason: z.enum(reportReasons, { error: "reasonRequired" }),
    details: z
      .string()
      .trim()
      .max(maxReportDetails, { error: "detailsTooLong" }),
  })
  .refine(
    (report) =>
      report.reason !== "other" || report.details.length >= minOtherDetails,
    { error: "detailsRequired", path: ["details"] },
  )
  .transform(({ details, ...report }) => ({
    ...report,
    details: details || null,
  }));

export type ReportDetails = z.infer<typeof reportSchema>;

export function reportFieldErrors(error: z.ZodError) {
  return fieldErrors<ReportErrorKey>(error, isReportErrorKey, "generic");
}
