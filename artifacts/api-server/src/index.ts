import app from "./app";
import { logger } from "./lib/logger";
import { runWeeklyReset } from "./lib/weeklyReset";
import cron from "node-cron";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  // ── Weekly reset cron ─────────────────────────────────────────────────
  // Runs every Monday at 00:01 UTC.
  // Archives the previous week's top post into the Hall of Fame.
  cron.schedule(
    "1 0 * * 1",
    async () => {
      logger.info("Cron: running weekly reset");
      try {
        const result = await runWeeklyReset();
        logger.info(result, "Cron: weekly reset complete");
      } catch (err) {
        logger.error({ err }, "Cron: weekly reset failed");
      }
    },
    { timezone: "UTC" },
  );

  logger.info("Weekly reset cron scheduled (Monday 00:01 UTC)");
});
