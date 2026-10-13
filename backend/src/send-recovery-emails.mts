import { loadConfig } from "./config.mjs";
import { createDatabase } from "./database/client.mjs";
import { createRecoveryMailer } from "./services/email.service.mjs";
import { PasswordRecoveryService } from "./services/password-recovery.service.mjs";

const config = loadConfig();
const mailer = createRecoveryMailer(config);

if (!mailer) throw new Error("Configure SMTP_HOST para processar os e-mails.");
const db = createDatabase(config.databaseUrl);
let failed = false;

try {
  await new PasswordRecoveryService(db, mailer, config.webOrigin).processEmails(() => { failed = true; });

  if (failed) process.exitCode = 1;
} finally {
  await db.$disconnect();
}
