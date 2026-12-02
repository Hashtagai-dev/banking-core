import { createHash } from 'node:crypto';

import type { Sql } from './db.js';

export class IdempotencyConflictError extends Error {
  readonly code = 'IDEMPOTENCY_CONFLICT';
}

/**
 * Runs `work` at most once per (scope, key). A repeated request with the same body gets the
 * stored response; with a different body it fails with IDEMPOTENCY_CONFLICT.
 */
export async function idempotent<T>(
  sql: Sql,
  scope: string,
  key: string,
  body: unknown,
  work: () => Promise<T>,
): Promise<T> {
  const requestHash = createHash('sha256').update(JSON.stringify(body)).digest('hex');

  const inserted = await sql`
    INSERT INTO idempotency_keys (scope, key, request_hash, status)
    VALUES (${scope}, ${key}, ${requestHash}, 'processing')
    ON CONFLICT (scope, key) DO NOTHING
    RETURNING key`;

  if (inserted.length === 0) {
    const [existing] = await sql`
      SELECT request_hash, status, response FROM idempotency_keys
      WHERE scope = ${scope} AND key = ${key}`;
    if (existing.request_hash !== requestHash) {
      throw new IdempotencyConflictError('This Idempotency-Key was used with a different request.');
    }
    if (existing.status === 'done') return existing.response as T;
    throw new IdempotencyConflictError('A request with this Idempotency-Key is still running.');
  }

  const response = await work();
  await sql`
    UPDATE idempotency_keys SET status = 'done', response = ${sql.json(response)}
    WHERE scope = ${scope} AND key = ${key}`;
  return response;
}
