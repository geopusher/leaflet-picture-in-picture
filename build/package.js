import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {zipSync, unzipSync} from 'fflate';

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const {name, version} = pkg;
assert.equal(name, 'leaflet-picture-in-picture');
assert.match(version, /^\d+\.\d+\.\d+$/);
const base = name + '-' + version;
const dist = ['.css', '.js', '.js.map', '-global.js', '-global.js.map'].map(ext => 'dist/' + name + ext);
const common = ['LICENSE', 'README.md', ...dist];
const types = 'src/PictureInPictureControl.d.ts';
const read = file => readFile(file, 'utf8');

for (const file of dist.filter(file => file.endsWith('.map'))) {
	const map = JSON.parse(await read(file));
	assert.ok(map.mappings && map.sources.includes('../src/PictureInPictureControl.js'));
	for (const [i, source] of map.sources.entries()) {
		assert.equal(map.sourcesContent[i], await read(join('dist', source)));
	}
}
assert.ok((await read(dist[0])).length < (await read('src/' + name + '.css')).length);

// Pack the exact files tested by npm test, without running prepack a second time.
await mkdir('release', {recursive:true});
const [packed] = JSON.parse(execFileSync(process.execPath, [
	process.env.npm_execpath, 'pack', '--ignore-scripts', '--json', '--pack-destination', 'release'
], {encoding:'utf8'}));
assert.equal(packed.filename, base + '.tgz');
assert.deepEqual(packed.files.map(f => f.path).sort(), [...common, types, 'package.json'].sort());
const tarball = resolve('release', packed.filename);
const consumer = await mkdtemp(join(tmpdir(), 'leaflet-pip-'));
try {
	await writeFile(join(consumer, 'package.json'), '{"private":true,"type":"module"}');
	execFileSync(process.execPath, [process.env.npm_execpath, 'install', '--ignore-scripts',
		'--no-audit', '--no-fund', '--prefer-offline', tarball, 'leaflet@' + pkg.devDependencies.leaflet],
	{cwd:consumer, stdio:'inherit'});
	for (const file of [...common, types]) {
		assert.deepEqual(await readFile(join(consumer, 'node_modules', name, file)), await readFile(file));
	}
	execFileSync(process.execPath, ['--input-type=module', '-e', `
		import {accessSync} from 'node:fs';
		for (const specifier of ['leaflet-picture-in-picture','leaflet-picture-in-picture/styles.css','leaflet-picture-in-picture/global']) {
			accessSync(new URL(import.meta.resolve(specifier)));
		}
	`], {cwd:consumer});
} finally {
	await rm(consumer, {recursive:true, force:true});
}

// Allowlist the public release contents. The same files serve the Pages demo.
const files = {};
for (const file of [...common, 'index.html', 'demo/demo.css', 'demo/demo.js']) {
	files[name + '/' + file] = await readFile(file);
}
for (const [, path] of (await read('index.html')).matchAll(/(?:src|href)="\.\/([^"]+)"/g)) {
	assert.ok(files[name + '/' + path], 'Missing demo asset: ' + path);
}
const archive = zipSync(files, {level: 9});
const extracted = unzipSync(archive);
for (const [file, bytes] of Object.entries(files)) {
	assert.ok(bytes.equals(extracted[file]), file);
}
await writeFile('release/' + base + '.zip', archive);
const hashes = [];
for (const ext of ['.zip', '.tgz']) {
	const file = base + ext;
	hashes.push(createHash('sha256').update(await readFile('release/' + file)).digest('hex') + '  ' + file);
}
await writeFile('release/SHA256SUMS', hashes.join('\n') + '\n');
console.log('Verified release files for ' + base);
