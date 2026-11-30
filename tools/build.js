// tools/build.js
import * as esbuild from 'esbuild';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

const isWatch = process.argv.includes('--watch');
const isProd = process.argv.includes('--prod');

// Only existing entry points are built so you can migrate incrementally
const CANDIDATE_ENTRIES = {
    index: 'src/index.ts',
    contracts: 'src/contracts.ts',
    math: 'src/math/index.ts',
    elements: 'src/elements/index.ts',
    interactions: 'src/interactions/index.ts',
    modulation: 'src/modulation/index.ts'
};

const entryPoints = {};
for (const [name, relPath] of Object.entries(CANDIDATE_ENTRIES)) {
    const absPath = path.join(rootDir, relPath);
    if (fs.existsSync(absPath)) {
        entryPoints[name] = absPath;
    }
}

if (Object.keys(entryPoints).length === 0) {
    console.error('[su-ui build] No entry points found in src/.');
    process.exit(1);
}

const cssEntryPoints = {};
const tokensEntry = path.join(rootDir, 'src/css/variables.css');
if (fs.existsSync(tokensEntry)) cssEntryPoints['css/tokens'] = tokensEntry;

function emitDeclarations() {
    execSync('npx tsc --noEmit false --emitDeclarationOnly --declaration --outDir dist/types', {
        cwd: rootDir,
        stdio: 'inherit'
    });
}

const jsOptions = {
    entryPoints,
    outdir: distDir,
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'browser',
    target: ['es2022'],
    sourcemap: !isProd,
    minify: isProd,
    treeShaking: true,
    define: {
        __VERSION__: JSON.stringify(pkg.version)
    },
    loader: {
        '.svg': 'dataurl',
        '.png': 'dataurl'
    },
    logLevel: 'info'
};

const cssOptions = {
    entryPoints: cssEntryPoints,
    outdir: distDir,
    bundle: true,
    minify: isProd,
    sourcemap: !isProd,
    loader: {
        '.svg': 'dataurl',
        '.png': 'dataurl'
    },
    logLevel: 'info'
};

async function run() {
    fs.mkdirSync(distDir, { recursive: true });

    if (isWatch) {
        const jsCtx = await esbuild.context(jsOptions);
        const cssCtx = Object.keys(cssEntryPoints).length > 0
            ? await esbuild.context(cssOptions)
            : null;

        await jsCtx.watch();
        if (cssCtx) await cssCtx.watch();
        console.log('[su-ui build] Watching for changes...');
        return;
    }

    await esbuild.build(jsOptions);
    if (Object.keys(cssEntryPoints).length > 0) {
        await esbuild.build(cssOptions);
    }
    emitDeclarations();
    console.log(`[su-ui build] Built ${Object.keys(entryPoints).join(', ')} (${isProd ? 'prod' : 'dev'}).`);
}

run().catch((err) => {
    console.error('[su-ui build] Failed:', err);
    process.exit(1);
});