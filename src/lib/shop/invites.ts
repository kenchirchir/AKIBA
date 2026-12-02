import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";

export async function getMyInvites() {
  const supabase = await createServerSupabase();
  const { data } = await supabase.rpc("my_invites").single();
  return { joined: data?.joined ?? 0, verified: data?.verified ?? 0 };
}
