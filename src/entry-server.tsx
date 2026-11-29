// Build-time renderer used by scripts/prerender.mjs. Not loaded in the browser.
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { AppShell } from './App';
import { SafeTraceProvider } from './context/SafeTraceContext';

export { ROUTES, NOT_FOUND_META } from './seo/routes';
export { renderHeadTags } from './seo/head';
export { resolveSiteUrl } from './seo/siteUrl';

export function render(url: string): string {
  return renderToString(
    <SafeTraceProvider>
      <StaticRouter location={url}>
        <AppShell />
      </StaticRouter>
    </SafeTraceProvider>
  );
}
