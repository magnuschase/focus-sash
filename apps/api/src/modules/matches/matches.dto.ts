import {
	GamesQuerySchema,
	MatchPageSchema,
	MatchesQuerySchema,
	PlayedGamePageSchema,
} from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';

export class MatchesQueryDto extends createZodDto(MatchesQuerySchema) {}
export class MatchPageDto extends createZodDto(MatchPageSchema) {}
export class GamesQueryDto extends createZodDto(GamesQuerySchema) {}
export class PlayedGamePageDto extends createZodDto(PlayedGamePageSchema) {}
