import { serve } from 'bun';
import { join } from 'path';

const PORT = 3002;
const DIST_DIR = join(import.meta.dir, 'dist');

serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    let filePath = join(DIST_DIR, url.pathname);

    // Default to index.html for SPA/clean root routing
    if (url.pathname === '/' || !url.pathname.includes('.')) {
      filePath = join(DIST_DIR, 'index.html');
    }

    const file = Bun.file(filePath);
    if (await file.exists()) {
      return new Response(file);
    }

    return new Response('Not Found', { status: 404 });
  },
});

console.log(`Server running at http://localhost:${PORT}`);
