import {Control, ControlOptions, LeafletEvent, LeafletMap} from 'leaflet';

export interface PictureInPictureControlOptions extends ControlOptions {
	container?: HTMLElement;
	width?: number;
	height?: number;
	enterTitle?: string;
	exitTitle?: string;
	enterText?: string;
	exitText?: string;
	copyStyles?: boolean;
	disallowReturnToOpener?: boolean;
	preferInitialWindowPlacement?: boolean;
}
export class PictureInPictureControl extends Control<PictureInPictureControlOptions> {
	static isSupported(win?: Window): boolean;
	constructor(options?: PictureInPictureControlOptions);
	onAdd(map: LeafletMap): HTMLDivElement;
	onRemove(map: LeafletMap): void;
	isPictureInPicture(): boolean;
	getWindow(): Window | null;
	enter(): Promise<this>;
	exit(): this;
	toggle(): Promise<this>;
}
declare module 'leaflet' {
	interface MapEventMap {
		enterpictureinpicture: LeafletEvent & {window: Window};
		exitpictureinpicture: LeafletEvent;
		pictureinpictureerror: LeafletEvent & {error: unknown};
	}
}
