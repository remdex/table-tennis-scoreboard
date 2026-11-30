#!/usr/bin/env node
import { execSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { gzipSync } from "node:zlib";

const args = process.argv.slice(2);
const getArgValue = (prefix) => {
  const match = args.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
};

const rawBase = getArgValue("--base=") ?? process.env.BASE_PATH ?? "/tennis/";
const basePath = `/${rawBase.replace(/^\/+|\/+$/g, "")}/`.replace(/^\/\/$/, "/");
const backlogUrl = getArgValue("--backlog-url=") ?? process.env.PUBLIC_BACKLOG_URL ?? "";
const includeSound = !args.includes("--no-sound");
const includeHelp = args.includes("--with-help");
const outDir = resolve(getArgValue("--out=") ?? "dist-tasmota");
const distDir = resolve("dist");

const GZIP_EXTENSIONS = new Set([".html", ".js", ".css", ".ttf", ".svg", ".json"]);

console.log(`Building Tasmota bundle (base: "${basePath}", sound: ${includeSound}, help: ${includeHelp})...`);

execSync("npx astro build", {
  stdio: "inherit",
  env: {
    ...process.env,
    TASMOTA_BUILD: "1",
    PUBLIC_TASMOTA_BUILD: "1",
    PUBLIC_BACKLOG_URL: backlogUrl,
    BASE_PATH: basePath,
  },
});

const rawDir = join(outDir, "raw");
const gzDir = join(outDir, "gz");

rmSync(outDir, { recursive: true, force: true });
mkdirSync(rawDir, { recursive: true });
mkdirSync(gzDir, { recursive: true });

// Collect files to include from dist/
const filesToCopy = [];

const addFileIfExists = (relPath) => {
  const fullPath = join(distDir, relPath);
  if (existsSync(fullPath)) {
    filesToCopy.push(relPath);
  }
};

const addDirFiles = (relDir) => {
  const fullDir = join(distDir, relDir);
  if (!existsSync(fullDir)) return;
  for (const entry of readdirSync(fullDir, { withFileTypes: true })) {
    const entryRel = join(relDir, entry.name);
    if (entry.isDirectory()) {
      addDirFiles(entryRel);
    } else {
      filesToCopy.push(entryRel);
    }
  }
};

addFileIfExists("index.html");
addDirFiles("_astro");
addDirFiles("fonts");
if (includeSound) {
  addDirFiles("sound");
}
if (includeHelp) {
  addFileIfExists(join("help", "index.html"));
}

const formatKB = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

let totalRaw = 0;
let totalGz = 0;

console.log("\nExported files:");
for (const relPath of filesToCopy.sort()) {
  const srcPath = join(distDir, relPath);
  const rawDest = join(rawDir, relPath);
  mkdirSync(resolve(rawDest, ".."), { recursive: true });
  cpSync(srcPath, rawDest);

  const rawSize = statSync(rawDest).size;
  totalRaw += rawSize;

  const ext = extname(relPath).toLowerCase();
  if (GZIP_EXTENSIONS.has(ext)) {
    const gzDest = join(gzDir, `${relPath}.gz`);
    mkdirSync(resolve(gzDest, ".."), { recursive: true });
    const compressed = gzipSync(readFileSync(srcPath), { level: 9 });
    writeFileSync(gzDest, compressed);
    totalGz += compressed.length;
    console.log(
      `  ${relPath.padEnd(32)} raw: ${formatKB(rawSize).padStart(9)}  |  gz: ${formatKB(compressed.length).padStart(9)}`
    );
  } else {
    const gzDest = join(gzDir, relPath);
    mkdirSync(resolve(gzDest, ".."), { recursive: true });
    cpSync(srcPath, gzDest);
    totalGz += rawSize;
    console.log(
      `  ${relPath.padEnd(32)} raw: ${formatKB(rawSize).padStart(9)}  |  gz: ${formatKB(rawSize).padStart(9)} (unchanged)`
    );
  }
}

console.log("\nSummary:");
console.log(`  Base path: ${basePath}`);
console.log(`  Raw dir:   ${relative(process.cwd(), rawDir)}/ (${formatKB(totalRaw)})`);
console.log(`  Gzip dir:  ${relative(process.cwd(), gzDir)}/ (${formatKB(totalGz)})`);
