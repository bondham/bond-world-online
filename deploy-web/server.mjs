import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attachMultiplayerHub } from './multiplayerHub.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, 'dist');
const port = Number(process.env.PORT || 8080);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

export function createBondWorldWebServer() {
  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          status: 'ok',
          onlinePlayers: hub.clients.size,
          parties: hub.parties.size,
          guilds: hub.guilds.size,
        })
      );
      return;
    }

    const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
    let filePath = path.join(distDir, safePath === '/' ? 'index.html' : safePath);

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(distDir, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const baseName = path.basename(filePath);
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isHashedBundle = /^index-[A-Za-z0-9_-]+\.(js|css)$/.test(baseName);
    const cacheControl = isHashedBundle
      ? 'public, max-age=31536000, immutable'
      : 'no-cache, must-revalidate';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
    });
    fs.createReadStream(filePath).pipe(res);
  });

  const hub = attachMultiplayerHub(server);
  return { server, hub };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { server } = createBondWorldWebServer();
  server.listen(port, '0.0.0.0', () => {
    console.log(`BOND WORLD ONLINE (Static + Multiplayer WS) listening on 0.0.0.0:${port}`);
  });
}
