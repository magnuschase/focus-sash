'use client';

import { useCallback, useSyncExternalStore } from 'react';

const KEY = 'focus-sash:cursor-effect:v1';
const CHANGED = 'focus-sash:cursor-effect-changed';
/** A mouse or a trackpad: on a touch screen the effects would follow every scroll. */
const FINE_POINTER = '(pointer: fine)';

type State = 'ON' | 'OFF' | 'NO_MOUSE';

/** What the user chose when the browser refuses storage, until the page is left. */
let unstoredOff = false;

const isOff = () => {
	try {
		return window.localStorage.getItem(KEY) === 'off';
	} catch {
		return unstoredOff;
	}
};

const subscribe = (onChange: () => void) => {
	const media = window.matchMedia(FINE_POINTER);
	media.addEventListener('change', onChange);
	window.addEventListener('storage', onChange);
	window.addEventListener(CHANGED, onChange);
	return () => {
		media.removeEventListener('change', onChange);
		window.removeEventListener('storage', onChange);
		window.removeEventListener(CHANGED, onChange);
	};
};

const getSnapshot = (): State => {
	if (!window.matchMedia(FINE_POINTER).matches) {
		return 'NO_MOUSE';
	}
	return isOff() ? 'OFF' : 'ON';
};

// The server cannot tell the pointer: the page starts without the effects and the switch.
const getServerSnapshot = (): State => 'NO_MOUSE';

/**
 * Whether the background follows the mouse: on by default where there is one, and the user's
 * choice is remembered in this browser (a convenience: without storage it lasts until they leave).
 */
export const useCursorEffect = () => {
	const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
	const setOn = useCallback((on: boolean) => {
		try {
			window.localStorage.setItem(KEY, on ? 'on' : 'off');
		} catch {
			unstoredOff = !on;
		}
		window.dispatchEvent(new Event(CHANGED));
	}, []);
	return { hasMouse: state !== 'NO_MOUSE', on: state === 'ON', setOn };
};
