import "dotenv/config";
import { isIP } from "node:net";
import { defaultLimits, type AccountLimits } from "./services/security-limits.mjs";

export interface Config {
  nodeEnv: string;
  host: string;
  port: number;
  databaseUrl: string;
  webOrigin: string;
  sessionTtlDays: number;
  sessionIdleMinutes?: number;
  maxSessions?: number;
  accountLimits?: AccountLimits;
  smtp?: {
    host: string;
    port: number;
    secure: boolean;
    user?: string;
    password?: string;
    from: string;
  };
  recoveryWorkerEnabled?: boolean;
  trustedProxies?: string[];
  cronSecret?: string;
}

function integerSetting(name: string, fallback: number, minimum: number, maximum: number) {
  const value = Number(process.env[name] ?? fallback);

  if (!Number.isInteger(value) || value < minimum || value > maximum)
    throw new Error(`${name} deve estar entre ${minimum} e ${maximum}.`);

  return value;
}

export function loadConfig(): Config {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) throw new Error("DATABASE_URL é obrigatória.");
  const nodeEnv = process.env.NODE_ENV ?? "development";
  const trustedProxies = (process.env.TRUSTED_PROXY_CIDRS ?? "").split(",").map((value) => value.trim()).filter(Boolean);

  for (const proxy of trustedProxies) {
    const [address, prefix, extra] = proxy.split("/");
    const family = isIP(address);

    if (!family || extra !== undefined || (prefix !== undefined && (!/^\d+$/.test(prefix) || Number(prefix) < 0 || Number(prefix) > (family === 4 ? 32 : 128))) || Number(prefix) === 0)
      throw new Error("TRUSTED_PROXY_CIDRS deve conter apenas IPs ou redes específicas de proxies confiáveis, sem /0.");
  }

  if (!["development", "test", "production"].includes(nodeEnv))
    throw new Error("NODE_ENV inválido.");
  const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:5173";
  const origin = new URL(webOrigin);

  if (
    !["http:", "https:"].includes(origin.protocol) ||
    origin.origin !== webOrigin
  ) {
    throw new Error(
      "WEB_ORIGIN deve ser uma origem HTTP sem caminho ou barra final.",
    );
  }

  if (nodeEnv === "production" && origin.protocol !== "https:")
    throw new Error("Produção exige WEB_ORIGIN HTTPS.");
  const port = Number(process.env.PORT ?? 3000);
  const sessionTtlDays = Number(process.env.SESSION_TTL_DAYS ?? 7);
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpPort = integerSetting("SMTP_PORT", 1025, 1, 65535);
  const smtpSecure = process.env.SMTP_SECURE ?? "false";
  const smtpFrom = process.env.SMTP_FROM ?? "ListaHub <no-reply@listahub.local>";

  if (!["true", "false"].includes(smtpSecure)) throw new Error("SMTP_SECURE deve ser true ou false.");
  if (/[\r\n]/.test(smtpFrom) || !/^[^<>\r\n]*<?[^<>\s@]+@[^<>\s@]+>?$/.test(smtpFrom))
    throw new Error("SMTP_FROM deve conter um endereço de e-mail válido.");
  if (Boolean(process.env.SMTP_USER) !== Boolean(process.env.SMTP_PASSWORD))
    throw new Error("Configure SMTP_USER e SMTP_PASSWORD juntos.");
  if (nodeEnv === "production" && !smtpHost)
    throw new Error("Produção exige SMTP_HOST para recuperação de senha.");
  if (nodeEnv === "production" && !process.env.SMTP_FROM)
    throw new Error("Produção exige SMTP_FROM com seu remetente verificado.");

  const cronSecret = process.env.CRON_SECRET?.trim() || undefined;

  if (cronSecret !== undefined && cronSecret.length < 32)
    throw new Error("CRON_SECRET deve ter pelo menos 32 caracteres.");

  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("PORT inválida.");
  if (
    !Number.isInteger(sessionTtlDays) ||
    sessionTtlDays < 1 ||
    sessionTtlDays > 30
  )
    throw new Error("SESSION_TTL_DAYS deve estar entre 1 e 30.");

  return {
    nodeEnv,
    trustedProxies: trustedProxies.length ? trustedProxies : undefined,
    host: process.env.HOST ?? "0.0.0.0",
    port,
    databaseUrl,
    webOrigin,
    sessionTtlDays,
    smtp: smtpHost ? {
      host: smtpHost, port: smtpPort, secure: smtpSecure === "true",
      user: process.env.SMTP_USER, password: process.env.SMTP_PASSWORD, from: smtpFrom,
    } : undefined,
    recoveryWorkerEnabled: process.env.RECOVERY_WORKER_ENABLED !== "false",
    cronSecret,
    sessionIdleMinutes: integerSetting("SESSION_IDLE_MINUTES", 30, 1, 1440),
    maxSessions: integerSetting("MAX_SESSIONS_PER_USER", 5, 1, 20),
    accountLimits: {
      maxLists: integerSetting("MAX_LISTS_PER_USER", defaultLimits.maxLists, 1, 100),
      maxCategories: integerSetting("MAX_CATEGORIES_PER_USER", defaultLimits.maxCategories, 1, 200),
      maxBrands: integerSetting("MAX_BRANDS_PER_USER", defaultLimits.maxBrands, 1, 500),
    },
  };
}
