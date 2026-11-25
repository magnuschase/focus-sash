import type { INotedLink } from './NotedLink.interface';

/** Notes with their links taken out, and those links with the rest of their lines as notes. */
export interface ITakenLinks {
	notes: string;
	links: INotedLink[];
}
