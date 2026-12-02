import "server-only";
import { currentVisitorId } from "@/lib/discover/visitor";
import { createAdminClient } from "@/lib/supabase/admin";

export async function hasUpvoted(garmentId: string) {
  const visitor = await currentVisitorId();
  if (!visitor) return false;

  const { count } = await createAdminClient()
    .from("garment_upvotes")
    .select("garment_id", { count: "exact", head: true })
    .eq("garment_id", garmentId)
    .eq("visitor_id", visitor);

  return Boolean(count);
}
