// token radar v6 — Deterministic Node 22 Entrypoint (Zero External Dependencies)
// Reads sealed snapshot from /input/snapshot.json (or --input <file|dir>), runs the shared
// dashboard/model.js engine, writes /output/board.json + /output/data.js, copies dashboard/
// and screenshots/ to /output, and builds /output/dossier.json via vendor/makefun-board.ts.
//
// Run locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import './dashboard/model.js';
import { buildDossier } from './vendor/makefun-board.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const eq = process.argv.find((a) => a.startsWith(`--${name}=`));
  return eq === undefined ? fallback : eq.slice(name.length + 3);
}

const inputArg = arg('input', process.env.MAKEFUN_INPUT_DIR ?? '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  process.stderr.write(`token radar v6: no snapshot at ${inputFile}\n`);
  process.exit(2);
}

const out = arg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const snapshot = JSON.parse(readFileSync(inputFile, 'utf8'));
const model = (globalThis as unknown as { TokenRadarModel: {
  buildRadar: (s: unknown) => { board: unknown[]; radar: { checksum: string; counts: Record<string, number>; valModel: { alpha: number; wfMed: number; looMed: number }; oddsModel: { cvBrier: number; cvAuc: number } } };
  boardIssue: (b: unknown[], s: unknown) => string | null;
} }).TokenRadarModel;

const { board, radar } = model.buildRadar(snapshot);
const issue = model.boardIssue(board, snapshot);
if (issue !== null) {
  process.stderr.write(`token radar v6: board rejected by gate: ${issue}\n`);
  process.exit(1);
}

mkdirSync(out, { recursive: true, mode: 0o755 });
writeFileSync(join(out, 'board.json'), `${JSON.stringify({ rows: board })}\n`, { mode: 0o644 });

// Embed the raw snapshot + expected checksum/alpha so dashboard/app.js refits live in browser
// and verifies zero drift against board.json.
const dataPayload = {
  expected_checksum: radar.checksum,
  expected_alpha: radar.valModel.alpha,
  snapshot,
};
writeFileSync(
  join(out, 'data.js'),
  `window.TOKEN_RADAR_DATA = ${JSON.stringify(dataPayload)};\n`,
  { mode: 0o644 },
);

function copyRegularFiles(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true, mode: 0o755 });
  const names = readdirSync(from).sort();
  const copied: string[] = [];
  for (const name of names) {
    if (name.startsWith('.')) continue;
    const src = join(from, name);
    if (!statSync(src).isFile()) continue;
    // Write fresh 0644 files (never copy read-only 0444 mode from /bot).
    writeFileSync(join(to, name), readFileSync(src), { mode: 0o644 });
    copied.push(name);
  }
  return copied;
}

const dashFiles = copyRegularFiles(join(here, 'dashboard'), join(out, 'dashboard'));
const shots = copyRegularFiles(join(here, 'screenshots'), join(out, 'screenshots'));
if (shots.length < 3) {
  process.stderr.write(`token radar v6: screenshots/ holds ${shots.length} images (need >= 3)\n`);
  process.exit(1);
}
for (const name of shots) {
  if (!IMAGE_NAME.test(name)) {
    process.stderr.write(`token radar v6: bad screenshot name ${name}\n`);
    process.exit(1);
  }
}

const dossierJson = buildDossier(out, {
  text_max_bytes: TEXT_MAX_BYTES,
  screenshots: SCREENSHOT_CAPS,
  dashboard: { max_files: 400, max_bytes: 4_194_304 },
});
const dossierParsed = JSON.parse(Buffer.from(dossierJson).toString('utf8')) as { text: string };
const dossierBytes = Buffer.byteLength(dossierParsed.text, 'utf8');
if (dossierParsed.text.includes('[Cut at') || dossierParsed.text.includes('lines not shown.]')) {
  process.stderr.write(`token radar v6: dossier text truncated (${dossierBytes} / ${TEXT_MAX_BYTES} bytes)\n`);
  process.exit(1);
}
writeFileSync(join(out, 'dossier.json'), dossierJson, { mode: 0o644 });

const c = radar.counts;
const vm = radar.valModel as unknown as {
  wfMed: number;
  looMed: number;
  keptFeats: string[];
  lambda: number | null;
  honesty: { p50: number; p80: number };
};
process.stdout.write(
  `token radar v6: ${c.total} protocols (${c.ranked} ranked: ${c.watchlist} WL + ${c.offlist} off-list + ${c.early} early; ${c.liveTotal} live; ${c.setAsideTotal} set-aside)\n` +
  `token radar v6: ridge [${vm.keptFeats.join('+') || 'ols'}] lam=${vm.lambda ?? 0}, WF med x${vm.wfMed.toFixed(2)}, LOO x${vm.looMed.toFixed(2)}, honesty ${(vm.honesty.p50 * 100).toFixed(1)}%/${(vm.honesty.p80 * 100).toFixed(1)}%, odds 10F Brier ${radar.oddsModel.cvBrier.toFixed(3)} / AUC ${radar.oddsModel.cvAuc.toFixed(3)}, checksum ${radar.checksum}, dossier ${dossierBytes}/${TEXT_MAX_BYTES}B (0 cut), dashboard ${dashFiles.length} files, screenshots ${shots.length}\n`,
);
