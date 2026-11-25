import { exportShowdownTeam, type StatSpread } from '@focus-sash/integrations';

/** One Pokémon of an opponent team, as the API gives it or the form holds it (empty where unknown). */
interface IOpponentMember {
	mon: { name: string } | null;
	item: string | null;
	ability: string | null;
	nature: string | null;
	evs?: StatSpread | null;
	moves: string[];
}

/** An opponent team as Showdown export text, with what is known of each set; '' without Pokémon. */
export const toOpponentPaste = (members: IOpponentMember[]) =>
	exportShowdownTeam(
		members.flatMap(({ mon, item, ability, nature, evs, moves }) =>
			mon
				? [
						{
							species: mon.name,
							item: item || null,
							ability: ability || null,
							nature: nature || null,
							evs: evs ?? null,
							moves,
						},
					]
				: []
		)
	);
