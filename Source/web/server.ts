/**
 * RentWise web app: one command starts everything.
 *
 *   bun start   (production)   |   bun dev   (hot reload)
 *
 * Bun serves the React app straight from index.html (HTML import: Bun bundles
 * TSX + Tailwind on the fly, with HMR in dev) and proxies /api/* to the Python
 * API, which it starts itself with uv unless API_URL points to a running one.
 */
import index from "./src/index.html";

const PORT = Number(process.env.PORT ?? 3000);
const API_PORT = Number(process.env.API_PORT ?? 8000);
const API_URL = process.env.API_URL ?? `http://127.0.0.1:${API_PORT}`;
const dev = process.env.NODE_ENV !== "production";

// First run: build the cleaned dataset (downloads ~30 MB from UCI once).
const sourceRoot = `${import.meta.dir}/..`;
const projectRoot = `${sourceRoot}/..`;
const data = `${projectRoot}/Data/processed/apartments_clean.csv`;
if (!process.env.API_URL && !(await Bun.file(data).exists())) {
  console.log("\n  First run: downloading and preparing the dataset (about a minute)…\n");
  const r = Bun.spawnSync(["uv", "run", "python", "scripts/clean_dataset.py"],
    { cwd: sourceRoot, stdout: "inherit", stderr: "inherit" });
  if (r.exitCode !== 0) { console.error("Preparing the dataset failed."); process.exit(1); }
}

let api: Bun.Subprocess | undefined;
if (!process.env.API_URL) {
  api = Bun.spawn(
    ["uv", "run", "uvicorn", "api.main:app", "--host", "127.0.0.1", "--port", String(API_PORT)],
    { cwd: sourceRoot, stdout: "inherit", stderr: "inherit" },
  );
  const stop = () => { api?.kill(); process.exit(0); };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

async function proxy(req: Request): Promise<Response> {
  const url = new URL(req.url);
  try {
    return await fetch(API_URL + url.pathname + url.search, {
      method: req.method,
      headers: req.headers,
      body: req.method === "GET" ? undefined : await req.arrayBuffer(),
    });
  } catch {
    return Response.json({ detail: "The RentWise API is starting, try again in a few seconds." },
      { status: 503 });
  }
}

const server = Bun.serve({
  port: PORT,
  development: dev ? { hmr: true, console: true } : false,
  routes: {
    "/api/*": proxy,
    "/*": index,
  },
});

console.log(`\n  RentWise is running at ${server.url}\n`);
