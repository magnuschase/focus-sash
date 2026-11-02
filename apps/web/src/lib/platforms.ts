import { PLAYER_PLATFORM, type PlayerPlatform } from '@focus-sash/contracts';
import type { ComboOption } from '@focus-sash/ui';

export const PLATFORM_LABEL: Record<PlayerPlatform, string> = {
	[PLAYER_PLATFORM.Showdown]: 'Pokémon Showdown',
	[PLAYER_PLATFORM.Limitless]: 'Limitless',
	[PLAYER_PLATFORM.Rk9]: 'RK9 (full name)',
};

export const PLATFORM_OPTIONS: ComboOption[] = Object.values(PLAYER_PLATFORM).map((platform) => ({
	value: platform,
	label: PLATFORM_LABEL[platform],
}));
