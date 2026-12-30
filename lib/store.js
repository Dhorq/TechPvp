const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const TTL_SECONDS = 3600;

async function redis(...command) {
  const r = await fetch(url, {
    method: 'POST', cache: 'no-store',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(command),
  });
  const data = await r.json();
  if (!r.ok || data.error) throw new Error(`Redis: ${data.error ?? r.status}`);
  return data.result;
}

// Tulis hanya bila isi room belum diubah request lain; nilai kosong berarti hapus/belum ada.
const SWAP = `
if (redis.call('GET', KEYS[1]) or '') ~= ARGV[1] then return 0 end
if ARGV[2] == '' then redis.call('DEL', KEYS[1]) else redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3]) end
return 1`;

const redisStore = {
  get: async code => (await redis('GET', `room:${code}`)) ?? '',
  swap: async (code, before, after) => (await redis('EVAL', SWAP, 1, `room:${code}`, before, after, TTL_SECONDS)) === 1,
};

// shortcut: penyimpanan memori hanya untuk satu proses lokal; di Vercel wajib Redis.
const memory = (globalThis.techpvpRooms ??= new Map());
const memoryStore = {
  get: async code => memory.get(code) ?? '',
  swap: async (code, before, after) => {
    if ((memory.get(code) ?? '') !== before) return false;
    if (after) memory.set(code, after); else memory.delete(code);
    return true;
  },
};

const missing = async () => { throw new Error('Redis belum dihubungkan: KV_REST_API_URL dan KV_REST_API_TOKEN kosong.'); };

export const store = url && token ? redisStore : process.env.VERCEL ? { get: missing, swap: missing } : memoryStore;
