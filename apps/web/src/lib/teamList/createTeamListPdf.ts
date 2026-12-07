import type { TeamListFormValues } from '@/lib/schemas/teamList/teamListForm.schema';
import type { ITeamListPokemon } from './TeamListPokemon.interface';

const fetchAsset = async (name: string) => {
	const response = await fetch(`/team-list/${name}`);
	if (!response.ok) {
		throw new Error(`Could not load ${name}`);
	}
	return response.arrayBuffer();
};

/**
 * The official team list filled in, made in the browser: the player's details are sent nowhere. The
 * form, its font and the PDF library load only now.
 */
export const createTeamListPdf = async (values: TeamListFormValues, team: ITeamListPokemon[]) => {
	const [{ fillTeamList }, form, font] = await Promise.all([
		import('./fillTeamList'),
		fetchAsset('team-list.pdf'),
		fetchAsset('IBMPlexSans-Regular.ttf'),
	]);
	const { pdf, unwritten } = await fillTeamList({ form, font }, values, team);
	return { file: new Blob([new Uint8Array(pdf)], { type: 'application/pdf' }), unwritten };
};
