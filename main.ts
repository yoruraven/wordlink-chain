// Wordlink hand-in program.
//
// Takes the finished game (game/) and its renders (screenshots/) from this
// repository, lays them out in the grader's output directory, and writes the
// dossier.json the gate scorer re-derives byte for byte from those same files.
// Plain Node 22, standard library only: run `node main.ts`, no install and
// no build step. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output, so a local run can point anywhere harmless.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

// Where the repository lives: the folder holding this file, wherever the
// grader checked it out, so the hand-in never depends on the working directory.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// The three things the hand-in needs from the repository.
const gameSource = join(repoRoot, "game");
const shotsSource = join(repoRoot, "screenshots");
const indexSource = join(gameSource, "index.html");

// The grader's output directory, or the local stand-in outside the grader.
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");
const gameOut = join(outDir, "game");
const shotsOut = join(outDir, "screenshots");
const dossierOut = join(outDir, "dossier.json");

// The gate's caps for this bounty: the dossier text holds at most 160 KiB,
// at most four screenshots of at most 256 KiB each, and game/ at most
// 993 entries and 48 MiB in all.
const dossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993, game_max_bytes: 50_331_648,
};

// The most bytes game/index.html may be, per the gate: 1 MiB.
const indexMaxBytes = 1024 * 1024;

// The most bytes one screenshot may be, per the gate: 256 KiB.
const shotMaxBytes = 262_144;

function fail(message: string): never {
  throw new Error(`wordlink hand-in: ${message}`);
}

function requirePath(path: string, label: string): void {
  if (!existsSync(path)) fail(`missing ${label} (${path})`);
}

// How many plain files a directory tree holds, subdirectories included.
function countFiles(dir: string): number {
  let found = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const child = join(dir, entry.name);
    found += entry.isDirectory() ? countFiles(child) : 1;
  }
  return found;
}

// Copy a whole directory over, clearing any stale copy first so a rerun
// never leaves files from an older hand-in behind.
function copyTree(source: string, target: string): void {
  rmSync(target, { recursive: true, force: true });
  cpSync(source, target, { recursive: true });
}

// The screenshots on disk, by name, in the order the dossier lists them.
function shotNames(): string[] {
  return readdirSync(shotsOut).filter((name) => !name.startsWith(".")).sort();
}

// The gate's own screenshot rules, checked early so a bad render fails
// here with a plain message instead of inside the dossier build.
function checkShots(): void {
  const names = shotNames();
  if (names.length < 3 || names.length > 4) {
    fail(`screenshots/ holds ${names.length} images, the gate wants 3 or 4`);
  }
  for (const name of names) {
    const lower = name.toLowerCase();
    const image = lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg");
    if (!image) fail(`screenshots/${name} is not a PNG or JPEG`);
    const size = statSync(join(shotsOut, name)).size;
    if (size > shotMaxBytes) fail(`screenshots/${name} is ${size} bytes, over the ${shotMaxBytes} allowed`);
  }
}

// Read the dossier back and make sure it is the one the gate expects:
// the right schema, one image per screenshot handed in, and a text block.
function verifyDossier(expectedShots: number): void {
  const parsed = JSON.parse(readFileSync(dossierOut, "utf8")) as {
    schema?: unknown;
    text?: unknown;
    images?: unknown[];
  };
  if (parsed.schema !== "makefun/dossier/v1") {
    fail(`dossier.json carries schema ${String(parsed.schema)}, not makefun/dossier/v1`);
  }
  if (typeof parsed.text !== "string" || parsed.text.length === 0) {
    fail("dossier.json holds no text block");
  }
  const imageCount = Array.isArray(parsed.images) ? parsed.images.length : 0;
  if (imageCount !== expectedShots) {
    fail(`dossier.json holds ${imageCount} images, expected ${expectedShots}`);
  }
}

function handIn(): void {
  requirePath(gameSource, "the game directory");
  requirePath(indexSource, "game/index.html");
  requirePath(shotsSource, "the screenshots directory");
  const indexBytes = statSync(indexSource).size;
  if (indexBytes > indexMaxBytes) {
    fail(`game/index.html is ${indexBytes} bytes, over the ${indexMaxBytes} allowed`);
  }
  mkdirSync(outDir, { recursive: true });
  copyTree(gameSource, gameOut);
  copyTree(shotsSource, shotsOut);
  checkShots();
  const gameFiles = countFiles(gameOut);
  const shotFiles = countFiles(shotsOut);
  const dossier = buildDossier(outDir, dossierCaps);
  writeFileSync(dossierOut, dossier);
  verifyDossier(shotFiles);
  console.log(`wordlink: handed in ${gameFiles} game files and ${shotFiles} screenshots to ${outDir}`);
  console.log(`wordlink: dossier.json is ${dossier.length} bytes, schema and images verified.`);
}

handIn();
