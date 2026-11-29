// Single source of truth for every page's SEO metadata.
// Used by the browser (head updates on navigation), the build-time prerenderer,
// and the server (sitemap.xml, redirects, 404 handling).

export const SITE_NAME = 'SafeTrace';
export const SITE_TAGLINE = 'Alert. Support. Prevent.';

export interface RouteMeta {
  path: string;
  title: string;
  description: string;
  /** Public, crawlable pages that belong in sitemap.xml */
  indexable: boolean;
  schemaType: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';
  changefreq?: 'daily' | 'weekly' | 'monthly';
  priority?: number;
}

export const ROUTES: RouteMeta[] = [
  {
    path: '/',
    title: 'SafeTrace | Anonymous Community Drug Prevention & Recovery Platform',
    description:
      'Report suspected drug activity anonymously, see privacy-safe neighborhood trends, and find addiction recovery support. Alert. Support. Prevent.',
    indexable: true,
    schemaType: 'WebPage',
    changefreq: 'weekly',
    priority: 1.0,
  },
  {
    path: '/report',
    title: 'Report Drug Activity Anonymously | SafeTrace',
    description:
      'Submit an anonymous report about suspected drug-related activity in your area. No login needed. Names, phone numbers, and photo metadata are removed automatically.',
    indexable: true,
    schemaType: 'WebPage',
    changefreq: 'monthly',
    priority: 0.9,
  },
  {
    path: '/analytics',
    title: 'Community Drug Activity Trends & Analytics | SafeTrace',
    description:
      'Aggregated, privacy-preserving district trends from community reports: monthly volume, report categories, and moderation progress.',
    indexable: true,
    schemaType: 'CollectionPage',
    changefreq: 'daily',
    priority: 0.8,
  },
  {
    path: '/recovery',
    title: 'Addiction Recovery Support, Counselling & Family Help | SafeTrace',
    description:
      'Find recovery resources, counselling, peer support groups, and family guidance. Request confidential support without sharing your identity.',
    indexable: true,
    schemaType: 'ContactPage',
    changefreq: 'monthly',
    priority: 0.9,
  },
  {
    path: '/about',
    title: 'About SafeTrace | Privacy-First Civic Safety Technology',
    description:
      'How SafeTrace protects communities without exposing individuals: anonymous reporting, automated privacy screening, and human moderation.',
    indexable: true,
    schemaType: 'AboutPage',
    changefreq: 'monthly',
    priority: 0.6,
  },
  {
    path: '/login',
    title: 'Moderator Log In | SafeTrace',
    description: 'Sign in to the SafeTrace moderator review panel.',
    indexable: false,
    schemaType: 'WebPage',
  },
  {
    path: '/signup',
    title: 'Create a Moderator Account | SafeTrace',
    description: 'Create a SafeTrace moderator account.',
    indexable: false,
    schemaType: 'WebPage',
  },
  {
    path: '/admin',
    title: 'Moderator Review Panel | SafeTrace',
    description: 'SafeTrace moderator review panel.',
    indexable: false,
    schemaType: 'WebPage',
  },
];

export const NOT_FOUND_META: RouteMeta = {
  path: '/404',
  title: 'Page Not Found | SafeTrace',
  description: 'The page you were looking for does not exist.',
  indexable: false,
  schemaType: 'WebPage',
};

/** Legacy / alias paths. The server answers these with a 301 to the canonical path. */
export const ROUTE_REDIRECTS: Record<string, string> = {
  '/home': '/',
  '/index.html': '/',
  '/report-activity': '/report',
  '/dashboard': '/analytics',
  '/support': '/recovery',
  '/admin/login': '/login',
  '/register': '/signup',
};

export function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) return pathname.replace(/\/+$/, '') || '/';
  return pathname || '/';
}

export function findRouteMeta(pathname: string): RouteMeta | undefined {
  const path = normalizePath(pathname);
  return ROUTES.find((r) => r.path === path);
}

export function getRouteMeta(pathname: string): RouteMeta {
  return findRouteMeta(pathname) ?? NOT_FOUND_META;
}
