import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {transform} from 'lightningcss';
import {rollup} from 'rollup';
import {minify} from 'terser';

async function build(input, output) {
	const bundle = await rollup({input, external: ['leaflet']});
	try {
		await bundle.write({
			...output,
			sourcemap: true,
			plugins: [{
				name: 'minify',
				async renderChunk(code, chunk, options) {
					const result = await minify(code, {
						module: options.format === 'es',
						keep_classnames: true,
						sourceMap: {asObject: true}
					});
					return {code: result.code, map: result.map};
				}
			}]
		});
	} finally {
		await bundle.close();
	}
}

await mkdir('dist', {recursive: true});
await build('src/PictureInPictureControl.js', {
	file: 'dist/leaflet-picture-in-picture.js',
	format: 'es'
});
await build('build/global.js', {
	file: 'dist/leaflet-picture-in-picture-global.js',
	format: 'iife',
	globals: {leaflet: 'L'}
});

const filename = 'src/leaflet-picture-in-picture.css';
const css = transform({filename, code: await readFile(filename), minify: true});
await writeFile('dist/leaflet-picture-in-picture.css', css.code);
