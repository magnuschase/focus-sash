import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Vitest runs without globals, so Testing Library cannot register its automatic cleanup itself.
afterEach(cleanup);

// jsdom lacks what the command list (cmdk) and Radix popovers call on open.
const noop = () => undefined;
globalThis.ResizeObserver ??= class {
	observe = noop;

	unobserve = noop;

	disconnect = noop;
};
if (!('scrollIntoView' in Element.prototype)) {
	Object.defineProperty(Element.prototype, 'scrollIntoView', { value: noop });
}
