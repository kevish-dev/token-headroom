import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import net from "node:net";
import { join, resolve } from "node:path";
import tls from "node:tls";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

function runPrisma(args, env = process.env) {
  const cli = resolve("node_modules/prisma/build/index.js");
  const child = spawn(process.execPath, [cli, "migrate", ...args], { env, stdio: "inherit" });
  return new Promise((resolveExit, reject) => {
    child.once("error", reject);
    child.once("exit", (code) => resolveExit(code ?? 1));
  });
}

function forwardPostgres(downstream, target, ca) {
  const upstream = net.connect({ host: target.hostname, port: Number(target.port || 5432) });
  downstream.once("error", () => upstream.destroy());
  downstream.once("close", () => upstream.destroy());
  upstream.once("error", () => downstream.destroy());
  upstream.once("close", () => downstream.destroy());

  upstream.once("connect", () => {
    const request = Buffer.alloc(8);
    request.writeInt32BE(8, 0);
    request.writeInt32BE(80877103, 4); // PostgreSQL SSLRequest.
    upstream.write(request);
  });

  upstream.once("data", (response) => {
    if (response.length !== 1 || response[0] !== 83) {
      upstream.destroy();
      return;
    }

    const encrypted = tls.connect({ socket: upstream, servername: target.hostname, ca, rejectUnauthorized: true });
    encrypted.once("error", () => downstream.destroy());
    encrypted.once("close", () => downstream.destroy());
    encrypted.once("secureConnect", () => {
      encrypted.pipe(downstream);
      downstream.pipe(encrypted);
    });
  });
}

async function runViaSocket(args, target) {
  const certificate = target.searchParams.get("sslrootcert") || target.searchParams.get("sslcert") ||
    resolve("certs", "supabase-prod-ca-2021.crt");
  const ca = await readFile(certificate);
  const socketDir = await mkdtemp("/tmp/token-headroom-prisma-");
  const port = target.port || "5432";
  const connections = new Set();
  const server = net.createServer({ pauseOnConnect: true }, (socket) => {
    connections.add(socket);
    socket.once("close", () => connections.delete(socket));
    forwardPostgres(socket, target, ca);
  });

  try {
    await new Promise((listen, reject) => {
      server.once("error", reject);
      server.listen(join(socketDir, `.s.PGSQL.${port}`), listen);
    });

    // Prisma uses a private Unix socket on macOS. The outgoing connection verifies TLS.
    const local = new URL(target);
    local.hostname = "localhost";
    local.searchParams.set("host", socketDir);
    local.searchParams.set("sslmode", "disable");
    for (const key of ["sslaccept", "sslcert", "sslrootcert"]) local.searchParams.delete(key);
    return await runPrisma(args, { ...process.env, DIRECT_URL: local.toString() });
  } finally {
    for (const socket of connections) socket.destroy();
    if (server.listening) await new Promise((close) => server.close(close));
    await rm(socketDir, { recursive: true, force: true });
  }
}

const args = process.argv.slice(2);
try {
  const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
  const target = url ? new URL(url) : null;
  const pooler = target?.hostname.endsWith(".pooler.supabase.com");
  if (pooler && target.port === "6543") {
    throw new Error("Set DIRECT_URL to the Supabase session pooler on port 5432 for Prisma migrations.");
  }
  if (pooler && !target.password) {
    throw new Error("Set the database password in DIRECT_URL in .env.local before running migrations.");
  }

  process.exitCode = process.platform === "darwin" && pooler
    ? await runViaSocket(args, target)
    : await runPrisma(args);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
