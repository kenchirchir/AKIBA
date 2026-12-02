import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, ExternalLink, Flag } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { resolveReports } from "@/lib/admin/actions";
import { getReports, type ReportGroup } from "@/lib/admin/data";
import { cn } from "@/lib/cn";
import {
  reportOutcomes,
  reportReasons,
  reportViews,
  type ReportView,
} from "@/lib/reports/options";

const statusTones = {
  pending: "warning",
  verified: "success",
  suspended: "danger",
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.reports");
  return { title: t("title"), robots: { index: false } };
}

function ResolveButton({
  tailorId,
  outcome,
  label,
  variant,
}: {
  tailorId: string;
  outcome: "dismissed" | "actioned";
  label: string;
  variant: "danger" | "secondary";
}) {
  return (
    <form action={resolveReports}>
      <input type="hidden" name="tailorId" value={tailorId} />
      <input type="hidden" name="outcome" value={outcome} />
      <Button type="submit" variant={variant}>
        {label}
      </Button>
    </form>
  );
}

async function GroupCard({
  group,
  view,
}: {
  group: ReportGroup;
  view: ReportView;
}) {
  const [t, tailors, format] = await Promise.all([
    getTranslations("Admin.reports"),
    getTranslations("Admin.tailors"),
    getFormatter(),
  ]);
  const { tailor, reports, reporters } = group;
  const status =
    tailor.status === "verified" || tailor.status === "suspended"
      ? tailor.status
      : "pending";
  const date = (value: string) =>
    format.dateTime(new Date(value), {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <li className="flex flex-col gap-4 rounded-card border border-line-soft bg-white p-5 lg:p-6">
      <div className="flex items-center gap-4">
        <Avatar name={tailor.shop_name} publicId={tailor.avatar_public_id} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-subheading">{tailor.shop_name}</h2>
          <p className="truncate text-caption text-secondary">
            {tailor.owner_name}
          </p>
        </div>
        <Badge variant={statusTones[status]}>
          {tailors(`status.${status}`)}
        </Badge>
      </div>
      <p className="flex items-center gap-2 text-body font-semibold text-ink">
        <Flag className="size-4 text-danger" />
        {t("count", { reports: reports.length, reporters })}
      </p>
      <ul className="flex flex-col divide-y divide-line-soft">
        {reports.map((report) => {
          const reason = reportReasons.find((item) => item === report.reason);
          const outcome = reportOutcomes.find((item) => item === report.status);

          return (
            <li key={report.id} className="flex flex-col gap-1 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="text-[15px] font-semibold text-ink">
                  {reason ? t(`reasons.${reason}`) : report.reason}
                </span>
                <span className="text-caption text-secondary">
                  {date(report.created_at)}
                </span>
              </div>
              {report.details && (
                <p className="text-body whitespace-pre-line text-ink-soft">
                  {report.details}
                </p>
              )}
              {report.garments && (
                <Link
                  href={`/garments/${report.garments.id}`}
                  className="flex w-fit items-center gap-1 text-caption font-semibold text-teal hover:underline"
                >
                  {t("about", { garment: report.garments.name })}
                  <ExternalLink className="size-3.5" />
                </Link>
              )}
              {view === "reviewed" && outcome && (
                <p className="text-caption text-secondary">
                  {t(`outcomes.${outcome}`, {
                    date: report.reviewed_at ? date(report.reviewed_at) : "",
                  })}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        {view === "open" && status === "verified" && (
          <ResolveButton
            tailorId={tailor.id}
            outcome="actioned"
            label={t("suspend")}
            variant="danger"
          />
        )}
        {view === "open" && (
          <ResolveButton
            tailorId={tailor.id}
            outcome={status === "suspended" ? "actioned" : "dismissed"}
            label={status === "suspended" ? t("close") : t("dismiss")}
            variant="secondary"
          />
        )}
        <Link
          href={`/admin/tailors/${tailor.id}`}
          className="text-label font-semibold text-teal hover:underline"
        >
          {t("openTailor")}
        </Link>
      </div>
    </li>
  );
}

export default async function AdminReportsPage({
  searchParams,
}: PageProps<"/admin/reports">) {
  const params = await searchParams;
  const view = reportViews.find((item) => item === params.view) ?? "open";
  const notice = reportOutcomes.find((key) => params[key] === "1");
  const [groups, t] = await Promise.all([
    getReports(view),
    getTranslations("Admin.reports"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-title lg:text-[32px]">{t("title")}</h1>
        <p className="mt-1 text-body text-secondary lg:max-w-3xl">
          {t("intro")}
        </p>
      </div>
      {notice && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-card bg-brand-50 px-3 py-3 text-sm text-ink lg:max-w-3xl"
        >
          <CircleCheck className="mt-0.5 size-4 shrink-0 text-teal" />
          {t(`notices.${notice}`)}
        </p>
      )}
      <nav
        aria-label={t("tabs")}
        className="inline-flex w-fit gap-1 rounded-lg bg-mist p-[3px]"
      >
        {reportViews.map((item) => (
          <Link
            key={item}
            href={`/admin/reports?view=${item}`}
            aria-current={item === view ? "page" : undefined}
            className={cn(
              "flex h-[30px] items-center rounded-md px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-teal",
              item === view
                ? "bg-white font-semibold text-ink shadow-sm"
                : "font-medium text-prose hover:text-ink",
            )}
          >
            {t(`views.${item}`)}
          </Link>
        ))}
      </nav>
      {groups.length === 0 ? (
        <p className="rounded-card border border-dashed border-line bg-surface p-6 text-body text-secondary lg:max-w-2xl">
          {t(`empty.${view}`)}
        </p>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {groups.map((group) => (
            <GroupCard key={group.tailor.id} group={group} view={view} />
          ))}
        </ul>
      )}
    </div>
  );
}
