// Vercel Function entry point (Web-standard fetch export). All /api/* paths are
// rewritten here by vercel.json; the original path is restored from __path.
import { createApp } from '../server/app.js';

let appPromise = null;

function restorePath(request) {
  const url = new URL(request.url);
  const p = url.searchParams.get('__path');
  if (p !== null && (url.pathname === '/api' || url.pathname === '/api/index')) {
    url.searchParams.delete('__path');
    url.pathname = `/api/${p}`;
    return new Request(url, request);
  }
  return request;
}

export default {
  async fetch(request) {
    appPromise ||= createApp();
    const app = await appPromise;
    return app.handle(restorePath(request));
  },
};
