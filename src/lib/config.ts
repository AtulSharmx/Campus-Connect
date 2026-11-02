// App-wide constants. Sample-data visibility is NOT here: it is one server-side flag,
// app_settings.show_sample_data (see README > Sample data).

/** Shown on the forgot-password screen and in Help. Leave empty until the team has a real contact. */
export const SUPPORT_CONTACT = '';

/**
 * Ask Me: the best search result must score at least this to count as an answer.
 * Scores run from 0 (unrelated) to about 1.15 (exact match). Tested in supabase/tests/rls_check.mjs:
 * good matches score above 1, unrelated text stays under 0.2.
 */
export const ASK_MATCH_THRESHOLD = 0.5;
