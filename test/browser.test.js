import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {chromium} from 'playwright';

const server = createServer(async (req, res) => {
	const files = {
		'/': 'index.html',
		'/module': 'test/module.html',
		'/test/module.js': 'test/module.js',
		'/fixture': 'test/fixture.html',
		'/test/fixture.js': 'test/fixture.js',
		'/test/fixture.css': 'test/fixture.css',
		'/leaflet.css': 'node_modules/leaflet/dist/leaflet.css',
		'/demo/demo.js': 'demo/demo.js',
		'/demo/demo.css': 'demo/demo.css',
		'/dist/leaflet-picture-in-picture.css': 'dist/leaflet-picture-in-picture.css',
		'/dist/leaflet-picture-in-picture.js': 'dist/leaflet-picture-in-picture.js',
		'/leaflet.js': 'node_modules/leaflet/dist/leaflet.js',
		'/dist/leaflet-picture-in-picture-global.js': 'dist/leaflet-picture-in-picture-global.js',
		'/leaflet-global.js': 'node_modules/leaflet/dist/leaflet-global.js'
	};
	if (!Object.hasOwn(files, req.url)) { res.writeHead(404); res.end(); return; }
	if (req.url === '/module') {
		res.writeHead(200, {'Content-Type':'text/html'});
		res.end(await readFile(files[req.url]));
		return;
	}
	if (req.url === '/demo/demo.js') {
		const js = (await readFile('demo/demo.js', 'utf8'))
			.replace('https://tile.openstreetmap.org/', '/tiles/');
		res.writeHead(200, {'Content-Type':'text/javascript'});
		res.end(js);
		return;
	}
	if (req.url === '/' || req.url === '/fixture') {
		res.writeHead(200, {
			'Content-Type':'text/html',
			'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'none'; img-src 'self' data:"
		});
		res.end((await readFile(files[req.url], 'utf8')).replaceAll('https://cdn.jsdelivr.net/npm/leaflet@2.0.0-beta.6/dist/', '/'));
		return;
	}
	res.writeHead(200, {'Content-Type':req.url.endsWith('.css') ? 'text/css' : 'text/javascript'});
	res.end(await readFile(files[req.url]));
});
let browser;
before(async () => {
	await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
	browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
});
after(() => { server.close(); return browser?.close(); });

async function fixture(t, unsupported = false, path = '/fixture') {
	const context = await browser.newContext();
	t.after(() => context.close());
	context.setDefaultTimeout(5000);
	const page = await context.newPage();
	const errors = [];
	context.on('weberror', e => errors.push(e.error()));
	context.on('console', msg => {
		if (/violates.*content security policy/i.test(msg.text())) { errors.push(msg.text()); }
	});
	t.after(() => assert.deepEqual(errors, []));
	if (unsupported) { await page.addInitScript(() => Object.defineProperty(window, "documentPictureInPicture", {value:undefined})); }
	await page.goto('http://127.0.0.1:' + server.address().port + path);
	await page.locator('.leaflet-control-pip').waitFor({state: 'attached'});
	return page;
}

test('native PiP moves the same map, supports input and restores it three ways', async t => {
	const page = await fixture(t);
	assert.ok(await page.evaluate(() => !!window.documentPictureInPicture));
	await page.evaluate(() => {
		window.events = [];
		map.on('enterpictureinpicture exitpictureinpicture', e => events.push(e.type));
	});
	for (const how of ['control','opener','window']) {
		const popup = page.context().waitForEvent('page');
		await page.locator('.leaflet-control-pip button').press('Enter');
		const pip = await popup;
		await pip.locator('html.leaflet-pip-document #map').waitFor();
		assert.ok(await page.evaluate(() => pip.getWindow().document.querySelector('#map') === original));
		assert.equal(await page.locator('.leaflet-pip-placeholder').count(), 0);
		assert.ok(await page.evaluate(() => Array.from(document.querySelector('main').childNodes)
			.some(n => n.nodeType === Node.COMMENT_NODE && n.data === 'leaflet-picture-in-picture')));
		if (how === 'control') {
			await pip.locator('#map').focus();
			await page.evaluate(() => { window.moves = 0; map.on('moveend', () => window.moves++); });
			await pip.keyboard.press('+');
			await page.waitForFunction(() => map.getZoom() === 5 && window.moves > 0);
			await page.evaluate(() => { window.moves = 0; });
			await pip.keyboard.press('ArrowRight');
			await page.waitForFunction(() => map.getCenter().lng > 0 && window.moves > 0);
			const lng = await page.evaluate(() => map.getCenter().lng);
			await pip.mouse.move(160,160);
			await pip.mouse.down();
			await pip.mouse.move(230,160,{steps:10});
			await pip.mouse.up();
			await page.waitForFunction(x => map.getCenter().lng < x, lng);
			await pip.locator('.leaflet-control-pip button').click();
		} else if (how === 'opener') {
			await page.locator('#toggle').click();
		} else {
			await pip.evaluate(() => window.close()).catch(() => {});
		}
		await page.locator('main > #map + footer').waitFor();
		assert.ok(await page.evaluate(() => !Array.from(document.querySelector('main').childNodes)
			.some(n => n.nodeType === Node.COMMENT_NODE && n.data === 'leaflet-picture-in-picture')));
		assert.ok(await page.evaluate(() => original === document.querySelector('#map') &&
			!pip.getWindow() && map.getSize().x === original.clientWidth));
	}
	assert.deepEqual(await page.evaluate(() => events), Array(3).fill(['enterpictureinpicture','exitpictureinpicture']).flat());
});

test('denial and removal during a pending request leave the map in place', async t => {
	const page = await fixture(t);
	assert.ok(await page.evaluate(async () => {
		let reported, closed = false, finish;
		map.on('pictureinpictureerror', e => { reported = e.error; });
		documentPictureInPicture.requestWindow = async () => { throw new Error('denied'); };
		try { await pip.enter(); } catch (e) { if (reported !== e) { return false; } }
		documentPictureInPicture.requestWindow = () => new Promise(resolve => { finish = resolve; });
		const opening = pip.enter();
		pip.remove();
		finish({close() { closed = true; }});
		await opening;
		return reported?.message === 'denied' && closed && original.isConnected && !pip.getWindow();
	}));
});

test('unsupported contexts hide the control and the global build loads independently', async t => {
	const page = await fixture(t, true);
	assert.equal(await page.locator('.leaflet-control-pip').isVisible(), false);
	assert.ok(await page.locator('#toggle').isDisabled());
	const other = await page.context().newPage();
	await other.goto(new URL('/empty', page.url()).href);
	await other.addScriptTag({url:new URL('/leaflet-global.js', page.url()).href});
	await other.addScriptTag({url:new URL('/dist/leaflet-picture-in-picture-global.js', page.url()).href});
	assert.ok(await other.evaluate(() => new L.PictureInPictureControl() instanceof L.Control));
});

test('wrapper, resizing and removal', async t => {
	const page = await fixture(t);
	await page.evaluate(() => {
		const wrapper = document.createElement('section');
		original.replaceWith(wrapper);
		wrapper.append(original);
		pip.options.container = wrapper;
	});
	const opening = page.context().waitForEvent('page');
	await page.locator('#toggle').click();
	const win = await opening;
	await win.locator('body > section #map').waitFor();
	await win.locator('#map').evaluate(node => { node.style.height = '240px'; });
	await page.waitForFunction(() => map.getSize().y === 240);
	await page.evaluate(() => pip.remove());
	assert.ok(await page.locator('section #map').isVisible());
	assert.equal(await page.locator('.leaflet-pip-placeholder').count(), 0);
});

test('PiP stays available in fullscreen and CSS hides fullscreen only in PiP', async t => {
	const page = await fixture(t);
	await page.locator('.leaflet-control-fullscreen a').click();
	await page.waitForFunction(() => document.fullscreenElement === original);
	const button = page.locator('.leaflet-control-pip button');
	assert.ok(await button.isEnabled());
	assert.ok(await page.locator('#toggle').isEnabled());
	const opening = page.context().waitForEvent('page');
	await button.click();
	const win = await opening;
	await win.locator('#map .leaflet-control-fullscreen a').waitFor({state: 'attached'});
	await win.locator('.leaflet-control-fullscreen').waitFor({state: 'hidden'});
	assert.ok(await win.evaluate(() => getComputedStyle(document.querySelector('.leaflet-control-fullscreen')).display === 'none'));
	await win.locator('.leaflet-control-pip button').click();
	await page.locator('#map').waitFor();
	await page.locator('.leaflet-control-fullscreen a').waitFor({state: 'visible'});
});

test('copyStyles false leaves stylesheet loading to the author', async t => {
	const page = await fixture(t);
	await page.evaluate(() => { pip.options.copyStyles = false; });
	const opening = page.context().waitForEvent('page');
	await page.locator('#toggle').click();
	const win = await opening;
	await win.locator('#map').waitFor({state: 'attached'});
	assert.equal(await win.locator('head style, head link[rel=stylesheet]').count(), 0);
	await win.addStyleTag({url:new URL('/dist/leaflet-picture-in-picture.css', page.url()).href});
	await win.locator('.leaflet-control-fullscreen').waitFor({state:'hidden'});
	await page.locator('#toggle').click();
	await page.locator('main > #map + footer').waitFor();
});

test('strict CSP allows external styles without plugin inline styles', async t => {
	const page = await fixture(t);
	const opening = page.context().waitForEvent('page');
	await page.locator('#toggle').click();
	const win = await opening;
	await win.waitForFunction(() => document.styleSheets.length === 3);
	assert.equal(await win.locator('style, .leaflet-control-pip[style], .leaflet-control-pip button[style]').count(), 0);
	assert.ok(await win.evaluate(() => getComputedStyle(document.querySelector('.leaflet-control-pip button')).display === 'grid'
		&& document.querySelector('#map').clientHeight === innerHeight));
	await page.locator('#toggle').click();
	await page.locator('.leaflet-control-fullscreen a').waitFor();
});

test('demo fills PiP without scrolling and restores the page layout and status', async t => {
	const page = await fixture(t, false, '/');
	const radius = () => page.locator('#map').evaluate(map => getComputedStyle(map).borderRadius);
	assert.equal(await radius(), '14px');
	const status = page.getByRole('status').filter({has: page.locator('#status')});
	assert.equal(await status.innerText(), 'Status: Map on page');
	const opening = page.context().waitForEvent('page');
	await page.locator('#toggle').click();
	const win = await opening;
	await win.locator('#map').waitFor();
	await win.waitForFunction(() => document.styleSheets.length === 3);
	const layout = await win.locator('#map').evaluate(map => {
		const root = document.scrollingElement;
		const rect = map.getBoundingClientRect();
		return {
			radius: getComputedStyle(map).borderRadius,
			fillsWindow: rect.top === 0 && rect.left === 0 && rect.width === innerWidth && rect.height === innerHeight,
			overflowX: root.scrollWidth - root.clientWidth,
			overflowY: root.scrollHeight - root.clientHeight
		};
	});
	assert.deepEqual(layout, {radius: '0px', fillsWindow: true, overflowX: 0, overflowY: 0});
	assert.equal(await status.innerText(), 'Status: Map in picture-in-picture');
	await page.locator('#toggle').click();
	await page.locator('#map').waitFor();
	assert.equal(await radius(), '14px');
	assert.equal(await status.innerText(), 'Status: Map on page');
});

test('native import map shares one Leaflet module and moves the map without global L', async t => {
	const page = await fixture(t, false, '/module');
	assert.ok(await page.evaluate(async () => {
		const {Control} = await import('leaflet');
		const {PictureInPictureControl} = await import('leaflet-picture-in-picture');
		return !('L' in window) && PictureInPictureControl.prototype instanceof Control;
	}));
	const opening = page.context().waitForEvent('page');
	await page.locator('.leaflet-control-pip button').click();
	const win = await opening;
	await win.locator('#map svg path.leaflet-interactive').waitFor();
	await win.locator('.leaflet-control-pip button').click();
	await page.locator('main > #map svg path.leaflet-interactive').waitFor();
});
