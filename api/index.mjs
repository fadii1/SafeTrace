// Vercel serverless entry. Runs the same Express API as the local server (server.ts).
// `npm run build` bundles src/server/app.ts into api/_app.mjs (files starting with "_"
// are not exposed as separate functions). vercel.json rewrites /api/* here.
import { createApp } from './_app.mjs';

const appPromise = createApp();

export default async function handler(req, res) {
  const app = await appPromise;
  return app(req, res);
}
