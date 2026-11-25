import { PLAYER_PLATFORM } from '@focus-sash/contracts';
import { useAliases } from '@focus-sash/hooks';

/** The user's first Showdown name, the author of the pastes they upload; '' without one. */
export const useShowdownName = () => {
	const { data: aliases } = useAliases();
	return aliases?.find((alias) => alias.platform === PLAYER_PLATFORM.Showdown)?.handle ?? '';
};
