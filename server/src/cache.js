// Cache-aside helpers on top of Redis.
// Every helper swallows Redis errors so a Redis outage falls back to the database.
const Redis = require('ioredis');
const { redisUrl, cacheTtl } = require('./config');

const redis = new Redis(redisUrl, {
  lazyConnect: false,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false, // fail fast instead of queueing commands while down
  retryStrategy: (times) => Math.min(times * 500, 5000),
});

let lastErrorLog = 0;
redis.on('error', (err) => {
  // Avoid flooding the console while Redis is down
  if (Date.now() - lastErrorLog > 10000) {
    console.warn('[redis] unavailable, falling back to DB:', err.message);
    lastErrorLog = Date.now();
  }
});
redis.on('ready', () => console.log('[redis] connected'));

const KEYS = {
  listVersion: 'eq:list:version',
  list: (version) => `eq:list:v${version}`,
  item: (id) => `eq:item:${id}`,
};

async function safe(fn, fallback = null) {
  try {
    return await fn();
  } catch (e) {
    return fallback;
  }
}

/**
 * Cache-aside: try Redis, otherwise run loader() and store the result.
 * Returns { data, hit } so routes can expose X-Cache: HIT|MISS.
 */
async function getOrLoad(key, loader) {
  const cached = await safe(() => redis.get(key));
  if (cached) return { data: JSON.parse(cached), hit: true };
  const data = await loader();
  await safe(() => redis.set(key, JSON.stringify(data), 'EX', cacheTtl));
  return { data, hit: false };
}

async function getListKey() {
  const version = (await safe(() => redis.get(KEYS.listVersion))) || '0';
  return KEYS.list(version);
}

/** Call after any write that changes an equipment row (incl. available_qty). */
async function invalidateEquipment(id) {
  await safe(async () => {
    const multi = redis.multi();
    if (id) multi.del(KEYS.item(id));
    multi.incr(KEYS.listVersion);
    await multi.exec();
  });
}

module.exports = { redis, KEYS, getOrLoad, getListKey, invalidateEquipment };
