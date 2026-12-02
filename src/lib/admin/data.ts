import "server-only";
import { z } from "zod";
import { requireAdmin } from "./auth";
import type { ReportView } from "@/lib/reports/options";
import type { TailorStatus } from "./options";

export async function getOverview() {
  const { supabase } = await requireAdmin();
  const count = (table: "tailors" | "garments", status: string) => {
    const query = supabase
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("status", status);
    return (table === "garments" ? query.is("archived_at", null) : query).then(
      ({ count: total }) => total ?? 0,
    );
  };

  const openReports = supabase
    .from("tailor_reports")
    .select("id", { count: "exact", head: true })
    .eq("status", "open")
    .then(({ count: total }) => total ?? 0);

  const [
    pendingTailors,
    verifiedTailors,
    suspendedTailors,
    pendingGarments,
    reports,
  ] = await Promise.all([
    count("tailors", "pending"),
    count("tailors", "verified"),
    count("tailors", "suspended"),
    count("garments", "pending"),
    openReports,
  ]);

  return {
    pendingTailors,
    verifiedTailors,
    suspendedTailors,
    pendingGarments,
    openReports: reports,
  };
}

export async function getReports(view: ReportView) {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("tailor_reports")
    .select(
      "id, reason, details, status, visitor_id, created_at, reviewed_at, tailors(id, shop_name, owner_name, status, avatar_public_id), garments(id, name)",
    )
    .in("status", view === "open" ? ["open"] : ["dismissed", "actioned"])
    .order(view === "open" ? "created_at" : "reviewed_at", {
      ascending: false,
    })
    .limit(200);

  if (error) throw new Error(`Could not load reports: ${error.message}`);

  const groups = new Map<
    string,
    {
      tailor: NonNullable<(typeof data)[number]["tailors"]>;
      reports: typeof data;
      reporters: Set<string>;
    }
  >();

  for (const report of data) {
    if (!report.tailors) continue;
    const group = groups.get(report.tailors.id) ?? {
      tailor: report.tailors,
      reports: [],
      reporters: new Set<string>(),
    };
    group.reports.push(report);
    if (report.visitor_id) group.reporters.add(report.visitor_id);
    groups.set(report.tailors.id, group);
  }

  const list = [...groups.values()].map(({ reporters, ...group }) => ({
    ...group,
    reporters: reporters.size,
  }));

  return view === "open"
    ? list.sort((first, second) => second.reports.length - first.reports.length)
    : list;
}

export type ReportGroup = Awaited<ReturnType<typeof getReports>>[number];

export async function getAdminTailors(status: TailorStatus) {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("tailors")
    .select(
      "id, shop_name, owner_name, district, sector, status, is_sample, created_at, profiles(phone), garments(count)",
    )
    .eq("status", status)
    .order("created_at", { ascending: status !== "verified" });

  if (error) throw new Error(`Could not load tailors: ${error.message}`);

  return data.map(({ garments, ...tailor }) => ({
    ...tailor,
    garmentCount: garments[0]?.count ?? 0,
  }));
}

export async function getAdminTailor(id: string) {
  if (!z.uuid().safeParse(id).success) return null;

  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("tailors")
    .select(
      "id, shop_name, owner_name, district, sector, shop_address, tailoring_types, tailoring_since, about, avatar_public_id, status, verified_at, is_sample, created_at, profiles(phone), tailor_verifications(association, official_name, visit_date, consent_given, notes), garments(id, name, status), tailor_reports(id, reason, status, created_at), inviter:tailors!invited_by(shop_name)",
    )
    .eq("id", id)
    .order("created_at", {
      referencedTable: "tailor_reports",
      ascending: false,
    })
    .maybeSingle();

  if (error) throw new Error(`Could not load the tailor: ${error.message}`);
  return data;
}

export type AdminTailor = NonNullable<
  Awaited<ReturnType<typeof getAdminTailor>>
>;

export async function getPendingGarments() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("garments")
    .select(
      "id, name, category, subcategory, material, audience, description, story, price_rwf, making_days, updated_at, tailors(id, shop_name, owner_name, status), garment_photos(public_id, width, height)",
    )
    .eq("status", "pending")
    .is("archived_at", null)
    .order("updated_at")
    .order("position", { referencedTable: "garment_photos" });

  if (error) throw new Error(`Could not load garments: ${error.message}`);
  return data;
}

export type PendingGarment = Awaited<
  ReturnType<typeof getPendingGarments>
>[number];

export async function getResearchReport() {
  const { supabase } = await requireAdmin();
  const [summary, garments, participants] = await Promise.all([
    supabase.rpc("admin_report_summary").single(),
    supabase.rpc("admin_garment_report"),
    supabase.rpc("admin_participant_report"),
  ]);

  const error = summary.error ?? garments.error ?? participants.error;
  if (error) throw new Error(`Could not load the report: ${error.message}`);

  return {
    summary: summary.data,
    garments: garments.data ?? [],
    participants: participants.data ?? [],
  };
}

export type ResearchReport = Awaited<ReturnType<typeof getResearchReport>>;
