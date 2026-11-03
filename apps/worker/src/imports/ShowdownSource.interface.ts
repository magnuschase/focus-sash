import type {
	IReplayRef,
	IReplaySearchPage,
	IReplaySearchQuery,
	ShowdownReplay,
} from '@focus-sash/integrations';

/** Pokémon Showdown's replay server; the real client in production, fixtures in tests. */
export interface IShowdownSource {
	fetchReplay(ref: IReplayRef): Promise<ShowdownReplay>;
	searchReplays(query: IReplaySearchQuery): Promise<IReplaySearchPage>;
}
