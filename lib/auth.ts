import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
export function supabase(privileged = false) {
  const url = process.env.SUPABASE_URL;
  const key = privileged
    ? process.env.SUPABASE_SERVICE_KEY
    : process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url?.startsWith("https://") || !key) throw Error("Настройте Supabase");
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
export const sessionName = "esa_session";
export async function identity() {
  const jwt = (await cookies()).get(sessionName)?.value;
  if (!jwt) return null;
  const {
    data: { user },
    error,
  } = await supabase().auth.getUser(jwt);
  if (error || !user?.email || !user.email_confirmed_at) return null;
  return { userId: user.id, email: user.email };
}
export function sameSite(req: Request) {
  const origin = req.headers.get("origin");
  return (
    origin === new URL(req.url).origin &&
    req.headers.get("content-type")?.split(";")[0] === "application/json"
  );
}
