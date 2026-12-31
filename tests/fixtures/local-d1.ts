import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import type { SyncDatabase } from "../../server/sync-auth";

const requireProject = createRequire(resolve("package.json"));

export async function localD1(migrations: readonly string[] = ["migrations/0001_sync.sql"]) {
  const { getPlatformProxy } = requireProject("wrangler") as typeof import("wrangler");
  const proxy = await getPlatformProxy<{ SYNC_DB: SyncDatabase }>({
    configPath: resolve("tests/fixtures/wrangler.d1.toml"),
    persist: false,
  });
  const { SYNC_DB: db } = proxy.env;
  try {
    for (const migration of migrations) {
      const sql = await readFile(resolve(migration), "utf8");
      const statements = sql.split(";").map((statement) => statement.trim()).filter(Boolean);
      await db.batch(statements.map((statement) => db.prepare(statement)));
    }
    return { db, dispose: () => proxy.dispose() };
  } catch (error) {
    await proxy.dispose();
    throw error;
  }
}
