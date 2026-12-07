
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "./types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Client for public pages that don't need user cookies.
export function createStaticClient() {
    if (!supabaseUrl || !supabaseAnonKey) {
        return null;
    }

    return createSupabaseClient<Database>(
        supabaseUrl,
        supabaseAnonKey,
        {
            auth: {
                persistSession: false,
                autoRefreshToken: false,
            },
        }
    );
}

// Client for server-side requests that need the user's session.
export function createClient() {
    if (!supabaseUrl || !supabaseAnonKey) {
        return null;
    }

    const cookieStore = cookies();

    return createServerClient<Database>(
        supabaseUrl,
        supabaseAnonKey,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(({ name, value, options }) => {
                            cookieStore.set(name, value, options);
                        });
                    } catch {
                        // Server Components cannot set cookies.
                        // Middleware will handle session refresh.
                    }
                },
            },
        }
    );
}
