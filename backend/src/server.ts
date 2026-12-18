import { createApp } from "./app.js";
import { config } from "./config/env.js";
import { createDatabase } from "./db/connection.js";
import { runMigrations } from "./db/migrate.js";

const db = createDatabase();
runMigrations(db);

const app = createApp(db, true);
const server = app.listen(config.PORT, config.HOST, () => {
  console.log(`Farm Ledger is running at http://${config.HOST}:${config.PORT}`);
});

function shutdown(): void {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
