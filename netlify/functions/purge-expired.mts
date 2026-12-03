// Daily data-retention purge (closed accounts after 90 days, ID documents a year after review).
import { createClient } from "@supabase/supabase-js";
import { purgeExpiredData } from "../../src/lib/retention-core";

const purgeExpired = async () => {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const result = await purgeExpiredData(db);
  console.log("purge-expired", JSON.stringify(result));
};

export default purgeExpired;

export const config = { schedule: "@daily" };
