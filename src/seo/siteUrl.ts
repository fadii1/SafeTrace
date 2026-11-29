/**
 * Resolves the canonical production origin (e.g. "https://safetrace.org") from
 * SITE_URL, then the host's automatic URL (Netlify `URL`, Render `RENDER_EXTERNAL_URL`),
 * then APP_URL. Returns '' when none is a valid http(s) URL.
 */
export function resolveSiteUrl(env: Record<string, string | undefined>): string {
  const netlifyUrl = env.NETLIFY === 'true' ? env.URL : undefined;
  for (const candidate of [env.SITE_URL, netlifyUrl, env.RENDER_EXTERNAL_URL, env.APP_URL]) {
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
