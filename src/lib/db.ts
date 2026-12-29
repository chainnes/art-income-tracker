export type SqlDb = {
  prepare(query: string): {
    bind(...values: unknown[]): {
      all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
      run(): Promise<unknown>;
    };
    all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  };
};

let currentDb: SqlDb | null = null;

export function setDb(db: SqlDb): void {
  currentDb = db;
}

function toSqlite(query: string, params: unknown[]): { text: string; values: unknown[] } {
  const values: unknown[] = [];
  const text = query.replace(/\$(\d+)/g, (_, index: string) => {
    values.push(params[Number(index) - 1]);
    return "?";
  });
  return { text, values };
}

function bindValue(value: unknown): unknown {
  if (typeof value === "boolean") return value ? 1 : 0;
  return value;
}

export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  if (!currentDb) throw new Error("Database is not ready");
  const converted = toSqlite(text, params);
  const statement = currentDb.prepare(converted.text);
  const bound = converted.values.length ? statement.bind(...converted.values.map(bindValue)) : statement;
  if (/^\s*select\b/i.test(text) || /\breturning\b/i.test(text)) {
    const result = await bound.all<T>();
    return result.results ?? [];
  }
  await bound.run();
  return [];
}
