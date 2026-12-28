/** The nth (`selector @2`) or first element a script's target names. */
export const findTarget = (root: HTMLElement, target: string): HTMLElement | null => {
	const [selector = '', nth = '0'] = target.split(' @');
	return root.querySelectorAll<HTMLElement>(selector)[Number(nth)] ?? null;
};

/** Types into a field the way React notices: through the element's own setter, then an input event. */
export const setFieldText = (field: HTMLElement, text: string) => {
	const prototype =
		field instanceof HTMLTextAreaElement
			? HTMLTextAreaElement.prototype
			: HTMLInputElement.prototype;
	const value = Object.getOwnPropertyDescriptor(prototype, 'value');
	if ((field as HTMLInputElement).value !== text) {
		value?.set?.call(field, text);
		field.dispatchEvent(new Event('input', { bubbles: true }));
	}
};

const nextTask = () =>
	new Promise<void>((resolve) => {
		setTimeout(resolve, 0);
	});

const RETRIES = 3;

/** Waits until a picture can be painted; the network may fail it once or twice. */
const imageReady = async (image: HTMLImageElement, attempt = 0): Promise<void> => {
	try {
		await image.decode();
	} catch {
		if (attempt === RETRIES) {
			throw new Error(`Could not load ${image.src}`);
		}
		const { src } = image;
		image.removeAttribute('src');
		image.setAttribute('src', src);
		await imageReady(image, attempt + 1);
	}
};

const backgrounds = new Map<string, Promise<void>>();

/** The pictures that style sheets put behind elements, such as the sheet of item icons. */
const backgroundsReady = (root: HTMLElement) => {
	root.querySelectorAll<HTMLElement>('[style*="url("]').forEach((element) => {
		const { background, backgroundImage } = element.style;
		const [, url] = /url\("?([^")]+)"?\)/.exec(background || backgroundImage) ?? [];
		if (url && !backgrounds.has(url)) {
			const image = new Image();
			image.src = url;
			backgrounds.set(url, imageReady(image));
		}
	});
	return Promise.all(backgrounds.values());
};

/** React asks for data only after it has drawn, and may ask for more once some has come. */
const QUIET_TASKS = 4;

/** Waits until the page has its data (`isBusy` says no, for a while) and its pictures. */
export const pageSettled = async (root: HTMLElement, isBusy: () => boolean) => {
	for (let quiet = 0; quiet < QUIET_TASKS; quiet = isBusy() ? 0 : quiet + 1) {
		// eslint-disable-next-line no-await-in-loop
		await nextTask();
	}
	const images = [...root.querySelectorAll('img')];
	images.forEach((image) => image.setAttribute('loading', 'eager'));
	await Promise.all([...images.map((image) => imageReady(image)), backgroundsReady(root)]);
};
