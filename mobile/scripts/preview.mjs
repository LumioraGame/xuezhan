import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.mjs': 'text/javascript', '.wasm': 'application/wasm' };
const root = new URL('../dist/', import.meta.url);
const port = Number(process.argv[2] ?? 4173);
createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const file = new URL('.' + (path === '/' ? '/index.html' : path), root);
  const mime = types[extname(file.pathname)];
  if (file.href.startsWith(root.href) && mime) {
    try {
      const body = await readFile(file);
      response.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store' });
      response.end(body);
      return;
    } catch { /* Missing build output. */ }
  }
  response.writeHead(404);
  response.end('File not found');
}).listen(port, '127.0.0.1', () => console.log(`Preview at http://127.0.0.1:${port}/`));
