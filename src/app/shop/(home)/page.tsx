import type { Metadata } from "next";
import Link from "next/link";
import { ArrowBigUp, CircleCheck, Eye, Hourglass, Shirt } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { InviteCard } from "@/components/shop/invite-card";
import { MyGarmentCard } from "@/components/shop/my-garment-card";
import { buttonClasses } from "@/components/ui/button";
import { getMyGarments } from "@/lib/shop/garments";
import { getMyInvites } from "@/lib/shop/invites";
import { requireTailor } from "@/lib/tailor";

const notices = [
  "uploaded",
  "saved",
  "deleted",
  "archived",
  "restored",
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Shop");
  return { title: t("title") };
}

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const tailor = await requireTailor();
  const [params, garments, invites, t] = await Promise.all([
    searchParams,
    getMyGarments(tailor.id),
    tailor.status === "verified" ? getMyInvites() : null,
    getTranslations("Shop"),
  ]);
  const firstName = tailor.owner_name.split(/\s+/)[0];
  const notice = notices.find((key) => params[key] === "1");
  const views = garments.reduce((total, garment) => total + garment.views, 0);
  const upvotes = garments.reduce(
    (total, garment) => total + garment.upvotes,
    0,
  );
  const live = garments.filter((garment) => garment.archived_at === null);
  const archived = garments.filter((garment) => garment.archived_at !== null);

  return (
    <main className="flex-1">
      <div className="px-4 pt-4 pb-12 lg:px-10 lg:pt-10">
        <h1 className="sr-only lg:not-sr-only lg:text-[28px] lg:leading-tight lg:font-semibold lg:tracking-[-0.02em]">
          {t("title")}
        </h1>
        <p className="text-body text-secondary lg:mt-1">
          {t("greeting", { name: firstName, shop: tailor.shop_name })}
        </p>
        {notice && (
          <p
            role="status"
            className="mt-5 flex items-start gap-2 rounded-card bg-brand-50 px-3 py-3 text-sm text-ink lg:mt-8 lg:max-w-3xl"
          >
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-teal" />
            {t(`notices.${notice}`)}
          </p>
        )}
        {tailor.status === "pending" && (
          <section className="mt-5 flex gap-3 rounded-card bg-warning-50 p-4 text-warning-ink lg:mt-8 lg:max-w-3xl">
            <Hourglass className="mt-0.5 size-5 shrink-0" />
            <div>
              <h2 className="text-section">{t("pendingTitle")}</h2>
              <p className="mt-1 text-body">{t("pendingBody")}</p>
            </div>
          </section>
        )}
        <dl className="mt-5 grid grid-cols-2 gap-3 lg:mt-8 lg:grid-cols-3 lg:gap-6">
          <div className="flex flex-col justify-between gap-4 rounded-card bg-linear-to-b from-brand-50 to-white p-4 md:p-6 lg:min-h-44 lg:p-8">
            <dt className="flex items-center justify-between text-sm text-ink md:text-base lg:text-lg">
              {t("garments")}
              <Shirt
                aria-hidden="true"
                className="size-5 text-secondary lg:size-6"
              />
            </dt>
            <dd className="text-[28px] leading-none font-semibold text-ink md:text-[36px] lg:text-[48px]">
              {live.length}
            </dd>
          </div>
          <div className="flex flex-col justify-between gap-4 rounded-card bg-linear-to-b from-brand-50 to-white p-4 md:p-6 lg:min-h-44 lg:p-8">
            <dt className="flex items-center justify-between text-sm text-ink md:text-base lg:text-lg">
              {t("storyViews")}
              <Eye
                aria-hidden="true"
                className="size-5 text-secondary lg:size-6"
              />
            </dt>
            <dd className="text-[28px] leading-none font-semibold text-ink md:text-[36px] lg:text-[48px]">
              {views}
            </dd>
          </div>
          <div className="col-span-2 flex flex-col justify-between gap-4 rounded-card bg-linear-to-b from-brand-50 to-white p-4 md:p-6 lg:col-span-1 lg:min-h-44 lg:p-8">
            <dt className="flex items-center justify-between text-sm text-ink md:text-base lg:text-lg">
              {t("upvotes")}
              <ArrowBigUp
                aria-hidden="true"
                className="size-5 text-secondary lg:size-6"
              />
            </dt>
            <dd className="text-[28px] leading-none font-semibold text-ink md:text-[36px] lg:text-[48px]">
              {upvotes}
            </dd>
          </div>
        </dl>
        {invites && (
          <InviteCard
            tailorId={tailor.id}
            joined={invites.joined}
            verified={invites.verified}
          />
        )}
        <h2 className="mt-8 text-[19px] text-ink lg:mt-10">
          {t("myGarments")}
        </h2>
        {live.length === 0 ? (
          <div className="mt-4 flex flex-col items-start gap-4 rounded-card border border-dashed border-line bg-surface p-5 lg:max-w-xl">
            <p className="text-body text-secondary">
              {archived.length > 0 ? t("noLive") : t("empty")}
            </p>
            <Link href="/shop/upload" className={buttonClasses()}>
              {archived.length > 0 ? t("upload") : t("uploadFirst")}
            </Link>
          </div>
        ) : (
          <ul className="mt-4 grid grid-cols-2 gap-x-3.5 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 xl:grid-cols-5">
            {live.map((garment) => (
              <li key={garment.id}>
                <MyGarmentCard garment={garment} />
              </li>
            ))}
          </ul>
        )}
        {archived.length > 0 && (
          <section className="mt-10">
            <h2 className="text-[19px] text-ink">
              {t("archived", { count: archived.length })}
            </h2>
            <p className="mt-1 text-body text-secondary">{t("archivedHelp")}</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-3.5 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 xl:grid-cols-5">
              {archived.map((garment) => (
                <li key={garment.id}>
                  <MyGarmentCard garment={garment} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
