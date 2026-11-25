/** What a link points at, as far as its address tells. */
export const LINK_KIND = {
	ShowdownReplay: 'showdown-replay',
	Video: 'video',
	Web: 'web',
} as const;

export type LinkKind = (typeof LINK_KIND)[keyof typeof LINK_KIND];
