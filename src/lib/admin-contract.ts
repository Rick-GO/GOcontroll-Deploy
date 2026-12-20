// Admin contract 1: what an app gives the hub's admin Worker (gocontroll-admin) through its RPC
// entrypoint AdminApi. Spec: Knowledge Base document intranet-admin-api-export-and-connector.
//
// CANONICAL COPY: GOcontroll-Team/admin/contract/admin-contract.ts. Every app has a copy at
// src/lib/admin-contract.ts (.js with the types stripped in the plain-JS apps), like access.js.
// A fix here belongs in all copies. Do not add app-specific code to this file.
//
// The admin Worker binds no database or bucket of an app. Each app decides here what leaves it:
// the tools it offers to the MCP connector and the data it hands to the backup.

export const ADMIN_CONTRACT = 1;

/** Who is asking: the CF_Admin behind the connector or the export, as the admin Worker verified them. */
export interface AdminActor {
  email: string;
  name: string;
  /** The connected client, e.g. "Claude", or "hub" for an export. */
  client: string;
}

export type JsonSchema = Record<string, unknown>;

export interface AdminTool<E> {
  /** snake_case, unique in the app, without the domain prefix: the connector adds `<domain>_`. */
  name: string;
  title: string;
  /** For the model: what it returns and when to use it, in English. */
  description: string;
  /** JSON Schema of type object. Absent: the tool takes no arguments. */
  input?: JsonSchema;
  /** `action` changes something or costs money; everything else is `read`. */
  kind: 'read' | 'action';
  run(env: E, args: Record<string, any>, actor: AdminActor): Promise<unknown>;
}

/** What an expected failure throws: the message reaches the model. Anything else becomes "The request failed." */
export class AdminError extends Error {}

export function describeTools<E>(tools: AdminTool<E>[]) {
  return tools.map(({ name, title, description, input, kind }) => ({
    name, title, description, kind, input: input ?? { type: 'object', properties: {}, additionalProperties: false },
  }));
}

/** Check `args` against a tool's schema: types, required, enum, bounds, no unknown properties. */
export function validateArgs(schema: JsonSchema | undefined, args: unknown): string | null {
  if (args === null || typeof args !== 'object' || Array.isArray(args)) return 'Arguments must be an object.';
  const props = (schema?.properties ?? {}) as Record<string, JsonSchema>;
  for (const key of (schema?.required ?? []) as string[]) {
    if ((args as Record<string, unknown>)[key] === undefined) return `${key} is required.`;
  }
  for (const [key, value] of Object.entries(args)) {
    const prop = props[key];
    if (!prop) return `Unknown argument: ${key}.`;
    if (value === null) return `${key} may not be null.`;
    const type = prop.type;
    if (type === 'integer' && !Number.isInteger(value)) return `${key} must be a whole number.`;
    if (type === 'number' && typeof value !== 'number') return `${key} must be a number.`;
    if (type === 'string' && typeof value !== 'string') return `${key} must be text.`;
    if (type === 'boolean' && typeof value !== 'boolean') return `${key} must be true or false.`;
    if (type === 'array' && !Array.isArray(value)) return `${key} must be a list.`;
    if (Array.isArray(prop.enum) && !prop.enum.includes(value)) return `${key} must be one of: ${prop.enum.join(', ')}.`;
    if (typeof prop.minimum === 'number' && (value as number) < prop.minimum) return `${key} must be at least ${prop.minimum}.`;
    if (typeof prop.maximum === 'number' && (value as number) > prop.maximum) return `${key} must be at most ${prop.maximum}.`;
    if (typeof prop.maxLength === 'number' && String(value).length > prop.maxLength) return `${key} is too long.`;
    if (typeof prop.pattern === 'string' && !new RegExp(prop.pattern).test(String(value))) return `${key} has the wrong format.`;
  }
  return null;
}

/** Run one tool. Returns the tool's value, or `{ error }`: never a stack trace or an SQL message. */
export async function runTool<E>(
  tools: AdminTool<E>[], env: E, name: string, args: unknown, actor: AdminActor,
): Promise<unknown> {
  const tool = tools.find((t) => t.name === name);
  if (!tool) return { error: `Unknown tool: ${name}.` };
  const invalid = validateArgs(tool.input, args ?? {});
  if (invalid) return { error: invalid };
  try {
    return await tool.run(env, (args ?? {}) as Record<string, any>, actor);
  } catch (err) {
    if (err instanceof AdminError) return { error: err.message };
    console.error(`admin tool ${name}: ${err instanceof Error ? err.message : String(err)}`);
    return { error: 'The request failed.' };
  }
}

// ── Argument helpers ────────────────────────────────────────────────────────────────────────
export const LIMIT_ARG = {
  type: 'integer', minimum: 1, maximum: 200, description: 'Most rows to return. Default 50.',
};
export const FROM_ARG = { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: 'First day, YYYY-MM-DD.' };
export const TO_ARG = { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: 'Last day, YYYY-MM-DD.' };

export const limitOf = (args: Record<string, any>, dflt = 50): number => Math.min(args.limit ?? dflt, 200);

/** The day range of a tool, defaulting to the last `days` days up to today (UTC). */
export function rangeOf(args: Record<string, any>, days = 7, today = new Date()): { from: string; to: string } {
  const to = args.to ?? today.toISOString().slice(0, 10);
  const from = args.from ?? new Date(Date.parse(`${to}T00:00:00Z`) - (days - 1) * 86400000).toISOString().slice(0, 10);
  if (from > to) throw new AdminError('from must not be after to.');
  return { from, to };
}

// ── Backup ──────────────────────────────────────────────────────────────────────────────────
/** A database's part of a scope. */
export interface ExportDatabase {
  /** D1 database name, the folder in the zip. */
  name: string;
  db: D1Database;
  /**
   * Which tables and views belong to this scope. A table in no scope of any app is lost from the
   * backup. In a database shared by scopes, a view must be in exactly one of them.
   */
  include(table: string): boolean;
  /**
   * Columns that do not leave the app: table → column → what the backup writes instead (null for
   * NULL, '' for a NOT NULL text column). Named in the manifest. For live tokens and plaintext
   * credentials; a value encrypted with a key outside the backup stays in, or it could not be restored.
   */
  redact?: Record<string, Record<string, string | number | null>>;
  /** Tables left out on purpose, with the reason for the manifest: tokens, caches. */
  skip?: Record<string, string>;
}

/** The HTTP headers R2 keeps with a file (R2HTTPMetadata). */
export interface FileHttpMetadata {
  contentType?: string;
  contentLanguage?: string;
  contentDisposition?: string;
  contentEncoding?: string;
  cacheControl?: string;
  cacheExpiry?: Date;
}

/** A place with files. An R2 bucket fits as it is; KV goes through an adapter (which may leave the metadata out). */
export interface FileStore {
  list(options: { cursor?: string; limit?: number; prefix?: string; include?: ('httpMetadata' | 'customMetadata')[] }): Promise<{
    objects: { key: string; size: number; httpMetadata?: FileHttpMetadata; customMetadata?: Record<string, string> }[];
    truncated: boolean;
    cursor?: string;
  }>;
  get(key: string): Promise<{ body: ReadableStream } | null>;
}

/**
 * What R2 keeps with a file besides its bytes, as the backup writes it next to the files: `http` the headers (a date
 * as ISO text), `custom` the custom metadata. Some apps keep data only there (an empty object whose metadata is the
 * event), or list by it, so a file without its metadata is not the file.
 */
export interface FileMeta {
  http?: Record<string, string>;
  custom?: Record<string, string>;
}

export interface ExportStore {
  /** Bucket name, the folder in the zip. */
  name: string;
  store: FileStore;
  /** Prefixes left out on purpose, with the reason for the manifest. */
  skip?: Record<string, string>;
}

export interface ExportScope {
  databases: ExportDatabase[];
  stores?: ExportStore[];
  /** Data of this scope that stays out as a whole (a bucket, a store), with the reason. */
  skipped?: { what: string; reason: string }[];
}

interface TableInfo { name: string; columns: string[]; redacted: string[]; rowid: boolean; rows: number }

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;

/** Tables that are D1's or SQLite's own; a dump of them cannot be restored. */
const systemTable = (name: string) => name.startsWith('sqlite_') || name.startsWith('_cf_');

interface ListedTable { table: string; sql: string; virtual: boolean; skipped: boolean }

/**
 * Every table of this scope. A table in `skip` is listed too: its rows stay out, its schema does not.
 * Without the schema a restored database lacks a table that d1_migrations says exists.
 */
async function tablesOf(part: ExportDatabase): Promise<ListedTable[]> {
  const { results } = await part.db.prepare(
    `SELECT name, sql FROM sqlite_master WHERE type = 'table' AND sql IS NOT NULL ORDER BY rowid`,
  ).all<{ name: string; sql: string }>();
  const shadow = await part.db.prepare(`SELECT name, type FROM pragma_table_list WHERE schema = 'main'`)
    .all<{ name: string; type: string }>();
  const shadows = new Set(shadow.results.filter((r) => r.type === 'shadow').map((r) => r.name));
  return results
    .filter((r) => !systemTable(r.name) && !shadows.has(r.name) && part.include(r.name))
    .map((r) => ({
      table: r.name, sql: r.sql, virtual: /^\s*CREATE\s+VIRTUAL\s/i.test(r.sql), skipped: Boolean(part.skip?.[r.name]),
    }));
}

async function columnsOf(part: ExportDatabase, name: string): Promise<{ columns: string[]; key: string[] }> {
  const { results } = await part.db.prepare(`SELECT name, pk FROM pragma_table_info(?1)`).bind(name).all<{ name: string; pk: number }>();
  const key = results.filter((r) => r.pk > 0).sort((a, b) => a.pk - b.pk).map((r) => r.name);
  return { columns: results.map((r) => r.name), key };
}

/**
 * Rows whose foreign key points at nothing. D1 enforces foreign keys at the end of a restore and cannot
 * turn them off, so one such row stops the whole restore. The dump writes NULL there and keeps the
 * value in the manifest. Listed per scope: only the tables of this scope.
 */
async function orphansOf(part: ExportDatabase, tables: Set<string>) {
  const { results } = await part.db.prepare(`SELECT "table" AS name, rowid, fkid FROM pragma_foreign_key_check`)
    .all<{ name: string; rowid: number | null; fkid: number }>();
  const inScope = results.filter((r) => tables.has(r.name) && r.rowid !== null);
  const keys = new Map<string, { id: number; from: string }[]>();
  for (const name of new Set(inScope.map((r) => r.name))) {
    const list = await part.db.prepare(`SELECT id, "from" FROM pragma_foreign_key_list(?1)`).bind(name).all<{ id: number; from: string }>();
    keys.set(name, list.results);
  }
  return inScope.map((r) => ({
    table: r.name, rowid: r.rowid as number,
    columns: (keys.get(r.name) ?? []).filter((k) => k.id === r.fkid).map((k) => k.from),
  }));
}

const hasRowid = (sql: string) => !/\)\s*(STRICT\s*,\s*)?WITHOUT\s+ROWID/i.test(sql);

async function tableInfo(part: ExportDatabase, name: string, sql: string): Promise<TableInfo> {
  const count = await part.db.prepare(`SELECT COUNT(*) AS n FROM ${quote(name)}`).first<{ n: number }>();
  const { columns } = await columnsOf(part, name);
  return { name, columns, redacted: Object.keys(part.redact?.[name] ?? {}), rowid: hasRowid(sql), rows: count?.n ?? 0 };
}

/** Plan of a scope: the schema, the tables and the files, without a single row of data. */
export async function exportPlan(scope: ExportScope, includeFiles: boolean) {
  const databases = [];
  const skipped = [...(scope.skipped ?? [])];
  for (const part of scope.databases) {
    const listed = await tablesOf(part);
    const tables: TableInfo[] = [];
    for (const t of listed.filter((l) => !l.virtual && !l.skipped)) tables.push(await tableInfo(part, t.table, t.sql));
    const names = new Set(listed.map((t) => t.table));
    const { results } = await part.db.prepare(
      `SELECT type, name, tbl_name, sql FROM sqlite_master WHERE type IN ('index', 'view', 'trigger') AND sql IS NOT NULL ORDER BY rowid`,
    ).all<{ type: string; name: string; tbl_name: string; sql: string }>();
    for (const [what, reason] of Object.entries(part.skip ?? {})) skipped.push({ what: `${part.name}.${what}`, reason });
    for (const t of listed.filter((l) => l.virtual && !l.skipped)) {
      skipped.push({ what: `${part.name}.${t.table}`, reason: 'Search index: schema only, rebuild it after a restore.' });
    }
    for (const t of tables) {
      if (t.redacted.length) skipped.push({ what: `${part.name}.${t.name}: ${t.redacted.join(', ')}`, reason: 'Credentials: blanked in the backup.' });
    }
    databases.push({
      name: part.name,
      schema: listed.map((t) => t.sql),
      // A view belongs to the scope that includes its name, and so do the triggers on it.
      after: results.filter((r) => names.has(r.tbl_name) || (r.type !== 'index' && part.include(r.tbl_name))).map((r) => r.sql),
      tables,
      orphans: await orphansOf(part, new Set(tables.map((t) => t.name))),
    });
  }
  const stores = [];
  for (const entry of (includeFiles ? scope.stores ?? [] : [])) {
    let cursor: string | undefined;
    let files = 0;
    let bytes = 0;
    do {
      const page = await entry.store.list({ cursor, limit: 1000 });
      for (const o of page.objects) {
        if (skippedKey(entry, o.key)) continue;
        files += 1;
        bytes += o.size;
      }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    for (const [prefix, reason] of Object.entries(entry.skip ?? {})) skipped.push({ what: `${entry.name}/${prefix}`, reason });
    stores.push({ name: entry.name, files, bytes });
  }
  if (!includeFiles) for (const entry of scope.stores ?? []) skipped.push({ what: entry.name, reason: 'Stored files were not selected for this export.' });
  return { databases, stores, skipped };
}

function partOf(scope: ExportScope, database: string): ExportDatabase {
  const part = scope.databases.find((d) => d.name === database);
  if (!part) throw new AdminError(`Unknown database: ${database}.`);
  return part;
}

/**
 * One page of a table, as arrays in the order of `columns`, with redacted columns already replaced.
 * `after` is the cursor of the previous page (null for the first). The table and its columns come
 * from the database itself, never from the caller.
 */
export async function exportRows(scope: ExportScope, database: string, table: string, after: number | null, limit: number) {
  const part = partOf(scope, database);
  const listed = (await tablesOf(part)).find((t) => t.table === table && !t.virtual && !t.skipped);
  if (!listed) throw new AdminError(`Unknown table: ${table}.`);
  const { columns, key } = await columnsOf(part, table);
  const rowid = hasRowid(listed.sql);
  const replace = part.redact?.[table] ?? {};
  const select = columns.map((c) => (c in replace ? 'NULL' : quote(c))).join(', ');
  const size = Math.min(Math.max(limit, 1), 1000);
  const start = after ?? 0;
  // Without a rowid the page is an offset, in the order of the primary key: complete, and no sort.
  const order = key.map(quote).join(', ');
  const rows = rowid
    ? await part.db.prepare(`SELECT rowid, ${select} FROM ${quote(table)} WHERE rowid > ?1 ORDER BY rowid LIMIT ?2`).bind(after ?? Number.MIN_SAFE_INTEGER, size).raw()
    : await part.db.prepare(`SELECT 0, ${select} FROM ${quote(table)} ORDER BY ${order} LIMIT ?1 OFFSET ?2`).bind(size, start).raw();
  const cells = rows.map((row) => columns.map((c, i) => (c in replace ? replace[c] : row[i + 1])));
  const last = rows.length === size ? (rowid ? (rows[rows.length - 1][0] as number) : start + size) : null;
  return { rows: cells, rowids: rowid ? rows.map((r) => r[0] as number) : null, after: last };
}

function skippedKey(entry: ExportStore, key: string): boolean {
  return Object.keys(entry.skip ?? {}).some((prefix) => key.startsWith(prefix));
}

function storeOf(scope: ExportScope, name: string): ExportStore {
  const entry = (scope.stores ?? []).find((s) => s.name === name);
  if (!entry) throw new AdminError(`Unknown store: ${name}.`);
  return entry;
}

/** The metadata of a listed file, or null when it has none. */
export function metaOf(o: { httpMetadata?: FileHttpMetadata; customMetadata?: Record<string, string> }): FileMeta | null {
  const http: Record<string, string> = {};
  for (const [name, value] of Object.entries(o.httpMetadata ?? {})) {
    if (typeof value === 'string' && value !== '') http[name] = value;
    else if (value instanceof Date) http[name] = value.toISOString();
  }
  const custom = { ...(o.customMetadata ?? {}) };
  const meta: FileMeta = {};
  if (Object.keys(http).length) meta.http = http;
  if (Object.keys(custom).length) meta.custom = custom;
  return meta.http || meta.custom ? meta : null;
}

/**
 * One page of a store's files, without the prefixes it leaves out, each with its metadata (`meta`) when it has any.
 * An older hub ignores `meta`; a hub reading an older copy of this helper gets files without it.
 */
export async function exportFiles(scope: ExportScope, name: string, cursor: string | null) {
  const entry = storeOf(scope, name);
  const page = await entry.store.list({ cursor: cursor ?? undefined, limit: 1000, include: ['httpMetadata', 'customMetadata'] });
  return {
    files: page.objects.filter((o) => !skippedKey(entry, o.key)).map((o) => {
      const meta = metaOf(o);
      return meta ? { key: o.key, size: o.size, meta } : { key: o.key, size: o.size };
    }),
    cursor: page.truncated ? page.cursor ?? null : null,
  };
}

/** One file as a byte stream. */
export async function exportFile(scope: ExportScope, name: string, key: string): Promise<ReadableStream> {
  const entry = storeOf(scope, name);
  if (skippedKey(entry, key)) throw new AdminError(`Not part of the backup: ${key}.`);
  const object = await entry.store.get(key);
  if (!object) throw new AdminError(`File is gone: ${key}.`);
  return object.body;
}
