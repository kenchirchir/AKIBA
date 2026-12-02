import Link from "next/link";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { feedSorts, type FeedSort } from "@/lib/garments";

type SortTabsProps = {
  current: FeedSort;
  params: Record<string, string>;
};

function hrefFor(sort: FeedSort, params: Record<string, string>) {
  const next = new URLSearchParams(params);
  next.delete("page");
  if (sort === "newest") next.delete("sort");
  else next.set("sort", sort);
  const query = next.toString();
  return query ? `/garments?${query}` : "/garments";
}

export function SortTabs({ current, params }: SortTabsProps) {
  const t = useTranslations("Feed");

  return (
    <nav
      aria-label={t("sortLabel")}
      className="mb-5 inline-flex w-fit gap-1 rounded-lg bg-mist p-[3px]"
    >
      {feedSorts.map((sort) => (
        <Link
          key={sort}
          href={hrefFor(sort, params)}
          scroll={false}
          aria-current={sort === current ? "page" : undefined}
          className={cn(
            "flex h-9 items-center rounded-md px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-teal",
            sort === current
              ? "bg-white font-semibold text-ink shadow-sm"
              : "font-medium text-prose hover:text-ink",
          )}
        >
          {t(`sorts.${sort}`)}
        </Link>
      ))}
    </nav>
  );
}
