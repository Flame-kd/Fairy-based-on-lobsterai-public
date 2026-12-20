'use strict';

/**
 * Build a portable Fairy package into a dated output directory.
 *
 *   <real node> scripts/pack-fairy.cjs --out <dir> [--skip-build]
 *
 * Steps:
 *   1. write build-tar/fairy-identity.json (baked into the package so the app
 *      owns %APPDATA%\Fairy and its own taskbar group with no env setup),
 *   2. compile main (tsc) + renderer (vite build + thumbnails),
 *   3. electron-builder --win --dir -c electron-builder.fairy.cjs,
 *
 * The build is a --dir build: no installer is produced, nothing is written to
 * the registry, and no existing LobsterAI / dev installation is touched.
 *
 * NOTE on node: an installed LobsterAI puts its own `node.cmd` shim on PATH
 * (it launches LobsterAI.exe with ELECTRON_RUN_AS_NODE=1 and reassembles the
 * argv). Running electron-builder through that shim makes yargs report
 * "Unknown argument: ...cli.js". This script therefore resolves a real node
 * binary and uses its absolute path for every child process.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_OUT = path.join(path.resolve(ROOT, '..'), 'Fairy_finished_app', 'fairy-current');

const IDENTITY = {
  appName: 'Fairy',
  appDisplayName: 'Fairy',
  appId: 'com.fairy.app',
  appUserModelId: 'com.fairy.app',
  protocolScheme: 'fairy',
};

function parseArgs(argv) {
  const args = { out: null, skipBuild: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--out' || arg === '--output') {
      args.out = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--out=')) {
      args.out = arg.slice('--out='.length);
    } else if (arg === '--skip-build') {
      args.skipBuild = true;
    }
  }
  return args;
}

/** A real node.exe, never the LobsterAI `node.cmd` shim that hijacks argv. */
function resolveRealNode() {
  const candidates = [
    process.env.FAIRY_PACK_NODE,
    'E:\\Nodejs_exe_packager\\node.exe',
    process.execPath,
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (!fs.existsSync(candidate)) continue;
    if (path.extname(candidate).toLowerCase() !== '.exe') continue;
    const probe = spawnSync(candidate, ['-v'], { encoding: 'utf8' });
    if (probe.status === 0 && /^v\d+\./.test(String(probe.stdout).trim())) {
      return candidate;
    }
  }
  throw new Error('[pack-fairy] no real node.exe found (set FAIRY_PACK_NODE to one)');
}

function run(nodePath, scriptArgs, options = {}) {
  console.log(`\n$ node ${scriptArgs.join(' ')}`);
  const result = spawnSync(nodePath, scriptArgs, {
    cwd: ROOT,
    stdio: 'inherit',
    ...options,
  });
  if (result.status !== 0) {
    throw new Error(`Command failed (${result.status ?? result.signal}): node ${scriptArgs.join(' ')}`);
  }
}

function writeIdentity() {
  const dir = path.join(ROOT, 'build-tar');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'fairy-identity.json');
  fs.writeFileSync(file, `${JSON.stringify(IDENTITY, null, 2)}\n`, 'utf8');
  console.log(`[pack-fairy] identity written: ${file}`);
  console.log(`[pack-fairy] ${JSON.stringify(IDENTITY)}`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const outDir = args.out ? path.resolve(args.out) : DEFAULT_OUT;
  const nodePath = resolveRealNode();
  console.log(`[pack-fairy] node: ${nodePath}`);
  console.log(`[pack-fairy] out:  ${outDir}`);

  writeIdentity();

  const buildEnv = { ...process.env, NODE_OPTIONS: '--max-old-space-size=6144' };

  if (!args.skipBuild) {
    run(nodePath, ['node_modules/typescript/bin/tsc', '--noEmit', '-p', 'tsconfig.json']);
    run(nodePath, ['node_modules/vite/bin/vite.js', 'build'], { env: buildEnv });
    run(nodePath, ['node_modules/vite/bin/vite.js', 'build', '--config', 'vite.thumbnail.config.ts'], { env: buildEnv });
    run(nodePath, ['node_modules/typescript/bin/tsc', '-p', 'electron-tsconfig.json']);
  } else {
    console.log('[pack-fairy] --skip-build: reusing existing dist/ and dist-electron/');
  }

  run(nodePath, [
    'node_modules/electron-builder/cli.js',
    '--win',
    '--x64',
    '--dir',
    '-c',
    'electron-builder.fairy.cjs',
    `--config.directories.output=${outDir}`,
  ], { env: buildEnv });

  const unpacked = path.join(outDir, 'win-unpacked');
  console.log(`\n[pack-fairy] done: ${unpacked}`);
  if (fs.existsSync(unpacked)) {
    for (const entry of fs.readdirSync(unpacked)) {
      if (entry.toLowerCase().endsWith('.exe')) console.log(`[pack-fairy] exe: ${entry}`);
    }
  }
}

main();
