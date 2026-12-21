#!/usr/bin/env node
/**
 * super-video · scripts/fast-render.mjs
 * Unified hardware-accelerated HTML/HTTP/Explainer/HyperFrames/Remotion -> MP4 CLI
 * powered by seek2mp4 (macOS Apple Silicon h264_videotoolbox / NVENC / QSV / AMF / x264).
 */

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const EXPLAINER_ENGINE_DIR = path.join(REPO_ROOT, "skills/super-video/engines/explainer-video");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".md": "text/markdown; charset=utf-8",
};

function getHomes() {
  const homes = [];
  if (process.env.REAL_HOME) homes.push(process.env.REAL_HOME);
  try {
    const pwHome = os.userInfo().homedir;
    if (pwHome && !homes.includes(pwHome)) homes.push(pwHome);
  } catch {}
  if (process.env.HOME && !homes.includes(process.env.HOME)) homes.push(process.env.HOME);
  return homes;
}

function resolveSeek2mp4Command() {
  const envCli = process.env.SEEK2MP4_CLI;
  if (envCli && fs.existsSync(envCli)) {
    return envCli.endsWith(".js") || envCli.endsWith(".mjs") || envCli.endsWith(".cjs")
      ? { cmd: process.execPath, prefixArgs: [envCli], label: envCli }
      : { cmd: envCli, prefixArgs: [], label: envCli };
  }

  const candidateDirs = [];
  if (process.env.SEEK2MP4_DIR) candidateDirs.push(process.env.SEEK2MP4_DIR);
  for (const h of getHomes()) {
    candidateDirs.push(path.join(h, "Projects/seek2mp4"));
  }

  for (const dir of candidateDirs) {
    const cliJs = path.join(dir, "dist/cli.js");
    if (fs.existsSync(cliJs)) {
      return { cmd: process.execPath, prefixArgs: [cliJs], label: cliJs };
    }
  }

  const whichBin = process.platform === "win32" ? "where" : "which";
  const res = spawnSync(whichBin, ["seek2mp4"], { encoding: "utf8" });
  if (res.status === 0 && res.stdout.trim()) {
    const bin = res.stdout.trim().split(/\r?\n/)[0];
    return { cmd: bin, prefixArgs: [], label: bin };
  }

  return null;
}

function resolveExplainerNodeModules() {
  const candidates = [];
  if (process.env.EXPLAINER_CACHE_DIR) {
    candidates.push(path.join(process.env.EXPLAINER_CACHE_DIR, "node_modules"));
  }
  candidates.push(path.join(EXPLAINER_ENGINE_DIR, "node_modules"));
  for (const h of getHomes()) {
    candidates.push(path.join(h, ".cache/doorlessai/explainer-video/node_modules"));
  }
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function resolveExplainerTarget(input) {
  const qIdx = input.indexOf("?");
  const cleanInput = qIdx >= 0 ? input.slice(0, qIdx) : input;
  const extraQuery = qIdx >= 0 ? input.slice(qIdx + 1) : "";

  const styleDemo = path.join(EXPLAINER_ENGINE_DIR, "styles", cleanInput, "demo", "index.html");
  if (fs.existsSync(styleDemo)) {
    return {
      urlPath: `/styles/${cleanInput}/demo/index.html`,
      absHtml: styleDemo,
      extraMount: null,
      extraQuery,
    };
  }

  let abs = path.resolve(cleanInput);
  if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) {
    if (fs.existsSync(path.join(abs, "demo", "index.html"))) {
      abs = path.join(abs, "demo", "index.html");
    } else {
      abs = path.join(abs, "index.html");
    }
  }

  if (!fs.existsSync(abs)) {
    throw new Error(`Explainer target HTML or style slug not found: ${cleanInput}`);
  }

  const engineResolved = path.resolve(EXPLAINER_ENGINE_DIR);
  if (abs.startsWith(engineResolved + path.sep)) {
    const rel = path.relative(engineResolved, abs).split(path.sep).join("/");
    return { urlPath: `/${rel}`, absHtml: abs, extraMount: null, extraQuery };
  }

  return {
    urlPath: `/external/${path.basename(abs)}`,
    absHtml: abs,
    extraMount: path.dirname(abs),
    extraQuery,
  };
}

function detectExplainerDuration(absHtml) {
  try {
    const src = fs.readFileSync(absHtml, "utf8");
    const stageMatch = src.match(/new\s+ExplainerStage\s*\(\s*\{[\s\S]*?\bduration\s*:\s*([0-9]+(?:\.[0-9]+)?)/);
    if (stageMatch) {
      const n = Number(stageMatch[1]);
      if (Number.isFinite(n) && n > 0) return n;
    }
    const durMatch = src.match(/\b(?:window\.)?DUR\s*=\s*([0-9]+(?:\.[0-9]+)?)/);
    if (durMatch) {
      const n = Number(durMatch[1]);
      if (Number.isFinite(n) && n > 0) return n;
    }
  } catch {}
  return 12;
}

function startExplainerServer({ rootDir, nodeModulesDir, extraMount }) {
  const rootResolved = path.resolve(rootDir);
  const nmResolved = nodeModulesDir ? path.resolve(nodeModulesDir) : null;
  const extResolved = extraMount ? path.resolve(extraMount) : null;

  const server = http.createServer((req, res) => {
    try {
      const parsed = new URL(req.url || "/", "http://127.0.0.1");
      const pathname = decodeURIComponent(parsed.pathname);
      let targetPath = null;

      if (pathname.startsWith("/node_modules/") && nmResolved) {
        const rel = pathname.slice("/node_modules/".length);
        targetPath = path.resolve(nmResolved, rel);
        if (targetPath !== nmResolved && !targetPath.startsWith(nmResolved + path.sep)) {
          res.writeHead(403);
          res.end("Forbidden");
          return;
        }
      } else if (pathname.startsWith("/external/") && extResolved) {
        const rel = pathname.slice("/external/".length);
        targetPath = path.resolve(extResolved, rel);
        if (targetPath !== extResolved && !targetPath.startsWith(extResolved + path.sep)) {
          res.writeHead(403);
          res.end("Forbidden");
          return;
        }
      } else {
        const rel = pathname.replace(/^\/+/, "");
        targetPath = path.resolve(rootResolved, rel);
        if (targetPath !== rootResolved && !targetPath.startsWith(rootResolved + path.sep)) {
          res.writeHead(403);
          res.end("Forbidden");
          return;
        }
      }

      if (fs.existsSync(targetPath) && fs.statSync(targetPath).isDirectory()) {
        targetPath = path.join(targetPath, "index.html");
      }

      if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(`Not found: ${pathname}`);
        return;
      }

      const ext = path.extname(targetPath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      });
      fs.createReadStream(targetPath).pipe(res);
    } catch (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(String(err));
    }
  });

  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      resolve({
        port,
        baseUrl: `http://127.0.0.1:${port}`,
        close: () => new Promise((r) => server.close(() => r())),
      });
    });
  });
}

function aspectToDimensions(aspect) {
  const norm = String(aspect || "16:9").toLowerCase().replace("x", ":");
  if (norm === "9:16" || norm === "vertical" || norm === "shorts") {
    return { aspect: "9:16", width: 1080, height: 1920 };
  }
  if (norm === "1:1" || norm === "square") {
    return { aspect: "1:1", width: 1080, height: 1080 };
  }
  if (norm === "16:9" || norm === "horizontal" || norm === "landscape") {
    return { aspect: "16:9", width: 1920, height: 1080 };
  }
  throw new Error(`Unsupported --aspect "${aspect}". Use 16:9, 9:16, or 1:1.`);
}

function hasFlag(args, names) {
  return args.some((a) => names.includes(a));
}

function printHelp(seekInfo) {
  console.log(`super-video-render — Unified hardware-accelerated HTML/HTTP/Explainer -> MP4 CLI

Engine: ${seekInfo ? seekInfo.label : "seek2mp4 NOT FOUND (git clone https://github.com/DrStrangeVN/seek2mp4.git ~/Projects/seek2mp4 && cd ~/Projects/seek2mp4 && npm install && npm run build && node dist/cli.js setup)"}

Usage:
  super-video-render <entry.html|url> -o <out.mp4> [--aspect 16:9|9:16|1:1] [--fps 60] [--duration 10] [seek2mp4 flags]
  super-video-render --explainer <style-slug|file.html> -o <out.mp4> [--aspect 16:9|9:16] [--duration <sec>] [--fps 30] [seek2mp4 flags]
  super-video-render setup [--json]
  super-video-render daemon <start|status|stop> [--idle-ms <ms>]
  super-video-render bench [seek2mp4 bench flags]

Wrapper options:
  --explainer <slug|path>     Render any of the 132 explainer-video styles (or custom ExplainerStage HTML)
                              with an automatic local HTTP server + Three.js node_modules mount.
  --aspect <16:9|9:16|1:1>    Shorthand for --width/--height (1920x1080, 1080x1920, 1080x1080) and
                              explainer-video ?aspect=... query parameter.

Common seek2mp4 flags forwarded directly:
  -o, --output <path|->       Output MP4 file path (or "-" with --format fmp4 for live stdout streaming)
  --daemon                    Reuse warm background Electron worker pool (~1.5s faster per clip in batches)
  --encoder <mode>            auto (default: videotoolbox on macOS) | videotoolbox | nvenc | qsv | amf | x264
  --preset <mode>             fast | balanced (default) | quality
  --workers <n>               Parallel workers (default: 4 on 10-core Apple Silicon with videotoolbox)
  --segment-seconds <sec|auto> Segment length, or "auto" (one segment per worker for max throughput)
  --seek <mode>               auto | custom | media | remotion | hyperframes | fx-bridge | virtual-time
  --subframes <n>             WASM linear-light motion-blur subframes (1-16, default 1)
  --audio <auto|none|path>    Mux WAV/MP3/AAC/MP4 audio directly into the output MP4
  --composition <id>          Remotion bundle composition ID (use with --seek remotion)
  --props <json|file.json>    Remotion input props JSON
  --query <k=v>               Append query params to entry URL (repeatable)
  --stats                     Print per-segment encode/capture timing breakdown

Examples:
  super-video-render --explainer macbook-3d-showcase -o demo.mp4 --aspect 16:9
  super-video-render --explainer vox-halftone -o short.mp4 --aspect 9:16 --audio mix.wav --daemon
  super-video-render ./scene.html -o reel.mp4 --aspect 9:16 --fps 60 --duration 60 --audio voice.wav
  super-video-render ./remotion-bundle -o out.mp4 --seek remotion --composition Main --aspect 16:9 --fps 30 --duration 15`);
}

function runChild(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: "inherit" });
    child.on("error", reject);
    child.on("close", (code, signal) => {
      if (signal) resolve(1);
      else resolve(code ?? 0);
    });
  });
}

async function main() {
  const argv = process.argv.slice(2);
  const seekInfo = resolveSeek2mp4Command();

  if (argv.length === 0 || argv[0] === "-h" || argv[0] === "--help") {
    printHelp(seekInfo);
    process.exit(0);
  }

  if (!seekInfo) {
    console.error(
      "Error: seek2mp4 runtime not found.\n" +
        "Clone the macOS VideoToolbox fork and build it (or set SEEK2MP4_DIR / SEEK2MP4_CLI):\n" +
        "  git clone https://github.com/DrStrangeVN/seek2mp4.git ~/Projects/seek2mp4\n" +
        "  cd ~/Projects/seek2mp4 && npm install && npm run build && super-video-render setup"
    );
    process.exit(1);
  }

  const passthroughSubcommands = new Set(["setup", "daemon", "bench", "skill", "--version"]);
  if (passthroughSubcommands.has(argv[0])) {
    const code = await runChild(seekInfo.cmd, [...seekInfo.prefixArgs, ...argv]);
    process.exit(code);
  }

  // Strip optional leading "render"
  const rawArgs = argv[0] === "render" ? argv.slice(1) : argv.slice();

  let explainerTarget = null;
  let aspectArg = null;
  const forwardArgs = [];

  for (let i = 0; i < rawArgs.length; i++) {
    const tok = rawArgs[i];
    if (tok === "--explainer") {
      explainerTarget = rawArgs[++i];
      if (!explainerTarget) {
        console.error("Error: --explainer requires a style slug or HTML path.");
        process.exit(1);
      }
      continue;
    }
    if (tok.startsWith("--explainer=")) {
      explainerTarget = tok.slice("--explainer=".length);
      continue;
    }
    if (tok === "--aspect") {
      aspectArg = rawArgs[++i];
      if (!aspectArg) {
        console.error("Error: --aspect requires 16:9, 9:16, or 1:1.");
        process.exit(1);
      }
      continue;
    }
    if (tok.startsWith("--aspect=")) {
      aspectArg = tok.slice("--aspect=".length);
      continue;
    }
    forwardArgs.push(tok);
  }

  if (explainerTarget) {
    if (!fs.existsSync(EXPLAINER_ENGINE_DIR)) {
      console.error(`Error: explainer-video engine missing at ${EXPLAINER_ENGINE_DIR}`);
      process.exit(1);
    }

    const resolved = resolveExplainerTarget(explainerTarget);
    const dims = aspectToDimensions(aspectArg || "16:9");
    const nodeModulesDir = resolveExplainerNodeModules();
    const srv = await startExplainerServer({
      rootDir: EXPLAINER_ENGINE_DIR,
      nodeModulesDir,
      extraMount: resolved.extraMount,
    });

    const cleanup = () => {
      srv.close().catch(() => {});
    };
    process.on("SIGINT", () => {
      cleanup();
      process.exit(130);
    });
    process.on("SIGTERM", () => {
      cleanup();
      process.exit(143);
    });

    try {
      const extraQ = resolved.extraQuery ? `&${resolved.extraQuery}` : "";
      const entryUrl = `${srv.baseUrl}${resolved.urlPath}?aspect=${encodeURIComponent(dims.aspect)}&capture=1${extraQ}`;
      const renderArgs = [...seekInfo.prefixArgs, "render", entryUrl];

      if (!hasFlag(forwardArgs, ["--width"])) renderArgs.push("--width", String(dims.width));
      if (!hasFlag(forwardArgs, ["--height"])) renderArgs.push("--height", String(dims.height));
      if (!hasFlag(forwardArgs, ["--fps"])) renderArgs.push("--fps", "30");
      if (!hasFlag(forwardArgs, ["--duration"])) {
        const autoDur = detectExplainerDuration(resolved.absHtml);
        renderArgs.push("--duration", String(autoDur));
      }
      renderArgs.push(...forwardArgs);

      const code = await runChild(seekInfo.cmd, renderArgs);
      await srv.close();
      process.exit(code);
    } catch (err) {
      await srv.close();
      console.error(`Error: ${err.message || err}`);
      process.exit(1);
    }
  } else {
    const renderArgs = [...seekInfo.prefixArgs, "render"];
    if (aspectArg) {
      const dims = aspectToDimensions(aspectArg);
      if (!hasFlag(forwardArgs, ["--width"])) renderArgs.push("--width", String(dims.width));
      if (!hasFlag(forwardArgs, ["--height"])) renderArgs.push("--height", String(dims.height));
    }
    renderArgs.push(...forwardArgs);
    const code = await runChild(seekInfo.cmd, renderArgs);
    process.exit(code);
  }
}

main().catch((err) => {
  console.error(err?.stack || String(err));
  process.exit(1);
});
