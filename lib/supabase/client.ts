
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
    supabaseUrl && supabaseAnonKey
);

export function createClient() {
    if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error(
            "Supabase environment variables are not configured."
        );
    }

    return createBrowserClient<Database>(
        supabaseUrl,
        supabaseAnonKey
    );
}
