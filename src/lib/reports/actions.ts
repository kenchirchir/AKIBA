"use server";

import { visitorId } from "@/lib/discover/visitor";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ReportFormState } from "./errors";
import { maxReportsPerVisitorPerDay } from "./options";
import { reportFieldErrors, reportSchema } from "./validation";

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function dayAgo() {
  return new Date(Date.now() - 86_400_000).toISOString();
}

export async function reportTailor(
  _state: ReportFormState,
  formData: FormData,
): Promise<ReportFormState> {
  const parsed = reportSchema.safeParse({
    tailorId: text(formData, "tailorId"),
    garmentId: text(formData, "garmentId"),
    reason: text(formData, "reason"),
    details: text(formData, "details"),
  });

  if (!parsed.success) return { errors: reportFieldErrors(parsed.error) };

  const report = parsed.data;
  const supabase = createAdminClient();
  const { data: tailor } = await supabase
    .from("tailors")
    .select("id")
    .eq("id", report.tailorId)
    .eq("status", "verified")
    .maybeSingle();

  if (!tailor) return { errors: { form: "unavailable" } };

  const { data: garment } = report.garmentId
    ? await supabase
        .from("garments")
        .select("id")
        .eq("id", report.garmentId)
        .eq("tailor_id", tailor.id)
        .maybeSingle()
    : { data: null };

  const visitor = await visitorId();
  const [recent, repeated] = await Promise.all([
    supabase
      .from("tailor_reports")
      .select("id", { count: "exact", head: true })
      .eq("visitor_id", visitor)
      .gte("created_at", dayAgo()),
    supabase
      .from("tailor_reports")
      .select("id", { count: "exact", head: true })
      .eq("visitor_id", visitor)
      .eq("tailor_id", tailor.id)
      .eq("status", "open"),
  ]);

  if ((repeated.count ?? 0) > 0) return { sent: true };
  if ((recent.count ?? 0) >= maxReportsPerVisitorPerDay) {
    return { errors: { form: "tooMany" } };
  }

  const { error } = await supabase.from("tailor_reports").insert({
    tailor_id: tailor.id,
    garment_id: garment?.id ?? null,
    reason: report.reason,
    details: report.details,
    visitor_id: visitor,
  });

  return error ? { errors: { form: "generic" } } : { sent: true };
}
