"use server";

import { z } from "zod";
import { participantCode, visitorId } from "@/lib/discover/visitor";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

const maxUpvotesPerHour = 30;

export type UpvoteState = {
  upvoted: boolean;
  count: number;
  error?: "unavailable" | "own" | "tooMany";
};

async function signedInUser() {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
}

export async function toggleUpvote(
  garmentId: unknown,
  on: unknown,
): Promise<UpvoteState | null> {
  if (!z.uuid().safeParse(garmentId).success || typeof on !== "boolean") {
    return null;
  }
  const id = garmentId as string;

  const supabase = createAdminClient();
  const { data: garment } = await supabase
    .from("garments")
    .select("id, upvotes, tailors!inner(status, profile_id)")
    .eq("id", id)
    .eq("status", "approved")
    .is("archived_at", null)
    .eq("tailors.status", "verified")
    .maybeSingle();

  if (!garment) return { upvoted: false, count: 0, error: "unavailable" };

  const userId = await signedInUser();
  if (userId && garment.tailors.profile_id === userId) {
    return { upvoted: false, count: garment.upvotes, error: "own" };
  }

  const visitor = await visitorId();
  const { count: existing } = await supabase
    .from("garment_upvotes")
    .select("garment_id", { count: "exact", head: true })
    .eq("garment_id", id)
    .eq("visitor_id", visitor);
  const upvoted = Boolean(existing);

  if (on && !upvoted) {
    const { count: recent } = await supabase
      .from("garment_upvotes")
      .select("garment_id", { count: "exact", head: true })
      .eq("visitor_id", visitor)
      .gte("created_at", new Date(Date.now() - 3_600_000).toISOString());

    if ((recent ?? 0) >= maxUpvotesPerHour) {
      return { upvoted, count: garment.upvotes, error: "tooMany" };
    }

    await supabase.from("garment_upvotes").upsert(
      {
        garment_id: id,
        visitor_id: visitor,
        participant_code: await participantCode(),
      },
      { onConflict: "garment_id,visitor_id", ignoreDuplicates: true },
    );
  }

  if (!on && upvoted) {
    await supabase
      .from("garment_upvotes")
      .delete()
      .eq("garment_id", id)
      .eq("visitor_id", visitor);
  }

  const [{ data: latest }, { count: mine }] = await Promise.all([
    supabase.from("garments").select("upvotes").eq("id", id).single(),
    supabase
      .from("garment_upvotes")
      .select("garment_id", { count: "exact", head: true })
      .eq("garment_id", id)
      .eq("visitor_id", visitor),
  ]);

  return { upvoted: Boolean(mine), count: latest?.upvotes ?? garment.upvotes };
}
