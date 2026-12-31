const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

function createPool(customConnectionString = process.env.DATABASE_URL, options = {}) {
  const connectionString = customConnectionString;

  if (!connectionString) {
    console.warn('Warning: DATABASE_URL is not set in server/.env');
  }

  const isNeonOrRemote =
    connectionString &&
    (connectionString.includes('neon.tech') ||
      connectionString.includes('sslmode=require') ||
      connectionString.includes('sslmode=verify-full') ||
      process.env.NODE_ENV === 'production');

  const pool = new Pool({
    connectionString,
    ...(isNeonOrRemote ? { ssl: { rejectUnauthorized: true } } : {}),
    max: options.max || 10,
    idleTimeoutMillis: options.idleTimeoutMillis || 30000,
    connectionTimeoutMillis: options.connectionTimeoutMillis || 10000,
    statement_timeout: options.statementTimeoutMs || 15000,
    query_timeout: options.queryTimeoutMs || 15000,
  });

  pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL pool error:', err.message);
  });

  return pool;
}

const pool = createPool();

module.exports = pool;
module.exports.createPool = createPool;
