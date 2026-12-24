import {LeafletMap, CircleMarker} from 'leaflet';
import {PictureInPictureControl} from 'leaflet-picture-in-picture';

const map = new LeafletMap('map').setView([50.45, 30.52], 5);
new CircleMarker([50.45, 30.52]).addTo(map).bindPopup('Kyiv');
const pip = new PictureInPictureControl().addTo(map);
