import type { Config } from "../config.mjs";

export function allowedOrigins(config: Config): string[] {
  const origins = [config.webOrigin];
  const url = new URL(config.webOrigin);

  if (
    config.nodeEnv === "development" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  ) {
    for (const hostname of ["localhost", "127.0.0.1", "[::1]"]) {
      const alias = new URL(url);

      alias.hostname = hostname;
      origins.push(alias.origin);
    }
  }

  return [...new Set(origins)];
}
