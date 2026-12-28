/**
 * Cloudflare D1 REST API client.
 * Requires Node.js 18+ (built-in fetch & crypto.randomUUID).
 */
const crypto = require('crypto');

const API_BASE = 'https://api.cloudflare.com/client/v4';

const getConfig = () => {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const databaseId = process.env.CLOUDFLARE_DATABASE_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  const missing = [];
  if (!accountId) missing.push('CLOUDFLARE_ACCOUNT_ID');
  if (!databaseId) missing.push('CLOUDFLARE_DATABASE_ID');
  if (!apiToken) missing.push('CLOUDFLARE_API_TOKEN');

  if (missing.length > 0) {
    throw new Error(`Missing Cloudflare D1 env var(s): ${missing.join(', ')}`);
  }

  return {
    endpoint: `${API_BASE}/accounts/${accountId}/d1/database/${databaseId}/query`,
    apiToken,
  };
};

const runRaw = async (sql, params = []) => {
  const { endpoint, apiToken } = getConfig();

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params.length > 0 ? { sql, params } : { sql }),
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok || !payload?.success) {
    const details =
      payload?.errors?.map((e) => e.message).filter(Boolean).join('; ') ||
      res.statusText ||
      'D1 request failed';
    throw new Error(`Cloudflare D1 error: ${details}`);
  }

  return payload.result || [];
};

const query = async (sql, params = []) => {
  const results = await runRaw(sql, params);
  return results[0]?.results || [];
};

const queryOne = async (sql, params = []) => {
  const rows = await query(sql, params);
  return rows[0] || null;
};

const execute = async (sql, params = []) => {
  const results = await runRaw(sql, params);
  return results[0] || { results: [], meta: {} };
};

const executeScript = async (sql) => runRaw(sql);

const ping = async () => {
  const row = await queryOne('SELECT 1 AS ok');
  return row?.ok === 1;
};

const newId = () => crypto.randomUUID();
const nowIso = () => new Date().toISOString();

module.exports = {
  query,
  queryOne,
  execute,
  executeScript,
  ping,
  newId,
  nowIso,
};
