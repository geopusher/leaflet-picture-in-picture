const {LeafletMap, TileLayer, Marker, FullscreenControl, PictureInPictureControl} = window.L;

const map = new LeafletMap('map').setView([48.5, 31.2], 5);
new TileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
	maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
}).addTo(map);
new Marker([50.45, 30.52], {draggable: true, alt: 'Draggable marker, initially in Kyiv'})
	.addTo(map).bindPopup('This draggable marker keeps its position when you switch windows.');
const pip = new PictureInPictureControl({width:480, height:340}).addTo(map);
new FullscreenControl().addTo(map);
const toggle = document.querySelector('#toggle');
const status = document.querySelector('#status');
const supported = PictureInPictureControl.isSupported();
toggle.disabled = !supported;
status.textContent = supported ? 'Map on page' : 'Document PiP unavailable. Try desktop Chrome or Edge on HTTPS or localhost.';
toggle.onclick = () => pip.toggle().catch(() => {});
map.on('enterpictureinpicture exitpictureinpicture', () => {
	const open = pip.isPictureInPicture();
	toggle.textContent = open ? 'Return map to page' : 'Open picture-in-picture';
	status.textContent = open ? 'Map in picture-in-picture' : 'Map on page';
});
map.on('pictureinpictureerror', e => { status.textContent = e.error.message; });
