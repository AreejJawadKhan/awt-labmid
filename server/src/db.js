const { Pool, types } = require('pg');
const { databaseUrl } = require('./config');

// Return DATE columns as 'YYYY-MM-DD' strings. By default pg makes a local-midnight
// JS Date, which JSON turns into the previous day in UTC+ timezones (e.g. PKT).
types.setTypeParser(1082, (v) => v);

const pool = new Pool({ connectionString: databaseUrl, max: 20 });

pool.on('error', (err) => console.error('[pg] idle client error', err.message));

module.exports = { pool, query: (text, params) => pool.query(text, params) };
