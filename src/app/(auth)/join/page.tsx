import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { JoinForm } from "@/components/auth/join-form";
import { AuthHeader } from "@/components/layout/auth-header";
import { getCurrentTailor } from "@/lib/tailor";
import { getInviter } from "@/lib/tailors";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Join");
  return { title: t("title") };
}

export default async function JoinPage({ searchParams }: PageProps<"/join">) {
  if (await getCurrentTailor()) redirect("/shop");

  const { invite } = await searchParams;
  const inviter = await getInviter(
    typeof invite === "string" ? invite : undefined,
  );
  const t = await getTranslations("Join");

  return (
    <>
      <AuthHeader title={t("title")} />
      <JoinForm inviter={inviter} />
    </>
  );
}
