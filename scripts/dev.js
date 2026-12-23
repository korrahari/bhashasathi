import { spawn } from "node:child_process";
import process from "node:process";
import { createServer } from "node:net";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const backendDirectory = join(root, "backend");

function configuredBackendPort() {
  if (process.env.PORT) return Number(process.env.PORT);
  try {
    const match = readFileSync(join(backendDirectory, ".env"), "utf8").match(/^\s*PORT\s*=\s*([0-9]+)\s*$/m);
    if (match) return Number(match[1]);
  } catch {
    // The default port is used when no backend override file exists.
  }
  return 5001;
}

function configuredCorsOrigins() {
  let existing = process.env.CORS_ORIGINS || "";
  if (!existing) {
    try {
      const match = readFileSync(join(backendDirectory, ".env"), "utf8").match(/^\s*CORS_ORIGINS\s*=\s*([^\r\n]*)/m);
      existing = match?.[1]?.replace(/^['"]|['"]$/g, "") || "";
    } catch {
      // Vite can still accept its own local origin defaults when no file exists.
    }
  }
  const localOrigins = Array.from({ length: 20 }, (_, index) => 5173 + index)
    .flatMap((port) => [`http://localhost:${port}`, `http://127.0.0.1:${port}`]);
  return [...new Set([...existing.split(",").map((origin) => origin.trim()).filter(Boolean), ...localOrigins])].join(",");
}

async function availablePort(start) {
  for (let port = start; port < start + 20; port += 1) {
    const available = await new Promise((resolve, reject) => {
      const server = createServer();
      server.once("error", (error) => {
        if (error.code === "EADDRINUSE") resolve(false);
        else reject(error);
      });
      server.listen(port, () => server.close(() => resolve(true)));
    });
    if (available) return port;
  }
  throw new Error(`No free API port found between ${start} and ${start + 19}.`);
}

let stopping = false;
let children = [];

function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill("SIGTERM");
  }
  process.exitCode = exitCode;
}

try {
  const port = await availablePort(configuredBackendPort());
  if (port !== configuredBackendPort()) console.log(`Port ${configuredBackendPort()} is busy; using ${port} for this local API.`);
  const commonEnvironment = {
    ...process.env,
    PORT: String(port),
    VITE_API_URL: `http://localhost:${port}`,
    CORS_ORIGINS: configuredCorsOrigins(),
  };
  const services = [
    {
      name: "API",
      command: process.execPath,
      args: [join(backendDirectory, "src", "server.js")],
      cwd: backendDirectory,
      env: { ...commonEnvironment, PORT: String(port) },
    },
    {
      name: "Vite",
      command: process.execPath,
      args: [join(root, "node_modules", "vite", "bin", "vite.js")],
      cwd: root,
      env: commonEnvironment,
    },
  ];

  children = services.map(({ command, args, cwd, env, name }) => {
    const child = spawn(command, args, { cwd, env, stdio: "inherit" });
    child.on("error", (error) => {
      console.error(`${name} could not start: ${error.message}`);
      stop(1);
    });
    child.on("exit", (code, signal) => {
      if (stopping) return;
      console.error(`${name} stopped with exit code ${code ?? "unknown"}${signal ? ` (${signal})` : ""}.`);
      stop(code ?? 1);
    });
    return child;
  });
} catch (error) {
  console.error(`Development servers could not start: ${error.message}`);
  process.exitCode = 1;
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
