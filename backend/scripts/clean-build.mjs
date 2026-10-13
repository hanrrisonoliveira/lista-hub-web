import { rmSync } from "node:fs";
import { relative } from "node:path";
import { fileURLToPath, URL } from "node:url";

const backendRoot = fileURLToPath(new URL("../", import.meta.url));
const outputDirectory = fileURLToPath(new URL("../dist", import.meta.url));

if (relative(backendRoot, outputDirectory) !== "dist") {
  throw new Error("O diretório de build deve ser backend/dist.");
}

rmSync(outputDirectory, { recursive: true, force: true });
