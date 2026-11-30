// tools/verify.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import zlib from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');

const failures = [];

function fail(message) {
    failures.push(message);
}

function walkFiles(directory, extensionRegex) {
    if (!fs.existsSync(directory)) return [];
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) return walkFiles(fullPath, extensionRegex);
        return extensionRegex.test(entry.name) ? [fullPath] : [];
    });
}

function stripCommentsAndStrings(source) {
    return source
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/\/\/.*$/gm, ' ')
        .replace(/`(?:\\[\s\S]|[^\\`])*`/g, "''")
        .replace(/"(?:\\.|[^"\\])*"/g, "''")
        .replace(/'(?:\\.|[^'\\])*'/g, "''");
}

// 1. Package & Subpath Export Verification
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
if (pkg.dependencies && Object.keys(pkg.dependencies).length > 0) {
    fail(`package.json must have zero runtime dependencies (found: ${Object.keys(pkg.dependencies).join(', ')})`);
}

for (const [subpath, target] of Object.entries(pkg.exports || {})) {
    const pathsToCheck = typeof target === 'string' ? [target] : Object.values(target);
    for (const relPath of pathsToCheck) {
        const absPath = path.join(rootDir, relPath);
        if (!fs.existsSync(absPath)) {
            fail(`Missing build artifact for export "${subpath}": ${relPath}`);
        }
    }
}

// 2. Source Code Static Rules (AGENTS.md)
const tsFiles = walkFiles(srcDir, /\.ts$/).filter((file) => !file.endsWith('.d.ts'));
const BANNED_ABBREV_RE = /\b(el|btn|lbl|sel|val|idx|cfg|opts|evt|e|cb)\b/;
const BANNED_VERB_RE = /\b(bind|sync|[a-z]+Bind|[a-z]+Sync|bind[A-Z]\w*|sync[A-Z]\w*)\b/;
const UNSAFE_HTML_RE = /\.(innerHTML|outerHTML|insertAdjacentHTML)\b|\bdocument\.write\s*\(/;
const ANY_TYPE_RE = /:\s*any\b|\bas\s+any\b|<any>/;

for (const filePath of tsFiles) {
    const relPath = path.relative(rootDir, filePath).replace(/\\/g, '/');
    const raw = fs.readFileSync(filePath, 'utf8');
    const stripped = stripCommentsAndStrings(raw);

    if (UNSAFE_HTML_RE.test(stripped)) {
        fail(`${relPath}: Unsafe HTML sink detected (use replaceChildren / textContent / createSvgNode).`);
    }
    if (ANY_TYPE_RE.test(stripped)) {
        fail(`${relPath}: Explicit "any" type detected.`);
    }

    const abbrevMatch = stripped.match(BANNED_ABBREV_RE);
    if (abbrevMatch) {
        fail(`${relPath}: Banned abbreviated identifier "${abbrevMatch[1]}" detected.`);
    }

    const verbMatch = stripped.match(BANNED_VERB_RE);
    if (verbMatch) {
        fail(`${relPath}: Banned ambiguous verb "${verbMatch[1]}" detected.`);
    }

    if (raw.includes('customElements.define(') && !/export\s+function\s+registerUi\w+/.test(raw)) {
        fail(`${relPath}: customElements.define() must be wrapped inside an explicit registerUi*() function.`);
    }
}

// Suffix-free tier module names
const elementTierFiles = walkFiles(path.join(srcDir, 'elements'), /\.ts$/);
for (const filePath of elementTierFiles) {
    const baseName = path.basename(filePath);
    if (/(Element|Control|Container)\.ts$/.test(baseName)) {
        fail(`src/elements/${baseName}: Module filenames must be suffix-free (AGENTS.md Rule 3).`);
    }
}

// Ensure interactions/index.ts has zero cross-barrel math shims
const interactionsBarrel = fs.readFileSync(path.join(srcDir, 'interactions/index.ts'), 'utf8');
if (interactionsBarrel.includes('../math/')) {
    fail('src/interactions/index.ts must not re-export ../math/* shims.');
}

// 3. CSS Token Parity (contracts.ts <-> variables.css <-> utilities.css)
const variablesCss = fs.readFileSync(path.join(srcDir, 'css/variables.css'), 'utf8');
const utilitiesCss = fs.readFileSync(path.join(srcDir, 'css/utilities/utilities.css'), 'utf8');
const lightBlockIndex = variablesCss.indexOf(':root[data-theme="light"]');
const darkCssBlock = lightBlockIndex >= 0 ? variablesCss.slice(0, lightBlockIndex) : variablesCss;
const lightCssBlock = lightBlockIndex >= 0 ? variablesCss.slice(lightBlockIndex) : '';

const PALETTE_COLORS = ['amber', 'cyan', 'magenta', 'blue', 'purple', 'green', 'red', 'indigo'];
const CONTEXT_COLORS = ['primary', 'accent', 'positive', 'warning', 'danger', 'info'];

for (const color of PALETTE_COLORS) {
    if (!darkCssBlock.includes(`--ui-palette-${color}:`)) fail(`variables.css (:root) missing --ui-palette-${color}`);
    if (!lightCssBlock.includes(`--ui-palette-${color}:`)) fail(`variables.css (light) missing --ui-palette-${color}`);
    if (!utilitiesCss.includes(`[data-color="${color}"]`)) fail(`utilities.css missing [data-color="${color}"]`);
}
for (const color of CONTEXT_COLORS) {
    if (!darkCssBlock.includes(`--ui-color-${color}:`)) fail(`variables.css (:root) missing --ui-color-${color}`);
    if (!utilitiesCss.includes(`[data-color="${color}"]`)) fail(`utilities.css missing [data-color="${color}"]`);
}

// 4. Math Invariant Self-Tests against Built dist/math.js
const mathBundlePath = path.join(distDir, 'math.js');
if (fs.existsSync(mathBundlePath)) {
    const math = await import(pathToFileURL(mathBundlePath).href);

    // Golden step integer sequence: 2, 3, 5, 8, 13, 21, 34, 55
    const expectedPhiSteps = [2, 3, 5, 8, 13, 21, 34, 55];
    const actualPhiSteps = [-3, -2, -1, 0, 1, 2, 3, 4].map((power) => math.goldenStep(8, power));
    if (actualPhiSteps.join(',') !== expectedPhiSteps.join(',')) {
        fail(`goldenStep(8, -3..4) expected ${expectedPhiSteps.join(',')} but got ${actualPhiSteps.join(',')}`);
    }

    // Taper round-trip accuracy
    const tapers = [
        { taper: { kind: 'linear' }, min: -100, max: 100, samples: [-100, -35, 0, 42.5, 100] },
        { taper: { kind: 'exponential', exponent: 2 }, min: 0, max: 1000, samples: [0, 25, 250, 1000] },
        { taper: { kind: 'exponential', exponent: 2.5, bipolar: true }, min: -100, max: 100, samples: [-100, -20, 0, 20, 100] },
        { taper: { kind: 'logarithmic' }, min: 20, max: 20000, samples: [20, 440, 1000, 20000] },
        { taper: { kind: 'decibel', minimumDecibels: 60 }, min: 0, max: 1, samples: [0, 0.1, 0.5, 1] }
    ];

    for (const spec of tapers) {
        for (const sample of spec.samples) {
            const norm = math.valueToTaperedNormalized(sample, spec.min, spec.max, spec.taper);
            const roundTrip = math.taperedNormalizedToValue(norm, spec.min, spec.max, spec.taper);
            if (Math.abs(roundTrip - sample) > 1e-4) {
                fail(`Taper round-trip drift for ${spec.taper.kind} @ ${sample}: got ${roundTrip}`);
            }
        }
    }

    // 2D Catmull-Rom patch preserves linear coordinates on a uniform 4x4 unit grid
    const grid = [];
    for (let row = 0; row < 4; row++) {
        const v = 1 - row / 3;
        for (let col = 0; col < 4; col++) {
            grid.push(col / 3, v);
        }
    }
    const patchSample = math.evaluateCatmullRomPatch2D(grid, 0, 4, 4, 0.37, 0.64);
    if (Math.abs(patchSample.x - 0.37) > 1e-5 || Math.abs(patchSample.y - 0.64) > 1e-5) {
        fail(`evaluateCatmullRomPatch2D failed planar identity: (${patchSample.x}, ${patchSample.y})`);
    }

    // 1D Cubic Bezier identity & symmetric midpoint invariants
    const linearBezier = math.evaluateCubicBezier1D(0.35, 0.35, 0.72, 0.72, 0.61);
    if (Math.abs(linearBezier - 0.61) > 1e-4) {
        fail(`evaluateCubicBezier1D failed linear diagonal identity: ${linearBezier}`);
    }
    const symmetricMid = math.evaluateCubicBezier1D(0.8, 0.0, 0.2, 1.0, 0.5);
    if (Math.abs(symmetricMid - 0.5) > 1e-4) {
        fail(`evaluateCubicBezier1D failed symmetric S-curve midpoint: ${symmetricMid}`);
    }
}

// 5. Gzipped Bundle Budget Report
const BUDGET_MAX_GZIP_BYTES = 36 * 1024;
let totalGzipBytes = 0;
const reportParts = [];
for (const artifact of ['index.js', 'index.css', 'css/tokens.css']) {
    const full = path.join(distDir, artifact);
    if (fs.existsSync(full)) {
        const gz = zlib.gzipSync(fs.readFileSync(full)).byteLength;
        if (artifact !== 'css/tokens.css') totalGzipBytes += gz;
        reportParts.push(`${artifact}: ${(gz / 1024).toFixed(2)} KB gz`);
    }
}
if (totalGzipBytes > BUDGET_MAX_GZIP_BYTES) {
    fail(`Combined gzipped bundle (${totalGzipBytes} B) exceeds ${BUDGET_MAX_GZIP_BYTES} B budget.`);
}

if (failures.length > 0) {
    console.error('\n[su-ui verify] FAILED:');
    for (const item of failures) console.error(`  - ${item}`);
    process.exit(1);
}

console.log(`[su-ui verify] PASSED (${tsFiles.length} TS modules verified | ${reportParts.join(' · ')})`);