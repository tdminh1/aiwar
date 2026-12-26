import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";

function authEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error("Missing Supabase public auth environment variables");
  }

  return { url, anonKey };
}

export async function createSupabaseAuthServerClient() {
  const cookieStore = await cookies();
  const { url, anonKey } = authEnv();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components cannot write cookies. Middleware refreshes them.
        }
      },
    },
  });
}

/**
 * The signed-in member, from the verified session token. The signature is
 * checked here, without a request to Supabase, so a session revoked elsewhere
 * keeps working until its token expires (an hour by default).
 */
export const getAuthenticatedUser = cache(async () => {
  const supabase = await createSupabaseAuthServerClient();
  const { data } = await supabase.auth.getClaims();
  return data ? { id: data.claims.sub, email: data.claims.email } : null;
});

/** Asks Supabase whether the session is still valid. Slower; for sensitive actions. */
export async function getConfirmedUser() {
  const supabase = await createSupabaseAuthServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}
