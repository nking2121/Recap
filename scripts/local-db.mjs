import EmbeddedPostgres from "embedded-postgres";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, "..", ".pgdata");

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "postgres",
  password: "postgres",
  port: 5433,
  persistent: true,
});

async function main() {
  const alreadyInitialized = fs.existsSync(path.join(dataDir, "PG_VERSION"));

  if (!alreadyInitialized) {
    console.log("Initializing local Postgres data directory...");
    await pg.initialise();
  }

  await pg.start();
  console.log("Local Postgres running on localhost:5433 (user=postgres password=postgres)");

  if (!alreadyInitialized) {
    await pg.createDatabase("recap_dev");
    console.log("Created database recap_dev");
  }

  const shutdown = async () => {
    console.log("Stopping local Postgres...");
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Failed to start local Postgres:", err);
  process.exit(1);
});
