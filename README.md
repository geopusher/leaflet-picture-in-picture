# leaflet-picture-in-picture

[![npm version](https://img.shields.io/npm/v/leaflet-picture-in-picture)](https://www.npmjs.com/package/leaflet-picture-in-picture)
[![CI status on main](https://github.com/geopusher/leaflet-picture-in-picture/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/geopusher/leaflet-picture-in-picture/actions/workflows/ci.yml)

Add a [Picture-in-Picture](https://developer.mozilla.org/en-US/docs/Web/API/Document_Picture-in-Picture_API) (PiP) control to a [Leaflet](https://leafletjs.com/) map. The map stays visible in a floating window while you switch tabs. When you bring it back, it keeps its view, layers and controls.

[Demo](https://geopusher.github.io/leaflet-picture-in-picture/) · [Installation](#installation) · [Usage](#usage) · [API](#api) · [Troubleshooting](#troubleshooting)

## Requirements

- Leaflet v2 and its stylesheet. Tested with Leaflet 2.0.0-beta.6. Leaflet 1.x is unsupported.
- A browser with [support for the Document Picture-in-Picture API](https://caniuse.com/wf-document-picture-in-picture). Open the page directly over HTTPS or on localhost. The control stays hidden when the API is unavailable.

## Installation

The examples assume you have a Leaflet v2 map called `map`. Choose the setup that matches how you load Leaflet.

### Plain HTML

If you use the global `L` object, add these tags to your page’s `<head>` before your map script. If you already load Leaflet v2 and its CSS, add only the two plugin tags.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@2.0.0-beta.6/dist/leaflet.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet-picture-in-picture@0.2.3/dist/leaflet-picture-in-picture.css">

<script src="https://cdn.jsdelivr.net/npm/leaflet@2.0.0-beta.6/dist/leaflet-global.js"></script>
<script src="https://cdn.jsdelivr.net/npm/leaflet-picture-in-picture@0.2.3/dist/leaflet-picture-in-picture-global.js"></script>
```

After creating the map, add the control.

```js
const pip = new L.PictureInPictureControl().addTo(map);
```

See the [demo script](https://github.com/geopusher/leaflet-picture-in-picture/blob/main/demo/demo.js) for a complete example.

### npm

If you already use Leaflet v2 with a bundler, install the plugin in your project.

```sh
npm install leaflet-picture-in-picture
```

If you also need Leaflet, run `npm install leaflet@2.0.0-beta.6 leaflet-picture-in-picture` instead.

With a bundler that supports CSS imports, use the following in your map module. Skip the first import if you already load Leaflet’s CSS.

```js
import 'leaflet/styles.css';
import 'leaflet-picture-in-picture/styles.css';
import {PictureInPictureControl} from 'leaflet-picture-in-picture';

// After creating the map
const pip = new PictureInPictureControl().addTo(map);
```

### Native ES modules

For browser imports without a bundler, use the two stylesheet links from [Plain HTML](#plain-html). Replace both global scripts with this import map before your first module. If you already have an import map, merge these entries into it so your application and the plugin share one copy of Leaflet.

```html
<script type="importmap">
{
  "imports": {
    "leaflet": "https://cdn.jsdelivr.net/npm/leaflet@2.0.0-beta.6/dist/leaflet.js",
    "leaflet-picture-in-picture": "https://cdn.jsdelivr.net/npm/leaflet-picture-in-picture@0.2.3/dist/leaflet-picture-in-picture.js"
  }
}
</script>
```

In your map module, import Leaflet from `'leaflet'` and add the control.

```js
import {PictureInPictureControl} from 'leaflet-picture-in-picture';

// After creating the map
const pip = new PictureInPictureControl().addTo(map);
```

If your Content Security Policy restricts inline scripts, authorize the import map with a nonce or hash.

### Self-hosting

Download `leaflet-picture-in-picture-VERSION.zip` under **Assets** in the [latest GitHub release](https://github.com/geopusher/leaflet-picture-in-picture/releases/latest). Extract it and copy `dist/` next to your HTML page. In either browser example, replace the plugin URLs with `./dist/leaflet-picture-in-picture.css` and either `./dist/leaflet-picture-in-picture-global.js` (plain HTML) or `./dist/leaflet-picture-in-picture.js` (ES modules).

GitHub’s **Source code (zip)** archive requires a [build](#development).

## Usage

Activate the PiP control on the map, then switch tabs. Use the same control in the floating window or close the window to return the map to the page.

For a separate button on your page, give the button the ID `toggle-pip` and add the following to your map script. This example uses the plain HTML setup. With either module setup, omit `L.` from the class name.

```js
const button = document.getElementById('toggle-pip');
button.hidden = !L.PictureInPictureControl.isSupported();
button.addEventListener('click', () => {
    pip.toggle().catch(error => console.error(error));
});
```

## API

Use `L.PictureInPictureControl` with script tags or `PictureInPictureControl` with ES modules. Both extend [Leaflet’s Control class](https://leafletjs.com/reference.html#control). TypeScript declarations are included.

### Options

Pass an optional object to the constructor, for example `new L.PictureInPictureControl({position: 'topright', width: 480, height: 340})`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `position` | `string` | `'topleft'` | Corner of the map where the control appears. |
| `container` | `HTMLElement` | `map.getContainer()` | Map element or a wrapper that contains it. |
| `enterTitle` | `string` | `'Enter picture-in-picture'` | Accessible name and tooltip for opening PiP. |
| `exitTitle` | `string` | `'Exit picture-in-picture'` | Accessible name and tooltip for leaving PiP. |
| `enterText` | `string` | Inline SVG | Button HTML when the map is on the page. |
| `exitText` | `string` | Inline SVG | Button HTML when the map is in PiP. |
| `copyStyles` | `boolean` | `true` | Copy enabled stylesheets into PiP on entry. |
| `width` | `number` | Browser-defined | Requested initial width in CSS pixels. |
| `height` | `number` | Browser-defined | Requested initial height in CSS pixels. |
| `disallowReturnToOpener` | `boolean` | `false` | Ask the browser to omit its return button. |
| `preferInitialWindowPlacement` | `boolean` | `false` | Ask the browser to use its initial window placement instead of the remembered placement. |

Set `width` and `height` together as positive integers or omit both. The browser may adjust the requested size. Only pass trusted HTML to `enterText` and `exitText`.

The plugin passes each label to Leaflet’s `map.translate()`. It includes English defaults only. Set `enterTitle` and `exitTitle` directly or supply translations through the map’s `translate` option. If no translation is available, the original label is used.

### Methods

| Method | Behavior |
| --- | --- |
| `PictureInPictureControl.isSupported()` | Checks browser support and page context. The browser can still deny a request. |
| `pip.enter()` | Opens PiP from a user action. Repeated calls while opening are ignored. |
| `pip.toggle()` | Opens PiP or returns the map to the page. Call from a user action. |
| `pip.exit()` | Cancels a pending request or restores the map immediately. Returns the control. |
| `pip.isPictureInPicture()` | Returns whether the map is in PiP. |
| `pip.getWindow()` | Returns the PiP window or `null`. |

`enter()` and `toggle()` return promises that resolve to the control or reject if entry fails. Removing the control also exits PiP.

### Map events

Listen on the map with `map.on(...)`.

| Event | When it fires | Additional data |
| --- | --- | --- |
| `enterpictureinpicture` | The map has moved into PiP. | `event.window` |
| `exitpictureinpicture` | The map has returned to the page. | — |
| `pictureinpictureerror` | An attempt to enter PiP failed. | `event.error` |

## Layout and styles

The plugin leaves a DOM comment at the original insertion point. The page can reflow. To reserve space, give a parent wrapper its own dimensions and move just the map. To offer a return button on the page, call `pip.exit()` from it. The demo uses a single external toggle for both directions.

The plugin adds `leaflet-pip-document` to the PiP window’s `<html>` element. Use it to customize the map in that window. For example, if the map has rounded corners on the page, give it square corners in PiP.

```css
html.leaflet-pip-document #map {
    border-radius: 0;
}
```

When the map is a direct child of the PiP document’s `<body>`, the plugin gives it a default height of `100%`. Scope page-specific heights to a parent that stays on the page, as the demo does with `main > #map`. If you move a wrapper into PiP, size the map inside it yourself.

The plugin stylesheet hides Leaflet's built-in `.leaflet-control-fullscreen` in the PiP document. The PiP button remains available in fullscreen. The plugin does not listen for fullscreen events or switch modes on behalf of another control. To show the fullscreen control in PiP, override the default with `html.leaflet-pip-document .leaflet-control-fullscreen { display: block; }`. The browser may reject a native fullscreen request there.

### Copying styles and CSP

By default the plugin copies enabled stylesheet links and style elements once, preserving link attributes and nonces. Stylesheet loads can finish after the entry event. Ancestor selectors, inherited variables, constructed stylesheets, dynamic changes and shadow trees may need separate handling. The page's content security policy still applies. The plugin generates no inline CSS. If your bundler injects styles, extract them to external files for a restrictive policy.

Set `copyStyles: false` to skip **all** copying, including Leaflet and plugin CSS. Supply the styles you want in the entry handler. For example, with Leaflet CSS at the site root and plugin CSS in the dist folder:

```js
map.on('enterpictureinpicture', ({window: win}) => {
	for (const path of ['/leaflet.css', '/dist/leaflet-picture-in-picture.css']) {
		const link = win.document.createElement('link');
		link.rel = 'stylesheet';
		link.href = new URL(path, document.baseURI).href;
		win.document.head.append(link);
	}
});
```

## Troubleshooting

### The PiP control is missing

Check [browser support](#requirements) and open the page outside any iframe. If the console says `L.PictureInPictureControl is not a constructor`, check the plugin script path and confirm it loads after Leaflet’s global script and before your map script.

### Map tiles or other resources fail to load in PiP

If a layer, marker image or overlay loads on the page but disappears in PiP, inspect the failed request in the PiP window’s Network panel. Compare its URL, response and request headers with the same resource on the original page. Check whether your provider requires an HTTP `Referer` header.

The [Document Picture-in-Picture draft](https://wicg.github.io/document-picture-in-picture/) specifies an `about:blank` document that uses the opening page’s base URL. In Chromium tests, some image requests from this document omitted the referrer. Moving an image into PiP could trigger a new request even after it had loaded on the page. Setting Leaflet’s `referrerPolicy` to `'origin'` did not restore the header in those tests.

For example, the [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/) requires a valid referrer for web traffic. This can cause the demo’s basemap to show access-denied tiles in PiP. The plugin leaves resource requests and referrer policies unchanged.

## Integration notes

- The browser allows one Document PiP window per tab.
- Leaflet v2 beta 6 listens on the original document for keyboard navigation. A PiP-only listener uses `KeyboardHandler.keys` when the map itself has focus.
- Keep the original parent mounted until return. Exit before replacing a component tree. An alternative container moves all its children.

## Development

To run the demo from source, use Node.js 22.12 or later, npm and Python 3. From the repository root, install the dependencies, build the distribution files and start a local server.

```sh
npm ci
npm run build
python -m http.server 8000 --bind 127.0.0.1
```

Open [the local demo](http://127.0.0.1:8000/) in a supporting browser. The demo loads Leaflet from jsDelivr and tiles from OpenStreetMap.

To run the tests, use a second terminal in the repository root.

```sh
npx playwright install chromium
npm test
```

Set `CHROMIUM_PATH` to use an existing compatible Chromium binary. The tests use a loopback server and local Leaflet files, with no live basemap requests. They require native Document PiP in the browser. The denial and pending-request cases use test doubles.

The build minifies both JavaScript formats and the stylesheet, and generates JavaScript source maps in `dist/`. Edit the source in `src/`. Run `npm run verify` for the same checks as CI, including installing the packaged plugin in a temporary project. The resulting ZIP, npm tarball and checksums are in `release/`. Git ignores both output directories.

## Acknowledgements

[ChatGPT](https://chatgpt.com/) by OpenAI assisted with research, implementation, testing and documentation.

[Leaflet plugin guide](https://github.com/Leaflet/Leaflet/blob/main/PLUGIN-GUIDE.md) · [MIT license](./LICENSE) · Author: geopusher
