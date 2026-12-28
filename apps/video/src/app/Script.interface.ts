/** Where the page is and how close the camera looks, from a frame on. */
export interface IShot {
	at: number;
	/** How long the move to it takes; 0 cuts. */
	length?: number;
	/** How far the page is scrolled, in page pixels. */
	scroll?: number;
	zoom?: number;
	/** The point of the window kept in place while zooming, from 0 to 1. */
	focusX?: number;
	focusY?: number;
}

/** The pointer arrives at an element at a frame, and may click it. */
export interface IPointerStep {
	at: number;
	target: string;
	click?: boolean;
	/** How long it travels there. */
	travel?: number;
}

/** Text typed into a field between two frames. */
export interface ITyping {
	from: number;
	to: number;
	target: string;
	text: string;
}

/** Elements that come in one after another. */
export interface IReveal {
	from: number;
	target: string;
	/** Frames between one and the next. */
	step?: number;
	length?: number;
	/** How far below their place they start. */
	rise?: number;
}

/** What happens on the page of an app window, in frames of its scene. */
export interface IScript {
	shots?: IShot[];
	pointer?: IPointerStep[];
	typing?: ITyping[];
	reveals?: IReveal[];
}
