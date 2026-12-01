#!/usr/bin/env node
import { execFile, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const BP_DIR = path.join(ROOT, "skills/super-video/companions/motion-blueprints");
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/128.0 Safari/537.36";

function decodeEntities(str) {
  if (!str) return "";
  return str
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function pascalToKebab(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

async function fetchText(url) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch(url, {
          headers: { "User-Agent": USER_AGENT },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.text();
      } finally {
        clearTimeout(timer);
      }
    } catch {
      try {
        const { stdout } = await execFileAsync(
          "curl",
          ["-fsSL", "--max-time", "15", "-A", USER_AGENT, url],
          { maxBuffer: 10 * 1024 * 1024 }
        );
        return stdout;
      } catch (curlErr) {
        if (attempt === 1) throw curlErr;
      }
    }
  }
  throw new Error(`Failed to fetch ${url}`);
}

async function runPool(items, worker, limit) {
  const results = new Array(items.length);
  let cursor = 0;
  async function next() {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) return;
      results[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => next()));
  return results;
}

/* ---------- 1. MotionVid ---------- */
function parseIsoDuration(raw) {
  if (!raw) return "";
  const m = String(raw).match(/^PT(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
  if (!m) return String(raw);
  const mins = m[1] ? parseInt(m[1], 10) : 0;
  const secs = m[2] ? parseFloat(m[2]) : 0;
  const total = mins * 60 + secs;
  return total ? `${Number.isInteger(total) ? total : total.toFixed(1)}s` : String(raw);
}

function extractVisibleLines(html) {
  const noScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ");
  return noScripts
    .replace(/<[^>]+>/g, "\n")
    .split(/\r?\n/)
    .map((l) => decodeEntities(l))
    .filter((l) => l.length > 0);
}

function parseMotionVidPage(url, html) {
  const ldMatches = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  let videoObj = null;
  let breadcrumb = null;
  for (const m of ldMatches) {
    try {
      const parsed = JSON.parse(m[1]);
      if (parsed && parsed["@type"] === "VideoObject") videoObj = parsed;
      if (parsed && parsed["@type"] === "BreadcrumbList") breadcrumb = parsed;
    } catch {}
  }

  let categoryName = "Uncategorized";
  let categorySlug = "uncategorized";
  let title = "";
  if (breadcrumb && Array.isArray(breadcrumb.itemListElement)) {
    const catItem = breadcrumb.itemListElement.find((x) => x.position === 3);
    const titleItem = breadcrumb.itemListElement.find((x) => x.position === 4);
    if (catItem) {
      categoryName = decodeEntities(catItem.name || categoryName);
      if (catItem.item) {
        const slugPart = catItem.item.replace(/\/+$/, "").split("/").pop();
        if (slugPart && slugPart !== "templates") categorySlug = slugPart;
      }
    }
    if (titleItem && titleItem.name) {
      title = decodeEntities(titleItem.name).replace(/\s*Template$/i, "").trim();
    }
  }
  if (!title && videoObj && videoObj.name) title = decodeEntities(videoObj.name);
  if (!title) {
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (h1) title = decodeEntities(h1[1].replace(/<[^>]+>/g, ""));
  }

  const metaDescMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  const metaDesc = metaDescMatch ? decodeEntities(metaDescMatch[1]) : "";
  const schemaDesc = videoObj && videoObj.description ? decodeEntities(videoObj.description) : "";

  const lines = extractVisibleLines(html);
  let specParagraph = "";
  const useIdx = lines.findIndex((l) => /^Use this template$/i.test(l));
  if (useIdx !== -1) {
    for (let i = useIdx + 1; i < Math.min(lines.length, useIdx + 8); i++) {
      const cand = lines[i];
      if (/^(Duration|Size|Used by|Free to use)$/i.test(cand)) break;
      if (cand.length >= 35) {
        specParagraph = cand;
        break;
      }
    }
  }
  if (!specParagraph) specParagraph = schemaDesc || metaDesc;

  let duration = videoObj && videoObj.duration ? parseIsoDuration(videoObj.duration) : "";
  const durIdx = lines.findIndex((l) => /^Duration$/i.test(l));
  if (!duration && durIdx !== -1 && lines[durIdx + 1]) {
    duration = lines[durIdx + 1].replace(/\s*seconds?/i, "s");
  }

  let size = "";
  const sizeIdx = lines.findIndex((l) => /^Size$/i.test(l));
  if (sizeIdx !== -1 && lines[sizeIdx + 1] && /\d+\s*[×x]\s*\d+/i.test(lines[sizeIdx + 1])) {
    size = lines[sizeIdx + 1].replace(/\s*×\s*/g, "x").replace(/\s+/g, "");
  }

  const slug = url.replace(/\/+$/, "").split("/").pop();
  const previewUrl = videoObj && videoObj.contentUrl ? String(videoObj.contentUrl) : "";

  return {
    id: slug.split("-").pop() || slug,
    slug,
    title: title || slug,
    category: categoryName,
    categorySlug,
    duration: duration || "15s",
    size: size || "1920x1080",
    summary: schemaDesc || metaDesc || specParagraph,
    blueprint: specParagraph || schemaDesc || metaDesc,
    url,
    previewUrl,
  };
}

async function syncMotionVid() {
  const outDir = path.join(BP_DIR, "motionvid");
  const catDir = path.join(outDir, "categories");
  const sitemapXml = await fetchText("https://motionvid.ai/sitemap.xml");
  const allLocs = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].trim());
  const templateUrls = [...new Set(allLocs.filter((u) => /\/templates\/.+-[A-Za-z0-9]{15,}$/.test(u)))].sort();
  if (templateUrls.length === 0) throw new Error("No MotionVid URLs matched");

  let failures = 0;
  const raw = await runPool(
    templateUrls,
    async (url) => {
      try {
        return parseMotionVidPage(url, await fetchText(url));
      } catch {
        failures += 1;
        return null;
      }
    },
    10
  );

  const templates = raw
    .filter(Boolean)
    .sort((a, b) => a.categorySlug.localeCompare(b.categorySlug) || a.title.localeCompare(b.title));
  if (templates.length === 0 || failures > templateUrls.length * 0.25) {
    throw new Error(`MotionVid sync failed (${failures}/${templateUrls.length})`);
  }

  const byCat = new Map();
  for (const t of templates) {
    if (!byCat.has(t.categorySlug)) byCat.set(t.categorySlug, { slug: t.categorySlug, name: t.category, items: [] });
    byCat.get(t.categorySlug).items.push(t);
  }
  const categories = [...byCat.values()].sort((a, b) => a.slug.localeCompare(b.slug));

  fs.mkdirSync(catDir, { recursive: true });
  const expected = new Set(categories.map((c) => `${c.slug}.md`));
  for (const f of fs.readdirSync(catDir)) {
    if (!expected.has(f)) fs.rmSync(path.join(catDir, f), { recursive: true, force: true });
  }

  for (const cat of categories) {
    const lines = [
      `# MotionVid — ${cat.name}`,
      "",
      `Category slug: \`${cat.slug}\` · Templates: **${cat.items.length}**`,
      "",
      "Rebuild in code via HyperFrames (`../../../engines/hyperframes/INDEX.md`), Muse `code-to-video` (`../../../engines/muse-code-to-video/SKILL.md`), or Remotion (`../../../engines/remotion/INDEX.md`).",
      "",
    ];
    for (const item of cat.items) {
      lines.push(`## ${item.title}`);
      lines.push(`- **Specs:** \`${item.duration}\` · \`${item.size}\` · [Reference](${item.url})`);
      if (item.previewUrl) lines.push(`- **Preview MP4:** ${item.previewUrl}`);
      lines.push(`- **Motion Blueprint:** ${item.blueprint}`);
      lines.push("");
    }
    fs.writeFileSync(path.join(catDir, `${cat.slug}.md`), lines.join("\n"), "utf8");
  }

  const indexLines = [
    "# MotionVid Pattern Library — Category Index",
    "",
    `Source: https://motionvid.ai/templates · Total: **${templates.length}** templates across **${categories.length}** categories.`,
    "",
    "| Category | Count | File | Sample Patterns |",
    "|---|---:|---|---|",
    ...categories.map((c) => {
      const samples = c.items.slice(0, 3).map((x) => x.title.replace(/\|/g, "\\|")).join(", ");
      return `| ${c.name} | ${c.items.length} | [categories/${c.slug}.md](categories/${c.slug}.md) | ${samples} |`;
    }),
    "",
  ];
  fs.writeFileSync(path.join(outDir, "INDEX.md"), indexLines.join("\n"), "utf8");
  fs.writeFileSync(
    path.join(outDir, "catalog.json"),
    JSON.stringify(
      {
        source: "https://motionvid.ai/templates",
        updatedAt: new Date().toISOString(),
        totalCount: templates.length,
        categories: categories.map((c) => ({ slug: c.slug, name: c.name, count: c.items.length })),
        templates,
      },
      null,
      2
    ) + "\n",
    "utf8"
  );
  return { count: templates.length, categories: categories.length };
}

/* ---------- 2. Jitter ---------- */
async function syncJitter() {
  const outDir = path.join(BP_DIR, "jitter");
  const catDir = path.join(outDir, "categories");
  const raw = await fetchText("https://jitter.video/templates/llms.txt");
  const blocks = raw.split(/\n###\s+/).slice(1);
  const templates = [];

  for (const blk of blocks) {
    const lines = blk.split(/\r?\n/);
    const title = (lines[0] || "").trim();
    if (!title) continue;
    const bodyLines = lines.slice(1);
    let catLine = "";
    let url = "";
    const descLines = [];
    for (const l of bodyLines) {
      const catM = l.match(/^\-\s*\*\*Categories:\*\*\s*(.+)$/i);
      const urlM = l.match(/^\-\s*\*\*Template page:\*\*\s*<?(https?:\/\/[^\s>]+)>?/i);
      if (catM) catLine = catM[1].trim();
      else if (urlM) url = urlM[1].trim();
      else if (l.trim() && !l.startsWith("##")) descLines.push(l.trim());
    }
    const cats = catLine
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s && !/^Templates$/i.test(s) && !/^New$/i.test(s) && !/^Community$/i.test(s));
    const primaryCat = cats[0] || "General";
    const primarySlug = slugify(primaryCat) || "general";
    templates.push({
      title,
      description: descLines.join(" ").trim(),
      categories: cats,
      primaryCategory: primaryCat,
      categorySlug: primarySlug,
      url,
    });
  }

  if (templates.length === 0) throw new Error("Jitter llms.txt returned 0 templates");

  const byCat = new Map();
  for (const t of templates) {
    if (!byCat.has(t.categorySlug)) byCat.set(t.categorySlug, { slug: t.categorySlug, name: t.primaryCategory, items: [] });
    byCat.get(t.categorySlug).items.push(t);
  }
  const categories = [...byCat.values()].sort((a, b) => a.slug.localeCompare(b.slug));

  fs.mkdirSync(catDir, { recursive: true });
  const expected = new Set(categories.map((c) => `${c.slug}.md`));
  for (const f of fs.readdirSync(catDir)) {
    if (!expected.has(f)) fs.rmSync(path.join(catDir, f), { recursive: true, force: true });
  }

  for (const cat of categories) {
    cat.items.sort((a, b) => a.title.localeCompare(b.title));
    const lines = [
      `# Jitter UI & Motion Patterns — ${cat.name}`,
      "",
      `Category slug: \`${cat.slug}\` · Templates: **${cat.items.length}**`,
      "",
      "Study the motion grammar & micro-interaction choreography below, then implement cleanly in HyperFrames or Remotion.",
      "",
    ];
    for (const item of cat.items) {
      lines.push(`## ${item.title}`);
      lines.push(`- **Tags:** ${item.categories.join(" · ") || cat.name}${item.url ? ` · [Jitter Page](${item.url})` : ""}`);
      lines.push(`- **Motion Spec:** ${item.description}`);
      lines.push("");
    }
    fs.writeFileSync(path.join(catDir, `${cat.slug}.md`), lines.join("\n"), "utf8");
  }

  const indexLines = [
    "# Jitter Pattern Library — Category Index",
    "",
    `Source: https://jitter.video/templates/llms.txt · Total: **${templates.length}** UI/motion templates across **${categories.length}** categories.`,
    "",
    "| Category | Count | File | Sample Patterns |",
    "|---|---:|---|---|",
    ...categories.map((c) => {
      const samples = c.items.slice(0, 3).map((x) => x.title.replace(/\|/g, "\\|")).join(", ");
      return `| ${c.name} | ${c.items.length} | [categories/${c.slug}.md](categories/${c.slug}.md) | ${samples} |`;
    }),
    "",
  ];
  fs.writeFileSync(path.join(outDir, "INDEX.md"), indexLines.join("\n"), "utf8");
  fs.writeFileSync(
    path.join(outDir, "catalog.json"),
    JSON.stringify(
      {
        source: "https://jitter.video/templates/llms.txt",
        updatedAt: new Date().toISOString(),
        totalCount: templates.length,
        categories: categories.map((c) => ({ slug: c.slug, name: c.name, count: c.items.length })),
        templates,
      },
      null,
      2
    ) + "\n",
    "utf8"
  );
  return { count: templates.length, categories: categories.length };
}

/* ---------- 3. ReactBits ---------- */
function syncReactBits() {
  const outDir = path.join(BP_DIR, "reactbits");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "reactbits-tree-"));
  try {
    execFileSync(
      "git",
      ["clone", "--depth", "1", "--filter=blob:none", "--no-checkout", "--branch", "main", "https://github.com/DavidHDev/react-bits.git", tmpDir],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
    const sha = execFileSync("git", ["rev-parse", "HEAD"], { cwd: tmpDir, encoding: "utf8" }).trim();
    const rawTree = execFileSync("git", ["ls-tree", "-r", "--name-only", "HEAD", "src/ts-tailwind"], {
      cwd: tmpDir,
      encoding: "utf8",
    });

    const seen = new Map();
    for (const line of rawTree.split(/\r?\n/)) {
      const parts = line.trim().split("/");
      // src/ts-tailwind/<Category>/<ComponentName>/...
      if (parts.length >= 4 && parts[0] === "src" && parts[1] === "ts-tailwind") {
        const category = parts[2];
        const comp = parts[3];
        if (!comp || comp.startsWith(".")) continue;
        const key = `${category}/${comp}`;
        if (!seen.has(key)) {
          const catSlug = pascalToKebab(category);
          const compSlug = pascalToKebab(comp);
          seen.set(key, {
            name: comp,
            category,
            categorySlug: catSlug,
            slug: compSlug,
            docsUrl: `https://reactbits.dev/${catSlug}/${compSlug}`,
            sourceUrl: `https://github.com/DavidHDev/react-bits/tree/main/src/ts-tailwind/${category}/${comp}`,
            installCmd: `npx shadcn@latest add @react-bits/${comp}-TS-TW`,
          });
        }
      }
    }

    const components = [...seen.values()].sort(
      (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)
    );
    if (components.length === 0) throw new Error("ReactBits tree yielded 0 components");

    const byCat = new Map();
    for (const c of components) {
      if (!byCat.has(c.category)) byCat.set(c.category, []);
      byCat.get(c.category).push(c);
    }

    fs.mkdirSync(outDir, { recursive: true });
    const lines = [
      "# ReactBits Component Index (Code-Ready React/GSAP/Tailwind)",
      "",
      `Source: https://github.com/DavidHDev/react-bits (\`main\` @ \`${sha.slice(0, 12)}\`) · Total: **${components.length}** components.`,
      "",
      "Fetch the exact `.tsx` implementation from `sourceUrl` (or install via `npx shadcn@latest add @react-bits/<Name>-TS-TW`) for Remotion compositions, or adapt the CSS/GSAP motion math into HyperFrames.",
      "",
    ];

    for (const [cat, items] of [...byCat.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      lines.push(`## ${cat} (${items.length})`, "", "| Component | Docs | Source | Install |", "|---|---|---|---|");
      for (const it of items) {
        lines.push(`| \`${it.name}\` | [docs](${it.docsUrl}) | [code](${it.sourceUrl}) | \`${it.installCmd}\` |`);
      }
      lines.push("");
    }

    fs.writeFileSync(path.join(outDir, "INDEX.md"), lines.join("\n"), "utf8");
    fs.writeFileSync(
      path.join(outDir, "catalog.json"),
      JSON.stringify(
        {
          source: "https://github.com/DavidHDev/react-bits",
          sha,
          updatedAt: new Date().toISOString(),
          totalCount: components.length,
          categories: [...byCat.entries()].map(([name, items]) => ({ name, count: items.length })),
          components,
        },
        null,
        2
      ) + "\n",
      "utf8"
    );
    return { count: components.length, categories: byCat.size, sha: sha.slice(0, 12) };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/* ---------- 4. Remotion Official Starters ---------- */
async function syncRemotionStarters() {
  const html = await fetchText("https://www.remotion.dev/templates");
  const slugs = [...new Set([...html.matchAll(/\/templates\/([a-z0-9-]+)/g)].map((m) => m[1]))].sort();
  if (slugs.length === 0) throw new Error("No Remotion templates found");

  const items = await runPool(
    slugs,
    async (slug) => {
      const url = `https://www.remotion.dev/templates/${slug}`;
      try {
        const page = await fetchText(url);
        const titleM = page.match(/<title[^>]*>(.*?)<\/title>/is);
        const title = titleM ? decodeEntities(titleM[1]).replace(/\s*\|\s*Remotion.*$/i, "").trim() : slug;
        const descM = page.match(/<meta[^>]+name="description"[^>]+content="([^"]*)"/i);
        const description = descM ? decodeEntities(descM[1]) : "";
        const ghM = [...page.matchAll(/https:\/\/github\.com\/remotion-dev\/[A-Za-z0-9_.-]+/g)]
          .map((m) => m[0])
          .filter((u) => u !== "https://github.com/remotion-dev/remotion");
        const npxM = page.match(/npx\s+create-video@latest[^\s<"'`]*(?:\s+--[a-z0-9-]+)?/i);
        return {
          slug,
          title,
          description,
          url,
          github: ghM[0] || "https://github.com/remotion-dev/remotion",
          command: npxM ? decodeEntities(npxM[0]) : `npx create-video@latest --${slug}`,
        };
      } catch {
        return {
          slug,
          title: slug,
          description: "",
          url,
          github: "https://github.com/remotion-dev/remotion",
          command: `npx create-video@latest --${slug}`,
        };
      }
    },
    8
  );

  items.sort((a, b) => a.slug.localeCompare(b.slug));
  const lines = [
    "# Remotion Official Video Starters",
    "",
    `Source: https://www.remotion.dev/templates · Total: **${items.length}** official templates.`,
    "",
    "Use these when building programmatic React video pipelines (`code-hike`, `audiogram`, `music-visualization`, `tiktok`, `three`, `skia`, `overlay`).",
    "",
    "| Template | Purpose | Scaffold Command | GitHub |",
    "|---|---|---|---|",
    ...items.map((it) => {
      const desc = (it.description || "—").replace(/\|/g, "\\|");
      return `| [${it.title}](${it.url}) | ${desc} | \`${it.command}\` | [repo](${it.github}) |`;
    }),
    "",
  ];

  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(path.join(BP_DIR, "remotion-starters.md"), lines.join("\n"), "utf8");
  fs.writeFileSync(
    path.join(BP_DIR, "remotion-starters.json"),
    JSON.stringify({ source: "https://www.remotion.dev/templates", updatedAt: new Date().toISOString(), totalCount: items.length, templates: items }, null, 2) + "\n",
    "utf8"
  );
  return { count: items.length };
}

function readCount(filePath, key = "totalCount") {
  if (!fs.existsSync(filePath)) return 0;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"))[key] || 0;
  } catch {
    return 0;
  }
}

function writeUnifiedIndex() {
  const mvCount = readCount(path.join(BP_DIR, "motionvid/catalog.json"));
  const jitCount = readCount(path.join(BP_DIR, "jitter/catalog.json"));
  const rbCount = readCount(path.join(BP_DIR, "reactbits/catalog.json"));
  const rmCount = readCount(path.join(BP_DIR, "remotion-starters.json"));
  const total = mvCount + jitCount + rbCount + rmCount;

  const lines = [
    "# Motion Blueprints — Unified Index",
    "",
    `Combined lightweight reference library: **${total} blueprints & components** across 4 curated sources (zero heavy video/image blobs).`,
    "",
    "| Source | Items | Entry File | Best Used For |",
    "|---|---:|---|---|",
    `| **MotionVid** | ${mvCount} | [motionvid/INDEX.md](motionvid/INDEX.md) | Charts, maps, SaaS promos, lower thirds, YouTube/TikTok edits with step-by-step choreography |`,
    `| **Jitter** | ${jitCount} | [jitter/INDEX.md](jitter/INDEX.md) | High-craft SaaS UI, morphing, Config-style micro-interactions, showreels & device frames |`,
    `| **ReactBits** | ${rbCount} | [reactbits/INDEX.md](reactbits/INDEX.md) | Runnable React/GSAP/Tailwind text animations, WebGL shaders & interactive UI backgrounds |`,
    `| **Remotion Starters** | ${rmCount} | [remotion-starters.md](remotion-starters.md) | Production starter architectures (\`code-hike\`, \`audiogram\`, \`tiktok\`, \`three\`, \`skia\`, \`overlay\`) |`,
    "",
    "## Selection Rule",
    "",
    "1. Read **this file** first, then open **only 1 source index** and **only 1 category `.md`** matching your brief.",
    "2. Never invent layout from scratch when a matching blueprint exists; rebuild cleanly in HyperFrames, Muse `code-to-video`, or Remotion.",
    "",
  ];
  fs.writeFileSync(path.join(BP_DIR, "INDEX.md"), lines.join("\n"), "utf8");
}

async function main() {
  const args = process.argv.slice(2);
  let only = null;
  const idx = args.indexOf("--only");
  if (idx !== -1) only = args[idx + 1];

  const tasks = {
    motionvid: syncMotionVid,
    jitter: syncJitter,
    reactbits: syncReactBits,
    remotion: syncRemotionStarters,
  };

  if (only && !tasks[only]) {
    throw new Error(`Unknown --only target "${only}". Expected: ${Object.keys(tasks).join(", ")}`);
  }

  const runList = only ? [only] : Object.keys(tasks);
  for (const key of runList) {
    console.log(`Syncing blueprint source: ${key}...`);
    const res = await tasks[key]();
    console.log(`  ok (${JSON.stringify(res)})`);
  }

  writeUnifiedIndex();
  console.log("Wrote unified motion-blueprints/INDEX.md");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
