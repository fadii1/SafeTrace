// Runs the SafeTrace Express API as a Netlify Function.
// netlify.toml rewrites /api/* to this function; static pages are served from dist/.
import express from 'express';
import serverless from 'serverless-http';
import { createApp } from '../../src/server/app.ts';

const FUNCTION_PREFIX = '/.netlify/functions/api';

// Created once per warm function instance and reused across requests.
const handlerPromise = (async () => {
  const api = await createApp();
  const wrapper = express();
  wrapper.disable('x-powered-by');
  wrapper.set('trust proxy', true);
  // Depending on how the request arrives, the path is either "/api/..." (rewrite keeps the
  // original URL) or "/.netlify/functions/api/..." (direct call). Normalize to "/api/...".
  wrapper.use((req, _res, next) => {
    if (req.url.startsWith(FUNCTION_PREFIX)) {
      const rest = req.url.slice(FUNCTION_PREFIX.length) || '/';
      req.url = rest.startsWith('/api') ? rest : `/api${rest}`;
    }
    next();
  });
  wrapper.use(api);
  return serverless(wrapper, { binary: ['image/*'] });
})();

export const handler = async (event: object, context: object) => {
  const run = await handlerPromise;
  return run(event, context);
};
