import { build } from 'esbuild';
import { copyFile, cp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));

// Written by tools/build_godot.sh. Godot needs its own toolchain, so it isn't rebuilt here.
const godotBuild = 'build/godot';
const godotFiles = ['godot.js', 'godot.wasm.br', 'godot.wasm.gz', 'godot.LICENSE.txt', 'godot.COPYRIGHT.txt'];
const godotVersion = await readFile(`${godotBuild}/version.txt`, 'utf8').catch(() => {
  throw new Error(`Missing ${godotBuild}/: run tools/build_godot.sh path-to-godot-source first.`);
});

await rm('dist', { recursive: true, force: true });
await cp('docs', 'dist', { recursive: true });
await Promise.all([
  bundle('editor', 'CodeMirror and dependencies'),
  bundle('deflate', 'fflate'),
  ...godotFiles.map(file => copyFile(`${godotBuild}/${file}`, `dist/assets/${file}`)),
  setGodotVersion(godotVersion.trim()),
]);

async function bundle(name, description) {
  const result = await build({
    entryPoints: [`src/${name}.js`],
    bundle: true,
    minify: true,
    format: 'esm',
    target: 'es2022',
    outfile: `dist/assets/${name}.js`,
    banner: { js: `/* ${description}: see ${name}.LICENSES.txt. */` },
    metafile: true,
  });

  const packages = new Set();
  for (const file of Object.keys(result.metafile.inputs)) {
    const match = file.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
    if (match) packages.add(match[1]);
  }
  const notices = [];
  for (const path of [...packages].sort()) {
    const manifest = JSON.parse(await readFile(`${path}/package.json`, 'utf8'));
    const license = (await readdir(path)).find(file => /^license(?:\.[a-z]+)?$/i.test(file));
    if (!license) throw new Error(`Missing license file for ${manifest.name}`);
    notices.push(`${manifest.name} ${manifest.version}\n${'-'.repeat(60)}\n${(await readFile(`${path}/${license}`, 'utf8')).trim()}`);
  }
  await writeFile(`dist/assets/${name}.LICENSES.txt`, `${notices.join('\n\n')}\n`);
}

async function setGodotVersion(label) {
  const index = await readFile('dist/index.html', 'utf8');
  let count = 0;
  const updated = index.replace(/(<span id="godot-version">)[^<]*(<\/span>)/g, (_, open, close) => {
    count += 1;
    return open + label.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + close;
  });
  if (count !== 1) throw new Error(`Expected one Godot version label in index.html, found ${count}`);
  await writeFile('dist/index.html', updated);
}
