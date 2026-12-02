"use client";

import { useState } from "react";
import { Flag, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionForm } from "@/components/forms/use-action-form";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/cn";
import { reportTailor } from "@/lib/reports/actions";
import type { ReportErrorKey, ReportFormState } from "@/lib/reports/errors";
import { maxReportDetails, reportReasons } from "@/lib/reports/options";

type ReportSheetProps = {
  tailorId: string;
  shopName: string;
  garmentId?: string;
  className?: string;
};

function ReportForm({
  tailorId,
  shopName,
  garmentId,
  onClose,
}: Omit<ReportSheetProps, "className"> & { onClose: () => void }) {
  const t = useTranslations("ReportForm");
  const { formRef, onSubmit, onChange, error, pending, state } = useActionForm(
    reportTailor,
    {} as ReportFormState,
    (key: ReportErrorKey) => t(`errors.${key}`),
  );

  if (state.sent) {
    return (
      <div className="flex flex-col gap-5">
        <p
          role="status"
          className="flex gap-3 rounded-card bg-brand-50 p-4 text-body text-ink"
        >
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-teal" />
          {t("thanks", { shop: shopName })}
        </p>
        <Button size="lg" variant="secondary" onClick={onClose}>
          {t("close")}
        </Button>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onChange={onChange}
      noValidate
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="tailorId" value={tailorId} />
      <input type="hidden" name="garmentId" value={garmentId ?? ""} />
      <p className="text-body text-secondary">
        {t("intro", { shop: shopName })}
      </p>

      <Field
        id="report-reason"
        label={t("reason")}
        required
        error={error("reason")}
      >
        {(control) => (
          <Select {...control} name="reason" defaultValue="">
            <option value="" disabled>
              {t("choose")}
            </option>
            {reportReasons.map((reason) => (
              <option key={reason} value={reason}>
                {t(`reasons.${reason}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field
        id="report-details"
        label={t("details")}
        hint={t("detailsHint", { max: maxReportDetails })}
        error={error("details")}
      >
        {(control) => (
          <Textarea
            {...control}
            name="details"
            maxLength={maxReportDetails}
            placeholder={t("detailsPlaceholder")}
          />
        )}
      </Field>

      <FormMessage message={error("form")} />

      <div className="grid grid-cols-2 gap-3">
        <Button type="submit" size="lg" variant="danger" disabled={pending}>
          {pending ? t("sending") : t("send")}
        </Button>
        <Button variant="secondary" size="lg" onClick={onClose}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  );
}

export function ReportSheet({ className, ...props }: ReportSheetProps) {
  const t = useTranslations("ReportForm");
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setRound((value) => value + 1);
          setOpen(true);
        }}
        className={cn(
          "flex min-h-11 w-fit cursor-pointer items-center gap-1.5 rounded-sm text-caption font-medium text-secondary transition-colors hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal",
          className,
        )}
      >
        <Flag className="size-4" />
        {t("open")}
      </button>
      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title={t("title")}
      >
        <ReportForm key={round} {...props} onClose={() => setOpen(false)} />
      </BottomSheet>
    </>
  );
}
