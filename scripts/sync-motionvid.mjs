#!/usr/bin/env node
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "skills/super-video/companions/motionvid-templates");
const CAT_DIR = path.join(OUT_DIR, "categories");
const SITEMAP_URL = "https://motionvid.ai/sitemap.xml";
const CONCURRENCY = 10;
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
  const stripped = noScripts.replace(/<[^>]+>/g, "\n");
  return stripped
    .split(/\r?\n/)
    .map((l) => decodeEntities(l))
    .filter((l) => l.length > 0);
}

function parseTemplatePage(url, html) {
  const ldMatches = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  let videoObj = null;
  let breadcrumb = null;

  for (const m of ldMatches) {
    try {
      const parsed = JSON.parse(m[1]);
      if (parsed && parsed["@type"] === "VideoObject") videoObj = parsed;
      if (parsed && parsed["@type"] === "BreadcrumbList") breadcrumb = parsed;
    } catch {
      // Ignore malformed JSON-LD block
    }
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

  if (!title && videoObj && videoObj.name) {
    title = decodeEntities(videoObj.name);
  }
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
  if (!specParagraph) {
    specParagraph = schemaDesc || metaDesc;
  }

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

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(workers);
  return results;
}

async function main() {
  console.log(`Fetching sitemap: ${SITEMAP_URL}`);
  const sitemapXml = await fetchText(SITEMAP_URL);
  const allLocs = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].trim());
  const templateUrls = [...new Set(allLocs.filter((u) => /\/templates\/.+-[A-Za-z0-9]{15,}$/.test(u)))].sort();

  if (templateUrls.length === 0) {
    throw new Error("No template URLs matched in motionvid.ai sitemap");
  }
  console.log(`Found ${templateUrls.length} template URLs. Fetching with concurrency=${CONCURRENCY}...`);

  let failures = 0;
  const rawResults = await runPool(
    templateUrls,
    async (url) => {
      try {
        const html = await fetchText(url);
        return parseTemplatePage(url, html);
      } catch (err) {
        failures += 1;
        console.warn(`  [WARN] failed ${url}: ${err.message}`);
        return null;
      }
    },
    CONCURRENCY
  );

  const templates = rawResults
    .filter(Boolean)
    .sort((a, b) => a.categorySlug.localeCompare(b.categorySlug) || a.title.localeCompare(b.title));

  if (failures > templateUrls.length * 0.2) {
    throw new Error(`Too many failures (${failures}/${templateUrls.length}); aborting write.`);
  }

  const byCat = new Map();
  for (const t of templates) {
    if (!byCat.has(t.categorySlug)) {
      byCat.set(t.categorySlug, {
        slug: t.categorySlug,
        name: t.category,
        items: [],
      });
    }
    byCat.get(t.categorySlug).items.push(t);
  }

  const categories = [...byCat.values()].sort((a, b) => a.slug.localeCompare(b.slug));

  fs.mkdirSync(CAT_DIR, { recursive: true });
  const expectedFiles = new Set(categories.map((c) => `${c.slug}.md`));
  for (const existing of fs.readdirSync(CAT_DIR)) {
    if (!expectedFiles.has(existing)) {
      fs.rmSync(path.join(CAT_DIR, existing), { recursive: true, force: true });
    }
  }

  for (const cat of categories) {
    const lines = [
      `# MotionVid Templates — ${cat.name}`,
      "",
      `Category slug: \`${cat.slug}\` · Templates: **${cat.items.length}**`,
      "",
      "Rebuild any pattern below in code using HyperFrames (`../../engines/hyperframes/INDEX.md`), Muse `code-to-video` (`../../engines/muse-code-to-video/SKILL.md`), or Remotion (`../../engines/remotion/INDEX.md`).",
      "",
    ];

    for (const item of cat.items) {
      lines.push(`## ${item.title}`);
      lines.push(`- **Specs:** \`${item.duration}\` · \`${item.size}\` · [MotionVid Reference](${item.url})`);
      if (item.previewUrl) lines.push(`- **Preview MP4 (for optional \`/super-rea\` timing forensics):** ${item.previewUrl}`);
      lines.push(`- **Motion Blueprint:** ${item.blueprint}`);
      lines.push("");
    }

    fs.writeFileSync(path.join(CAT_DIR, `${cat.slug}.md`), lines.join("\n"), "utf8");
  }

  const indexLines = [
    "# MotionVid Pattern Library — Category Index",
    "",
    `Source: https://motionvid.ai/templates · Total patterns: **${templates.length}** across **${categories.length}** categories.`,
    "",
    "Read **only** the category file matching your video brief (or filter `catalog.json`).",
    "",
    "| Category | Count | File | Sample Patterns |",
    "|---|---:|---|---|",
  ];

  for (const cat of categories) {
    const samples = cat.items
      .slice(0, 3)
      .map((x) => x.title.replace(/\|/g, "\\|"))
      .join(", ");
    indexLines.push(
      `| ${cat.name} | ${cat.items.length} | [categories/${cat.slug}.md](categories/${cat.slug}.md) | ${samples} |`
    );
  }
  indexLines.push("");
  fs.writeFileSync(path.join(OUT_DIR, "INDEX.md"), indexLines.join("\n"), "utf8");

  const catalogPayload = {
    source: "https://motionvid.ai/templates",
    updatedAt: new Date().toISOString(),
    totalCount: templates.length,
    categories: categories.map((c) => ({ slug: c.slug, name: c.name, count: c.items.length })),
    templates,
  };
  fs.writeFileSync(path.join(OUT_DIR, "catalog.json"), JSON.stringify(catalogPayload, null, 2) + "\n", "utf8");

  const missingBlueprint = templates.filter((t) => !t.blueprint || t.blueprint.length < 20).length;
  console.log(
    `Synced ${templates.length} MotionVid templates (${categories.length} categories, failures=${failures}, short_specs=${missingBlueprint}).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
