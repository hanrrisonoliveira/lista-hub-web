import "dotenv/config";
import { defaultLimits, type AccountLimits } from "./services/security-limits.js";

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
    host: process.env.HOST ?? "0.0.0.0",
    port,
    databaseUrl,
    webOrigin,
    sessionTtlDays,
    sessionIdleMinutes: integerSetting("SESSION_IDLE_MINUTES", 30, 1, 1440),
    maxSessions: integerSetting("MAX_SESSIONS_PER_USER", 5, 1, 20),
    accountLimits: {
      maxLists: integerSetting("MAX_LISTS_PER_USER", defaultLimits.maxLists, 1, 100),
      maxCategories: integerSetting("MAX_CATEGORIES_PER_USER", defaultLimits.maxCategories, 12, 200),
      maxBrands: integerSetting("MAX_BRANDS_PER_USER", defaultLimits.maxBrands, 1, 500),
    },
  };
}
