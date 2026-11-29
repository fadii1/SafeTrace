// Writes a fully rendered HTML file for every route into dist/ so search engines and
// AI crawlers get real content, a unique <title>, description, canonical and JSON-LD
// without running JavaScript. Runs after `vite build` and `vite build --ssr`.
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const ssrDir = path.join(root, 'dist-ssr');

const { render, ROUTES, NOT_FOUND_META, renderHeadTags, resolveSiteUrl } = await import(
  pathToFileURL(path.join(ssrDir, 'entry-server.js')).href
);

const siteUrl = resolveSiteUrl(process.env);
if (!siteUrl) {
  console.warn(
    '[prerender] SITE_URL is not set: canonical and og:url tags are omitted. Set SITE_URL to your live domain.'
  );
}
const googleSiteVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim() || '';

const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const HEAD_BLOCK = /<!--seo:start-->[\s\S]*?<!--seo:end-->/;
const ROOT_DIV = '<div id="root"></div>';
if (!HEAD_BLOCK.test(template) || !template.includes(ROOT_DIV)) {
  throw new Error('[prerender] index.html is missing the <!--seo:start--> block or empty #root.');
}

for (const meta of [...ROUTES, NOT_FOUND_META]) {
  const appHtml = render(meta.path);
  const head = renderHeadTags(meta, { siteUrl, googleSiteVerification });
  const html = template
    .replace(HEAD_BLOCK, head)
    .replace(ROOT_DIV, `<div id="root">${appHtml}</div>`);

  const file = meta.path === '/' ? 'index.html' : `${meta.path.slice(1)}.html`;
  fs.writeFileSync(path.join(distDir, file), html);
  console.log(`[prerender] ${meta.path.padEnd(11)} -> dist/${file} (${appHtml.length} chars)`);
}

fs.rmSync(ssrDir, { recursive: true, force: true });
