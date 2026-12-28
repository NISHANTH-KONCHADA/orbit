/**
 * Initialize Cloudflare D1 tables and indexes from schema.sql.
 * Run: npm run db:init
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { executeScript, ping } = require('./d1');

async function init() {
  console.log('🔌 Connecting to Cloudflare D1...');
  await ping();

  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  console.log('📐 Applying D1 schema...');
  await executeScript(sql);
  console.log('✅ Cloudflare D1 schema initialized successfully');
}

init().catch((err) => {
  console.error('❌ Schema initialization failed:', err.message);
  process.exit(1);
});
