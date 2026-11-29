// tools/context.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_CHUNK_BYTES = 128 * 1024;
const SKIP_DIRS = new Set(['build', 'dist', 'node_modules', '.wrangler', '.git', 'context']);

const walk = (dir, extraPattern = null) => {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) return SKIP_DIRS.has(entry.name) ? [] : walk(fullPath, extraPattern);
        const matchesCode = /\.(js|mjs|ts|css|html|jsonc?)$/.test(entry.name);
        return (matchesCode || (extraPattern && extraPattern.test(entry.name))) ? [fullPath] : [];
    });
};

function writeChunkedBundles(outDir, baseName, fileList) {
    if (fileList.length === 0) return;
    const chunks = [[]];
    let currentBytes = 0;

    for (const f of fileList) {
        const formatted = `// === ${f.replace(/\\/g, '/')} ===\n${fs.readFileSync(f, 'utf8')}`;
        const bytes = Buffer.byteLength(formatted, 'utf8') + 2;
        if (chunks[chunks.length - 1].length > 0 && (currentBytes + bytes) > MAX_CHUNK_BYTES) {
            chunks.push([]);
            currentBytes = 0;
        }
        chunks[chunks.length - 1].push(formatted);
        currentBytes += bytes;
    }

    chunks.forEach((items, idx) => {
        const filename = `${baseName}${chunks.length > 1 ? `-${idx + 1}` : ''}.txt`;
        const content = `${items.join('\n\n')}\n// === END OF BUNDLE ===\n`;
        fs.writeFileSync(path.join(outDir, filename), content, 'utf8');
        console.log(`context/${filename}: ${items.length} files (${(Buffer.byteLength(content, 'utf8') / 1024).toFixed(1)} KB)`);
    });
}

export function generateContextBundles() {
    const outDir = path.resolve('./context');
    fs.mkdirSync(outDir, { recursive: true });
    for (const f of fs.readdirSync(outDir)) {
        if (f.endsWith('.txt')) fs.unlinkSync(path.join(outDir, f));
    }

    const existing = (list) => list.filter((f) => fs.existsSync(f));
    const rootDocs = fs.readdirSync('.').filter((f) => f.endsWith('.md') && fs.statSync(f).isFile()).sort();

    writeChunkedBundles(outDir, 'context-su-ui', [
        ...existing(['package.json', 'tsconfig.json', 'wrangler.jsonc', 'index.html']),
        ...walk('tools'),
        ...walk('src'),
        ...walk('demo')
    ]);

    writeChunkedBundles(outDir, 'context-su-ui-docs', [
        ...rootDocs,
        ...walk('docs', /\.md$/i)
    ]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    generateContextBundles();
}