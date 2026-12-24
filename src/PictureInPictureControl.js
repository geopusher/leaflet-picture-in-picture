import {Control, DomEvent, KeyboardHandler} from 'leaflet';

function icon(path) {
	return `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
		<rect x="1" y="2" width="16" height="14" rx="2"/>
		<path d="${path}"/><rect x="9" y="9" width="6" height="5" fill="currentColor"/>
	</svg>`;
}

function prepareDocument(source, doc, copyStyles) {
	doc.title = source.title;
	doc.documentElement.lang = source.documentElement.lang;
	doc.documentElement.dir = source.documentElement.dir;
	doc.documentElement.classList.add('leaflet-pip-document');
	if (!copyStyles) { return; }
	for (const node of source.querySelectorAll('style, link[rel~="stylesheet"]')) {
		if (node.disabled || node.sheet?.disabled) { continue; }
		const copy = doc.importNode(node, true);
		if (node.nonce) { copy.nonce = node.nonce; }
		if (node.href) { copy.href = node.href; }
		doc.head.append(copy);
	}
}

// Leaflet beta 6 listens for keyboard navigation on the opener document.
// Use public bindings only when focus is on the map itself in the other document.
function navigate(map, e) {
	if (e.target !== map.getContainer() || !map.keyboard?.enabled() ||
		e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) { return; }
	const keys = KeyboardHandler.keys;
	const delta = (a, b) => Number(keys[a].includes(e.key)) - Number(keys[b].includes(e.key));
	const x = delta('right', 'left'), y = delta('down', 'up'), z = delta('zoomIn', 'zoomOut');
	const step = e.shiftKey ? 3 : 1;
	if (x || y) {
		const d = step * map.options.keyboardPanDelta;
		map.panBy([x * d, y * d], {originalEvent: e});
	} else if (z) {
		map.setZoom(map.getZoom() + z * step * map.options.zoomDelta, {originalEvent: e});
	} else { return; }
	DomEvent.stop(e);
}

export class PictureInPictureControl extends Control {
	static defaultOptions = {
		position: 'topleft',
		enterTitle: 'Enter picture-in-picture',
		exitTitle: 'Exit picture-in-picture',
		enterText: icon('M4 5l4 4M4 9h4V5'),
		exitText: icon('M8 9L4 5M4 9V5h4'),
		copyStyles: true,
		disallowReturnToOpener: false,
		preferInitialWindowPlacement: false
	};

	static isSupported(win = window) {
		return win.isSecureContext && win === win.top &&
			typeof win.documentPictureInPicture?.requestWindow === 'function';
	}

	onAdd(map) {
		const doc = map.getContainer().ownerDocument;
		const bar = doc.createElement('div');
		bar.className = 'leaflet-bar leaflet-control-pip';
		this._source = doc;
		if (!PictureInPictureControl.isSupported(doc.defaultView)) {
			bar.hidden = true;
			return bar;
		}
		const button = this._button = doc.createElement('button');
		button.type = 'button';
		button.setAttribute('role', 'button');
		DomEvent.disableClickPropagation(bar);
		button.onclick = (event) => {
			DomEvent.stop(event);
			this.toggle().catch(() => {}); // reported through pictureinpictureerror
		};
		bar.append(button);
		this._update();
		return bar;
	}

	onRemove() {
		this.exit();
		if (this._button) { this._button.onclick = null; }
		this._button = this._source = null;
	}

	_update() {
		if (!this._button) { return; }
		const active = this.isPictureInPicture(), b = this._button;
		b.title = this._map.translate(active ? this.options.exitTitle : this.options.enterTitle);
		b.setAttribute('aria-label', b.title);
		b.innerHTML = active ? this.options.exitText : this.options.enterText;
		b.disabled = !!this._pending;
	}

	getWindow() { return this._session?.win ?? null; }

	isPictureInPicture() { return !!this._session; }

	async toggle() {
		return this._session ? this.exit() : this.enter();
	}

	async enter() {
		if (this._session || this._pending) { return this; }
		const map = this._map, doc = this._source;
		if (!map) { throw new Error('Add the control to a map first.'); }
		const token = this._pending = {};
		let win;
		try {
			const root = map.getContainer();
			const {container = root, width, height, disallowReturnToOpener, preferInitialWindowPlacement} = this.options;
			if (!this._button) { throw new Error('Document Picture-in-Picture is unavailable.'); }
			if (!container.contains(root) || container === doc.body || container === doc.documentElement) {
				throw new Error('Choose the map or a containing element inside the page body.');
			}
			if ((width !== undefined || height !== undefined) &&
				![width, height].every(n => Number.isSafeInteger(n) && n > 0)) {
				throw new RangeError('Provide both width and height as positive integers.');
			}
			this._update();
			win = await doc.defaultView.documentPictureInPicture.requestWindow({
				width, height, disallowReturnToOpener, preferInitialWindowPlacement
			});
			if (this._pending !== token) { win.close(); return this; }
			if (win.closed || !container.isConnected || container.ownerDocument !== doc ||
				!container.contains(root)) {
				throw new Error('The map or window is no longer available.');
			}
			prepareDocument(doc, win.document, this.options.copyStyles);
			const anchor = doc.createComment('leaflet-picture-in-picture');

			const session = this._session = {
				win, container, anchor, parent: container.parentNode, next: container.nextSibling,
				close: () => { if (this._session === session) { this._restore(false); } },
				key: e => navigate(map, e),
				observer: new win.ResizeObserver(() => {
					if (this._session === session) { map.invalidateSize({animate: false, debounceMoveend: true}); }
				})
			};
			win.addEventListener('pagehide', session.close, {once: true});
			win.document.addEventListener('keydown', session.key);
			container.replaceWith(anchor);
			win.document.body.append(container);
			session.observer.observe(root);
			this._pending = null;
			this._update();
			map.invalidateSize({animate: false});
			if (this._session !== session) { return this; }
			this._button.focus({preventScroll: true});
		} catch (error) {
			if (this._pending !== token && (!win || this.getWindow() !== win)) { win?.close(); return this; }
			this._pending = null;
			if (this._session) { this._restore(true); } else { win?.close(); }
			this._update();
			map.fire('pictureinpictureerror', {error});
			throw error;
		}
		map.fire('enterpictureinpicture', {window: win});
		return this;
	}

	exit() {
		this._pending = null;
		if (this._session) { this._restore(true); } else { this._update(); }
		return this;
	}

	_restore(close) {
		const {win, container, anchor, parent, next, observer, key, close: onHide} = this._session;
		this._session = null;
		observer.disconnect();
		win.removeEventListener('pagehide', onHide);
		win.document.removeEventListener('keydown', key);
		if (anchor.parentNode) {
			anchor.replaceWith(container);
		} else {
			parent.insertBefore(container, next?.parentNode === parent ? next : null);
		}
		if (close) { win.close(); }
		this._update();
		this._map.invalidateSize({animate: false});
		if (this._button?.isConnected && (close || this._source.activeElement === this._source.body)) {
			this._button.focus({preventScroll: true});
		}
		this._map.fire('exitpictureinpicture');
	}
}
