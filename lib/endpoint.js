import { createGame, GameError } from './game.js';
import { memoryStore, supabaseStore } from './store.js';
import * as services from './services.js';

const { SUPABASE_URL, SUPABASE_SECRET_KEY, HOST_PIN, LOCAL_MEMORY } = process.env;

// Memory only when the local server asks for it. On Vercel each request may
// reach a different machine, so a game kept in memory would fall apart.
const store = SUPABASE_URL && SUPABASE_SECRET_KEY
  ? supabaseStore(SUPABASE_URL, SUPABASE_SECRET_KEY)
  : LOCAL_MEMORY ? memoryStore() : null;

export function createEndpoint(story) {
  const handle = store && createGame({ store, story, services, hostPin: HOST_PIN, secret: SUPABASE_SECRET_KEY || HOST_PIN });

  return async function POST(request) {
    const headers = { 'cache-control': 'no-store' };
    try {
      if (!handle) throw new GameError('not_configured', 503);
      const input = await request.json().catch(() => null);
      return Response.json(await handle(input, request.headers.get('x-real-ip')), { headers });
    } catch (error) {
      if (error instanceof GameError) return Response.json({ error: error.code }, { status: error.status, headers });
      console.error(error);
      return Response.json({ error: 'server_error' }, { status: 500, headers });
    }
  };
}
