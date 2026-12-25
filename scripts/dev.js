// Runs the game on this computer: npm run dev
// With --test-story it uses a small test story that spoils nothing.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize } from 'node:path';

try { process.loadEnvFile(); } catch { /* no .env yet */ }
process.env.LOCAL_MEMORY = '1';
const defaultPin = !process.env.HOST_PIN;
process.env.HOST_PIN ||= '1234';

const { createEndpoint } = await import('../lib/endpoint.js');
const load = async (path) => (await import(path)).default;
const story = process.argv.includes('--test-story')
  ? await load('../test/story.js')
  : { ...(await load('../story/game.js')), phone: await load('../story/phone.js') };

const routes = {
  '/api/game': { POST: createEndpoint(story) },
  '/api/qr': await import('../api/qr.js'),
};
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg',
};
const root = join(import.meta.dirname, '../public');
const port = Number(process.env.PORT) || 3000;

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const handler = routes[url.pathname]?.[req.method];
  if (handler) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const reply = await handler(new Request(url, { method: req.method, headers: req.headers, body }));
    res.writeHead(reply.status, Object.fromEntries(reply.headers));
    return res.end(Buffer.from(await reply.arrayBuffer()));
  }
  const file = join(root, normalize(decodeURIComponent(url.pathname)).replace(/[\\/]$/, '/index.html'));
  try {
    if (!file.startsWith(root)) throw new Error('outside');
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, () => {
  const lan = Object.values(networkInterfaces()).flat().filter((n) => n.family === 'IPv4' && !n.internal);
  console.log(`Host:   http://localhost:${port}/host.html (PIN: ${defaultPin ? '1234' : 'see .env'})`);
  lan.forEach((n) => console.log(`Phones: http://${n.address}:${port}/ (same Wi-Fi)`));
});
