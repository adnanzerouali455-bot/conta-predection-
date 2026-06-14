import { createServer } from "http";
import { readFile, stat } from "fs/promises";
import { resolve, extname, join } from "path";
import { execSync, spawn } from "child_process";
import { fileURLToPath } from "url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const PORT = parseInt(process.env.PORT || "3000", 10);
const BASE_PATH = process.env.BASE_PATH || "/";
const DIST_DIR = resolve(__dirname, "dist/public");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".json": "application/json",
  ".map": "application/json",
};

function build() {
  console.log("[dev-server] Building with Vite...");
  try {
    execSync(
      `node_modules/.bin/vite build --config vite.config.ts`,
      {
        stdio: "inherit",
        cwd: __dirname,
        env: {
          ...process.env,
          PORT: String(PORT),
          BASE_PATH,
          NODE_ENV: "production",
        },
      }
    );
    console.log("[dev-server] Build complete.");
  } catch (err) {
    console.error("[dev-server] Build failed:", err.message);
    process.exit(1);
  }
}

async function serveFile(filePath, res) {
  try {
    const s = await stat(filePath);
    if (s.isDirectory()) return false;
    const content = await readFile(filePath);
    const mime = MIME[extname(filePath)] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": mime });
    res.end(content);
    return true;
  } catch {
    return false;
  }
}

function startServer() {
  const server = createServer(async (req, res) => {
    let url = req.url?.split("?")[0] || "/";

    // Strip base path prefix
    if (BASE_PATH !== "/" && url.startsWith(BASE_PATH)) {
      url = url.slice(BASE_PATH.length) || "/";
    }

    const safePath = url.replace(/\.\./g, "").replace(/^\/+/, "");
    const filePath = resolve(DIST_DIR, safePath || "index.html");

    const served = await serveFile(filePath, res);
    if (!served) {
      // SPA fallback
      const index = resolve(DIST_DIR, "index.html");
      const ok = await serveFile(index, res);
      if (!ok) {
        res.writeHead(404);
        res.end("Not found");
      }
    }
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`[dev-server] Serving on http://0.0.0.0:${PORT}`);
    console.log(`[dev-server] BASE_PATH: ${BASE_PATH}`);
  });

  // Watch for changes and rebuild
  let rebuildTimer = null;
  const watcher = spawn(
    "node_modules/.bin/vite",
    ["build", "--config", "vite.config.ts", "--watch"],
    {
      cwd: __dirname,
      stdio: "inherit",
      env: {
        ...process.env,
        PORT: String(PORT),
        BASE_PATH,
        NODE_ENV: "production",
      },
    }
  );

  watcher.on("error", (err) => {
    console.warn("[dev-server] Watcher error:", err.message);
  });

  process.on("SIGTERM", () => {
    watcher.kill();
    server.close();
    process.exit(0);
  });
}

build();
startServer();
