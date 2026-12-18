import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { z } from "zod";
import { createDatabase } from "../src/db/connection.js";
import { runMigrations } from "../src/db/migrate.js";
import { createInitialAdmin } from "../src/modules/users/service.js";

const rl = createInterface({ input: stdin, output: stdout });
const db = createDatabase();

try {
  runMigrations(db);
  const emailValue = await rl.question("Admin email: ");
  const password = await rl.question("Admin password: ");
  const credentials = z.object({
    email: z.email().trim().toLowerCase(),
    password: z.string().min(12, "Password must be at least 12 characters."),
  }).parse({ email: emailValue, password });

  await createInitialAdmin(db, {
    email: credentials.email,
    password: credentials.password,
    displayName: "Admin",
  });
  console.log("Initial Admin created. You can now sign in to Farm Ledger.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  rl.close();
  db.close();
}
