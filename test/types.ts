import {LeafletMap} from 'leaflet';
import {PictureInPictureControl} from 'leaflet-picture-in-picture';
const map = new LeafletMap('map');
const control = new PictureInPictureControl({position: 'topright', copyStyles: false, width: 400, height: 300}).addTo(map);
const win: Window | null = control.getWindow();
map.on('enterpictureinpicture', e => e.window.document.title);
map.on('pictureinpictureerror', e => console.error(e.error));
