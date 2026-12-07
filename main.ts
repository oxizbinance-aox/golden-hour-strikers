// Golden Hour Strikers — the entrypoint (Node 22, standard library only).
// It hands the game in: copies game/ and screenshots/ from beside this file
// into the output directory and writes dossier.json there with the vendored
// make.fun library, exactly as the scorer re-derives it.
//
// Run it locally to check the dossier before submitting:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it as `node main.ts` in a sandbox where the working
// directory is NOT the repo, so every path here resolves from import.meta.url
// or from MAKEFUN_OUTPUT_DIR — never from process.cwd().

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Pre-flight: count what is being handed in, so a missing screenshot or an
// empty game/ fails loudly here instead of inside the scorer.
function countFiles(dir) {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = countFiles(path);
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}
const gameCount = countFiles(join(out, 'game'));
const shotCount = countFiles(join(out, 'screenshots'));
console.log(`game/: ${gameCount.files} files, ${gameCount.bytes} bytes; screenshots/: ${shotCount.files} files`);
if (shotCount.files < 3 || shotCount.files > 4) {
  console.error(`main.ts: screenshots/ must hold 3 or 4 images, found ${shotCount.files}`);
  process.exitCode = 1;
} else if (gameCount.files === 0) {
  console.error('main.ts: game/ is empty');
  process.exitCode = 1;
}

// The scorer's caps for a game entry: at most 4 screenshots of 256 KiB, at
// most 993 files / 48 MiB under game/, and a dossier of at most 160 KiB of text.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier written to ${join(out, 'dossier.json')} (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
