import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { config, projectRoot } from "../src/config/env.js";
import { createDatabase } from "../src/db/connection.js";

function timestamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
}

const backupDirectory = join(projectRoot, "backend", "data", "backups");
await mkdir(backupDirectory, { recursive: true });
if (!existsSync(config.DB_PATH)) {
  throw new Error(`Database not found at ${config.DB_PATH}. Start Farm Ledger before creating a backup.`);
}

const db = createDatabase();
try {
  const backupPath = join(backupDirectory, `farm-${timestamp(new Date())}.db`);
  await db.backup(backupPath);
  console.log(`Backup created: ${backupPath}`);
} finally {
  db.close();
}
