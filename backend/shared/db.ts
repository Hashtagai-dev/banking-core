/**
 * Minimal SQL interface used by the examples (postgres.js style tagged templates).
 * Replace with your client: postgres.js, pg, Prisma ($queryRaw), Kysely…
 */
export interface Sql {
  <T = any>(strings: TemplateStringsArray, ...values: unknown[]): Promise<T[]>;
  json(value: unknown): unknown;
  begin<T>(work: (sql: Sql) => Promise<T>): Promise<T>;
}
