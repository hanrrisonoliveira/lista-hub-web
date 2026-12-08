// Applies migrations during the Vercel build only for production deployments.
// Preview builds must not change a database they may share with production.
import { spawnSync } from "node:child_process";

const environment = process.env.VERCEL_ENV;

if (environment !== "production") {
  console.log(`Migrations ignoradas no ambiente "${environment ?? "local"}". Use npm run db:deploy para aplicá-las manualmente.`);
  process.exit(0);
}

const result = spawnSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit", shell: process.platform === "win32" });

process.exit(result.status ?? 1);
