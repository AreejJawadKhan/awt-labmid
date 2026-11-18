// Creates the database (if missing) and applies schema.sql. WARNING: drops existing tables.
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const { databaseUrl } = require('../src/config');

(async () => {
  const url = new URL(databaseUrl);
  const dbName = url.pathname.slice(1);

  // Connect to the default "postgres" DB to create ours if needed
  const adminUrl = new URL(databaseUrl);
  adminUrl.pathname = '/postgres';
  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (exists.rowCount === 0) {
    await admin.query(`CREATE DATABASE "${dbName}"`);
    console.log(`Created database ${dbName}`);
  }
  await admin.end();

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  const sql = fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8');
  await client.query(sql);
  await client.end();
  console.log('Schema applied.');
})().catch((e) => {
  console.error('initDb failed:', e.message);
  process.exit(1);
});
