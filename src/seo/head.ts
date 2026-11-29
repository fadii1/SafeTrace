import { type RouteMeta, SITE_NAME, SITE_TAGLINE } from './routes.ts';

export interface HeadOptions {
  /** Canonical origin without trailing slash, e.g. "https://safetrace.org" */
  siteUrl: string;
  googleSiteVerification?: string;
}

function absoluteUrl(siteUrl: string, path: string): string {
  return `${siteUrl}${path === '/' ? '/' : path}`;
}

export function buildStructuredData(meta: RouteMeta, siteUrl: string): Record<string, unknown> {
  const orgId = `${siteUrl}/#organization`;
  const siteId = `${siteUrl}/#website`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: SITE_NAME,
        url: `${siteUrl}/`,
        slogan: SITE_TAGLINE,
        description:
          'Privacy-first civic platform for anonymous community reporting, drug prevention awareness, and addiction recovery support.',
      },
      {
        '@type': 'WebSite',
        '@id': siteId,
        name: SITE_NAME,
        url: `${siteUrl}/`,
        publisher: { '@id': orgId },
        inLanguage: 'en',
      },
      {
        '@type': meta.schemaType,
        '@id': `${absoluteUrl(siteUrl, meta.path)}#webpage`,
        url: absoluteUrl(siteUrl, meta.path),
        name: meta.title,
        description: meta.description,
        isPartOf: { '@id': siteId },
        about: { '@id': orgId },
        inLanguage: 'en',
      },
    ],
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Renders the per-page <head> tags as an HTML string (used by the prerenderer). */
export function renderHeadTags(meta: RouteMeta, options: HeadOptions): string {
  const { siteUrl, googleSiteVerification } = options;
  const url = absoluteUrl(siteUrl, meta.path);
  const robots = meta.indexable ? 'index, follow, max-image-preview:large' : 'noindex, follow';
  const jsonLd = JSON.stringify(buildStructuredData(meta, siteUrl)).replace(/</g, '\\u003c');

  const tags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    meta.indexable && siteUrl ? `<link rel="canonical" href="${escapeHtml(url)}" />` : '',
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    siteUrl ? `<meta property="og:url" content="${escapeHtml(url)}" />` : '',
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    googleSiteVerification
      ? `<meta name="google-site-verification" content="${escapeHtml(googleSiteVerification)}" />`
      : '',
    `<script type="application/ld+json" id="st-jsonld">${jsonLd}</script>`,
  ];
  return tags.filter(Boolean).join('\n    ');
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** Updates the live document head after client-side navigation. */
export function applyHead(meta: RouteMeta, siteUrl: string) {
  const origin = siteUrl || window.location.origin;
  const url = absoluteUrl(origin, meta.path);

  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta(
    'name',
    'robots',
    meta.indexable ? 'index, follow, max-image-preview:large' : 'noindex, follow'
  );
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:url', url);
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (meta.indexable) {
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = url;
  } else {
    canonical?.remove();
  }

  let ld = document.getElementById('st-jsonld');
  if (!ld) {
    ld = document.createElement('script');
    ld.id = 'st-jsonld';
    ld.setAttribute('type', 'application/ld+json');
    document.head.appendChild(ld);
  }
  ld.textContent = JSON.stringify(buildStructuredData(meta, origin));
}
