// Long-running Node server for local development (`npm run dev`) and hosts like Render.
// The API itself lives in src/server/app.ts so it can also run as a Netlify Function
// (see netlify/functions/api.ts).
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApp } from './src/server/app.ts';
import { NOT_FOUND_META } from './src/seo/routes.ts';

async function startServer() {
  const app = await createApp();
  const PORT = Number(process.env.PORT) || 3000;
  const isProduction =
    process.env.NODE_ENV === 'production' || process.argv.includes('--production');

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    // Every route is prerendered to dist/<route>.html by scripts/prerender.mjs,
    // so crawlers receive full HTML instead of an empty <div id="root">.
    app.use(
      express.static(distDir, {
        index: 'index.html',
        extensions: ['html'],
        redirect: false,
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    // Unknown URLs get a real 404 status (not a soft 404 that redirects to the home page).
    app.use((req, res) => {
      const notFoundFile = path.join(distDir, `${NOT_FOUND_META.path.slice(1)}.html`);
      if ((req.method === 'GET' || req.method === 'HEAD') && fs.existsSync(notFoundFile)) {
        res.status(404).setHeader('Cache-Control', 'no-cache');
        res.sendFile(notFoundFile);
      } else if (!fs.existsSync(path.join(distDir, 'index.html'))) {
        res.status(500).send('Build not found. Run "npm run build" first.');
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SafeTrace server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
