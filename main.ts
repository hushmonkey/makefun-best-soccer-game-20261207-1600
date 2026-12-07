// River Cup Street Soccer hand-in (Node 22, standard library only).
// Copies the static browser game in game/ and its screenshots into the
// grader output directory, then writes dossier.json through the vendored
// make.fun dossier builder. Azure plays Ember in two 90 second halves
// scaled to a 45:00 match clock; most goals at full time wins.
// Local preview: node serve.ts, then http://localhost:8080
// Grader override: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// Gate caps from the sealed scorer: screenshots at most four files of
// 256 KiB, above 993 game entries or 48 MiB the entry is refused, and any
// path inside game/ longer than 1000 bytes is refused too. The dossier
// text itself is capped at 160 KiB by buildDossier.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function readHead(path: string): Buffer {
  const head = Buffer.alloc(8);
  const fd = openSync(path, 'r');
  try {
    readSync(fd, head, 0, 8, 0);
  } finally {
    closeSync(fd);
  }
  return head;
}

function listEntries(dir: string, shown: string, problems: string[]) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    problems.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

// Walks game/ the way buildDossier does and names every cap it breaks, so a
// failed local run lists all refusals instead of stopping at the first one.
function collectRefusals(root: string): string[] {
  const problems: string[] = [];
  const fmt = (value: number): string => value.toLocaleString('en-US');
  const gameDir = join(root, 'game');
  const maxEntries = caps.game_max_files ?? Infinity;
  const maxBytes = caps.game_max_bytes ?? Infinity;
  const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;

  let isDir = false;
  try {
    isDir = lstatSync(gameDir).isDirectory();
  } catch {
    isDir = false;
  }
  if (!isDir) {
    problems.push('dossier: game/ is missing or not a directory (it holds static files, index.html at its root)');
  } else {
    const files: { path: string; bytes: number }[] = [];
    const dirs: string[] = [];
    const longPaths: string[] = [];
    const byTop = new Map<string, number>();
    let count = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop() as string;
      const entries = listEntries(rel === '' ? gameDir : join(gameDir, rel), rel === '' ? 'game/' : `game/${rel}/`, problems);
      for (const entry of entries) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > maxPath) {
          longPaths.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(maxPath)})`);
        }
        count += 1;
        const top = path.split('/')[0] as string;
        const stat = lstatSync(join(gameDir, path));
        if (stat.isDirectory()) {
          dirs.push(path);
          stack.push(path);
        } else if (stat.isFile()) {
          files.push({ path, bytes: stat.size });
        } else {
          problems.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
        }
        if (rel !== '') byTop.set(top, (byTop.get(top) ?? 0) + 1);
      }
    }
    problems.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) {
      problems.push(`dossier cap: ... and ${fmt(longPaths.length - 5)} more paths under game/ over ${fmt(maxPath)} bytes`);
    }
    if (count > maxEntries) {
      const largest = [...byTop.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([top, n]) => `game/${top}/ (${fmt(n)})`)
        .join(', ');
      problems.push(`dossier cap: game/ has ${fmt(count)} files and directories (max ${fmt(maxEntries)})${largest ? `; the most in ${largest}` : ''}`);
    }
    const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
    if (totalBytes > maxBytes) {
      const largest = [...files]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 3)
        .map((file) => `game/${file.path} (${fmt(file.bytes)} bytes)`)
        .join(', ');
      problems.push(`dossier cap: game/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(maxBytes)}); the largest: ${largest}`);
    }
    const index = files.find((file) => file.path === 'index.html');
    if (dirs.includes('index.html')) {
      problems.push('dossier: game/index.html is a directory, not the page');
    } else if (!index) {
      problems.push('dossier: game/index.html is missing (the page a browser opens, at game/root)');
    } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      problems.push(`dossier cap: game/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  const shotsDir = join(root, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  let shotsIsDir = false;
  try {
    shotsIsDir = lstatSync(shotsDir).isDirectory();
  } catch {
    shotsIsDir = false;
  }
  if (!shotsIsDir) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds PNG or JPEG screenshots, first by name is the cover)');
  } else {
    const names = listEntries(shotsDir, 'screenshots/', problems)
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    if (names.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (names.length > maxShots) {
      problems.push(`dossier cap: screenshots/ has ${fmt(names.length)} files (max ${fmt(maxShots)}): ${names.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const size = lstatSync(path).size;
      if (size > maxShotBytes) {
        problems.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const head = readHead(path);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!head.equals(pngMagic) && !isJpeg) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return problems;
}

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  let problems: string[] = [];
  try {
    problems = collectRefusals(outputDir);
  } catch {
    problems = [];
  }
  if (problems.length === 0) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
  } else {
    const heading = `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length === 1 ? '1 reason' : `${problems.length} reasons`}):`;
    console.error([heading, ...problems.map((line) => `  ${line}`), `(buildDossier stopped at the first it met: ${err.message})`].join('\n'));
  }
  process.exitCode = 1;
}
