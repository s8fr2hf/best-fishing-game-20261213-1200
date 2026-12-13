// The Lantern Creel — hand-in program.
//
// The game is the static site in game/ beside this file (index.html plus its
// ES modules, no library, no network). This program copies game/ and
// screenshots/ into the output directory and writes dossier.json there with
// the vendored make.fun library, so the judge reads exactly what was shipped.
//
//   node main.ts                          writes to /output
//   MAKEFUN_OUTPUT_DIR=out node main.ts   writes to ./out instead
//
// Paths are resolved from this file's own location, never the working
// directory, so the program behaves the same from any cwd.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The bounty's caps: the text budget shapes dossier.json, the rest refuse an
// entry the scorer would refuse (more than four screenshots, one over
// 256 KiB, an oversized game tree).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) {
    throw new Error(`main.ts: ${name}/ is missing beside main.ts`);
  }
  cpSync(from, join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outputDir, caps);
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`The Lantern Creel: game/, screenshots/ and dossier.json (${dossier.length} bytes) written to ${outputDir}`);
