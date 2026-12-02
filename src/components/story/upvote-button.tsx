"use client";

import { useState, useTransition } from "react";
import { ArrowBigUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { toggleUpvote, type UpvoteState } from "@/lib/upvotes/actions";

type UpvoteButtonProps = {
  garmentId: string;
  count: number;
  upvoted: boolean;
  className?: string;
};

export function UpvoteButton({
  garmentId,
  count,
  upvoted,
  className,
}: UpvoteButtonProps) {
  const t = useTranslations("GarmentStory");
  const [state, setState] = useState<UpvoteState>({ upvoted, count });
  const [pending, startTransition] = useTransition();

  function toggle() {
    const on = !state.upvoted;
    const previous = state;
    setState({ upvoted: on, count: Math.max(state.count + (on ? 1 : -1), 0) });

    startTransition(async () => {
      const result = await toggleUpvote(garmentId, on);
      setState(result ?? { ...previous, error: "unavailable" });
    });
  }

  return (
    <div className={cn("flex flex-col items-end gap-1", className)}>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={state.upvoted}
        className={cn(
          "flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:cursor-wait",
          state.upvoted
            ? "border-teal bg-brand-50 text-teal"
            : "border-line bg-white text-ink hover:bg-mist",
        )}
      >
        <ArrowBigUp
          aria-hidden="true"
          className={cn("size-5", state.upvoted && "fill-teal")}
        />
        <span className="sr-only">{t("upvote")}</span>
        <span>{state.count}</span>
      </button>
      <span role="status" className="text-caption text-secondary">
        {state.error
          ? t(`upvoteErrors.${state.error}`)
          : t("upvotes", { count: state.count })}
      </span>
    </div>
  );
}
