# leaflet-picture-in-picture

Add a Picture-in-Picture (PiP) control to a [Leaflet](https://leafletjs.com/) map. The map stays visible in a floating window while you switch tabs. When you bring it back, it keeps its view, layers and controls.

[Download](#download) · [Demo](https://geopusher.github.io/leaflet-picture-in-picture/) · [Plain HTML](#plain-html) · [Native ES modules](#native-es-modules) · [npm](#npm) · [Usage](#usage) · [API](#api)

## Requirements

- **Leaflet 2** and its stylesheet. Tested with Leaflet 2.0.0-beta.6. Leaflet 1.x is unsupported.
- A browser with the [Document Picture-in-Picture API](https://developer.mozilla.org/en-US/docs/Web/API/Document_Picture-in-Picture_API). Open the page directly over HTTPS or on localhost. The control stays hidden when the API is unavailable.

## Download

On the project’s GitHub page, open **Releases** and choose the latest release. Under **Assets**, download `leaflet-picture-in-picture-VERSION.zip` and extract it. The `dist/` folder contains the browser scripts, JavaScript source maps and CSS. You can use these files directly without installing npm.

GitHub’s automatic **Source code (zip)** download contains the editable project. To generate `dist/` from that download, follow [Development](#development).

## Installation

Choose one method. If your page already uses `L` to create a Leaflet 2 map, use plain HTML.

### Plain HTML

No npm or command line is needed. Download and extract the [latest release](https://github.com/geopusher/leaflet-picture-in-picture/releases/latest), then copy the `dist/` folder from the extracted archive into the same directory as your HTML page. This example uses `dist/leaflet-picture-in-picture.css` and `dist/leaflet-picture-in-picture-global.js`.

Add these tags to the page’s `<head>`, before your own map script. If you already load Leaflet 2’s global script and CSS, keep them and add only the two plugin tags. Adjust the local paths if you put the files in another folder.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@2.0.0-beta.6/dist/leaflet.css">
<link rel="stylesheet" href="./dist/leaflet-picture-in-picture.css">

<script src="https://cdn.jsdelivr.net/npm/leaflet@2.0.0-beta.6/dist/leaflet-global.js"></script>
<script src="./dist/leaflet-picture-in-picture-global.js"></script>
```

In your existing map script, add this line **after you create the map**. Replace `map` with your map variable if it has a different name.

```js
const pip = new L.PictureInPictureControl().addTo(map);
```

The control is ready to use. The [demo script](./demo/demo.js) shows a complete example.

### Native ES modules

Use this option if you write `import` statements in the browser without a bundler. Copy the built `dist/` folder next to your HTML page. Use Leaflet’s module build (`leaflet.js`) and the plugin’s module build (`leaflet-picture-in-picture.js`) together. Leave out both `-global.js` scripts.

Add the stylesheets and import map to the page’s `<head>`, before any module that imports Leaflet. The import map lets the browser resolve `leaflet` to the same module for both your application and the plugin. If your page already has an import map, merge these entries into it.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@2.0.0-beta.6/dist/leaflet.css">
<link rel="stylesheet" href="./dist/leaflet-picture-in-picture.css">

<script type="importmap">
{
  "imports": {
    "leaflet": "https://cdn.jsdelivr.net/npm/leaflet@2.0.0-beta.6/dist/leaflet.js",
    "leaflet-picture-in-picture": "./dist/leaflet-picture-in-picture.js"
  }
}
</script>
<script type="module" src="./map.js"></script>
```

In `map.js`, add the control to your existing map. If you are starting from scratch, put `<div id="map"></div>` in the page body and give it a height in your stylesheet, for example `#map { height: 400px; }`. This example draws a marker without requiring a tile service.

```js
import {LeafletMap, CircleMarker} from 'leaflet';
import {PictureInPictureControl} from 'leaflet-picture-in-picture';

const map = new LeafletMap('map').setView([50.45, 30.52], 5);
new CircleMarker([50.45, 30.52]).addTo(map).bindPopup('Kyiv');
const pip = new PictureInPictureControl().addTo(map);
```

Serve the page over HTTPS or localhost. If your Content Security Policy restricts inline scripts, authorize the inline import map with a matching nonce or hash.

### npm

For a bundler that supports CSS imports, download the release’s `.tgz` asset into your application folder. Replace `VERSION` with the release number and run this command there.

```sh
npm install "leaflet@^2.0.0-beta.1" ./leaflet-picture-in-picture-VERSION.tgz
```

Import the plugin and its styles where you create your map. Keep your existing Leaflet setup if you already have one.

```js
import {LeafletMap} from 'leaflet';
import 'leaflet/styles.css';
import 'leaflet-picture-in-picture/styles.css';
import {PictureInPictureControl} from 'leaflet-picture-in-picture';

const map = new LeafletMap('map').setView([48.5, 31.2], 5);
const pip = new PictureInPictureControl().addTo(map);
```

This example expects an element with `id="map"` and a height set in CSS. Add your preferred layers. Use only one copy of Leaflet on the page.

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
- Leaflet beta 6 listens on the original document for keyboard navigation. A PiP-only listener uses `KeyboardHandler.keys` when the map itself has focus.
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
