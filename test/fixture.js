const original = document.querySelector('#map');
const map = new L.LeafletMap(original).setView([0, 0], 4);
const pip = new L.PictureInPictureControl().addTo(map);
new L.FullscreenControl().addTo(map);
const toggle = document.querySelector('#toggle');
toggle.disabled = !L.PictureInPictureControl.isSupported();
toggle.onclick = () => pip.toggle();
