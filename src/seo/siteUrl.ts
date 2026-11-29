/**
 * Resolves the canonical production origin (e.g. "https://safetrace.org") from
 * SITE_URL, then RENDER_EXTERNAL_URL (set automatically by Render), then APP_URL.
 * Returns '' when none is a valid http(s) URL.
 */
export function resolveSiteUrl(env: Record<string, string | undefined>): string {
  for (const candidate of [env.SITE_URL, env.RENDER_EXTERNAL_URL, env.APP_URL]) {
    const value = candidate?.trim();
    if (!value) continue;
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' || url.protocol === 'http:') {
        return url.origin;
      }
    } catch {
      // not a URL (e.g. the "MY_APP_URL" placeholder)
    }
  }
  return '';
}
