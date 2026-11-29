/**
 * The browser Supabase client (~66 KB) loaded on first use — a save, a sync — instead of with the page, so the
 * app's screens open faster on phones. Every call returns the same client (the module is cached).
 */
export const supabaseClient = () => import('./client').then((m) => m.createClient())
