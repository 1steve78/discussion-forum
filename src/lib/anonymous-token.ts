export const SCANLINE_STORAGE_KEY = "tcr_crt_scanlines";
export const CRT_THEME_STORAGE_KEY = "tcr_crt_theme_v1";
export const JP_MODE_STORAGE_KEY = "tcr_jp_mode_v1";
export const ANON_TOKEN_STORAGE_KEY = "tcr_anonymous_token_v1";
export const USER_REACTIONS_STORAGE_KEY = "tcr_user_reactions_v1";
export const REPORTED_OPINIONS_STORAGE_KEY = "tcr_reported_opinions_v1";
export const TOPIC_HANDLES_STORAGE_KEY = "tcr_topic_handles_v1";
export const LAST_HANDLE_STORAGE_KEY = "tcr_last_handle_v1";
export const TOUR_COMPLETED_STORAGE_KEY = "tcr_tour_completed_v1";

let cachedClientAnonToken: string | null = null;

/**
 * Generates or retrieves the persistent local anonymous token for deduplicating
 * reactions and moderation reports without user accounts.
 */
export function getOrCreateAnonymousToken(): string {
  if (typeof window === "undefined") {
    return "anon_......";
  }

  if (cachedClientAnonToken) {
    return cachedClientAnonToken;
  }

  let token = window.localStorage.getItem(ANON_TOKEN_STORAGE_KEY);
  if (!token) {
    const bytes = new Uint8Array(6);
    window.crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
      ""
    );
    token = `anon_${hex}`;
    window.localStorage.setItem(ANON_TOKEN_STORAGE_KEY, token);
  }

  cachedClientAnonToken = token;
  return token;
}
