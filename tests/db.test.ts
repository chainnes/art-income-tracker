import { describe, expect, it } from "vitest";
import { setDb, sql, type SqlDb } from "../src/lib/db";

describe("D1 parameter order", () => {
  it("binds $n placeholders in numeric order even when SQL mentions them out of order", async () => {
    const calls: unknown[][] = [];
    const db: SqlDb = {
      prepare() {
        return {
          bind(...values: unknown[]) {
            calls.push(values);
            return {
              all: async () => ({ results: [] }),
              run: async () => ({}),
            };
          },
          all: async () => ({ results: [] }),
        };
      },
    };
    setDb(db);
    await sql("update opportunities set status = $3, notes = $4 where id = $1 and owner_key = $2", [
      "id-1",
      "owner",
      "applied",
      "note",
    ]);
    expect(calls[0]).toEqual(["applied", "note", "id-1", "owner"]);
  });
});
