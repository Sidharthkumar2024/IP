import http from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const production = existsSync(path.join(projectRoot, 'dist', 'index.html'));
const documentRoot = production ? path.join(projectRoot, 'dist') : projectRoot;
const port = Number(process.env.PORT || 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535.');
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.txt': 'text/plain; charset=utf-8',
};

function respond(response, status, message, extra = {}) {
  response.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extra,
  });
  response.end(message);
}

const server = http.createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.setHeader('X-Frame-Options', 'DENY');

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    respond(response, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent((request.url || '/').split('?')[0]);
  } catch {
    respond(response, 400, 'Invalid URL');
    return;
  }
  // Check the original path before normalization so encoded traversal is rejected.
  if (!pathname.startsWith('/') || pathname.includes('\\') || pathname.includes('\0') ||
      pathname.split('/').some(segment => segment.startsWith('.'))) {
    respond(response, 400, 'Invalid path');
    return;
  }

  let relativePath = pathname === '/' ? 'index.html' : pathname.slice(1);
  let allowedRoot = documentRoot;
  if (!production) {
    if (pathname.startsWith('/assets/') ||
        ['/moments-fashion-selected-work.pdf', '/favicon.svg'].includes(pathname)) {
      allowedRoot = path.join(projectRoot, 'public');
    } else if (!['/index.html', '/', '/styles.css', '/app.js'].includes(pathname)) {
      respond(response, 404, 'Not found');
      return;
    }
  }

  try {
    const resolvedRoot = await realpath(allowedRoot);
    const filename = await realpath(path.join(allowedRoot, relativePath));
    if (!filename.startsWith(resolvedRoot + path.sep)) {
      respond(response, 404, 'Not found');
      return;
    }
    const info = await stat(filename);
    if (!info.isFile()) {
      respond(response, 404, 'Not found');
      return;
    }
    const etag = `W/"${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}"`;
    const headers = {
      'Content-Type': mimeTypes[path.extname(filename).toLowerCase()] || 'application/octet-stream',
      'Content-Length': info.size,
      'Last-Modified': info.mtime.toUTCString(),
      ETag: etag,
      'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=86400' : 'no-cache',
    };
    if (request.headers['if-none-match'] === etag) {
      delete headers['Content-Length'];
      response.writeHead(304, headers);
      response.end();
      return;
    }
    response.writeHead(200, headers);
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    const stream = createReadStream(filename);
    stream.on('error', () => response.destroy());
    response.on('close', () => stream.destroy());
    stream.pipe(response);
  } catch (error) {
    if (['ENOENT', 'ENOTDIR', 'EACCES'].includes(error.code)) {
      respond(response, 404, 'Not found');
    } else {
      console.error('Static response failed:', error.code || error.name);
      respond(response, 500, 'Unable to serve this file');
    }
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Moments Fashion: http://localhost:${port} (${production ? 'dist' : 'development'})`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
