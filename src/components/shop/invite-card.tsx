"use client";

import { useState } from "react";
import { Check, Copy, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

type InviteCardProps = {
  tailorId: string;
  joined: number;
  verified: number;
};

export function InviteCard({ tailorId, joined, verified }: InviteCardProps) {
  const t = useTranslations("Shop.invite");
  const [copied, setCopied] = useState(false);

  async function copy() {
    const link = `${window.location.origin}/join?invite=${tailorId}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      window.prompt(t("copyPrompt"), link);
    }
  }

  return (
    <section className="mt-5 flex flex-col gap-3 rounded-card border border-line-soft bg-white p-4 md:flex-row md:items-center md:justify-between md:p-6 lg:mt-6">
      <div className="flex gap-3">
        <UserPlus className="mt-0.5 size-5 shrink-0 text-teal" />
        <div>
          <h2 className="text-section">{t("title")}</h2>
          <p className="mt-1 text-body text-secondary">{t("body")}</p>
          <p className="mt-1 text-caption text-secondary">
            {t("count", { joined, verified })}
          </p>
        </div>
      </div>
      <Button variant="secondary" onClick={copy} className="shrink-0">
        {copied ? <Check /> : <Copy />}
        {copied ? t("copied") : t("copy")}
      </Button>
    </section>
  );
}
