import { createClient } from "npm:@supabase/supabase-js@2";

export const QUOTA_MESSAGE =
  "Du har brukt opp bildelesingene for denne måneden. Be om flere under Innstillinger.";

/**
 * Counts one photo reading for the signed-in user and says whether it is within
 * the month's allowance. Call it after the request is validated and before the AI call.
 */
export async function consumeReading(userId: string, kind: string): Promise<boolean> {
  const admin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data, error } = await admin.rpc("consume_ai_reading", { _user_id: userId, _kind: kind });
  if (error) throw new Error(`quota check failed: ${error.message}`);
  return data === true;
}
