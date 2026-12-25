// Storage with a handful of operations. Supabase when deployed, memory for tests and
// trying the game on one computer.
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export class DuplicateError extends Error {}

export function memoryStore() {
  const tables = {};
  const unique = { games: ['code'], players: ['game_id', 'name_key'], found_clues: ['game_id', 'clue_id'] };
  const rows = (table) => (tables[table] ??= []);
  const matches = (row, where) => Object.entries(where).every(([k, v]) => row[k] === v);
  return {
    async insert(table, row) {
      const keys = unique[table];
      if (keys && rows(table).some((r) => keys.every((k) => r[k] === row[k]))) throw new DuplicateError(table);
      const now = new Date().toISOString();
      const full = { id: randomUUID(), created_at: now, ...row };
      if (table === 'players') full.last_seen ??= now;
      rows(table).push(full);
      return { ...full };
    },
    // Oldest first. With a limit: the newest ones, still oldest first.
    async select(table, where, { limit = 1000 } = {}) {
      return rows(table)
        .filter((r) => matches(r, where))
        .slice(-limit)
        .map((r) => ({ ...r }));
    },
    async count(table, where, since) {
      return rows(table).filter((r) => matches(r, where) && (!since || r.created_at >= since)).length;
    },
    async update(table, where, patch) {
      const hit = rows(table).filter((r) => matches(r, where));
      const keys = unique[table];
      if (keys && hit.some((r) => rows(table).some((other) => other !== r && keys.every((k) => other[k] === { ...r, ...patch }[k])))) throw new DuplicateError(table);
      hit.forEach((r) => Object.assign(r, patch));
      return hit.map((r) => ({ ...r }));
    },
    async removeGame(id) {
      for (const [table, list] of Object.entries(tables)) tables[table] = list.filter((r) => r.id !== id && r.game_id !== id);
    },
    async savePhoto(_path, bytes) {
      return `data:image/jpeg;base64,${bytes.toString('base64')}`;
    },
  };
}

export function supabaseStore(url, key) {
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const check = ({ data, error }) => {
    if (error?.code === '23505') throw new DuplicateError(error.message);
    if (error) throw new Error(`Supabase: ${error.message}`);
    return data;
  };
  return {
    async insert(table, row) {
      return check(await db.from(table).insert(row).select().single());
    },
    async select(table, where, { limit = 1000 } = {}) {
      return check(await db.from(table).select().match(where).order('created_at', { ascending: false }).limit(limit)).reverse();
    },
    async count(table, where, since) {
      let query = db.from(table).select('*', { count: 'exact', head: true }).match(where);
      if (since) query = query.gte('created_at', since);
      const { count, error } = await query;
      check({ error });
      return count;
    },
    async update(table, where, patch) {
      return check(await db.from(table).update(patch).match(where).select());
    },
    // The photos first: if that fails, the game is still there for a new try.
    // The database removes the players, clues and answers together with the game.
    async removeGame(id) {
      const bucket = db.storage.from('photos');
      for (;;) {
        const files = check(await bucket.list(id, { limit: 100 }));
        if (!files.length) break;
        const gone = check(await bucket.remove(files.map((f) => `${id}/${f.name}`)));
        if (!gone.length) throw new Error('Supabase: photos were not removed');
      }
      check(await db.from('games').delete().eq('id', id));
    },
    async savePhoto(path, bytes) {
      const bucket = db.storage.from('photos');
      check(await bucket.upload(path, bytes, { contentType: 'image/jpeg' }));
      const week = 7 * 24 * 60 * 60;
      return check(await bucket.createSignedUrl(path, week)).signedUrl;
    },
  };
}
