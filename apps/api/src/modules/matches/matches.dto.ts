import {
	ResolveSourceProposalSchema,
	GameReviewSchema,
	ReviewGameSchema,
	CreateMatchSchema,
	DeleteMatchesResultSchema,
	DeleteMatchesSchema,
	GamesQuerySchema,
	KeepMatchesResultSchema,
	KeepMatchesSchema,
	MatchDetailSchema,
	MatchPageSchema,
	MatchSchema,
	MatchesQuerySchema,
	MatchRevisionSchema,
	MatchTagSchema,
	MoveMatchesResultSchema,
	MoveMatchesSchema,
	PlayedGamePageSchema,
	RestoreRevisionSchema,
	SetMatchTagsSchema,
	SortMatchesResultSchema,
	UpdateMatchSchema,
} from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class MatchesQueryDto extends createZodDto(MatchesQuerySchema) {}
export class MatchPageDto extends createZodDto(MatchPageSchema) {}
export class MatchDto extends createZodDto(MatchSchema) {}
export class CreateMatchDto extends createZodDto(CreateMatchSchema) {}
export class MatchDetailDto extends createZodDto(MatchDetailSchema) {}
export class UpdateMatchDto extends createZodDto(UpdateMatchSchema) {}
export class GamesQueryDto extends createZodDto(GamesQuerySchema) {}
export class PlayedGamePageDto extends createZodDto(PlayedGamePageSchema) {}
export class SortMatchesResultDto extends createZodDto(SortMatchesResultSchema) {}
export class DeleteMatchesDto extends createZodDto(DeleteMatchesSchema) {}
export class DeleteMatchesResultDto extends createZodDto(DeleteMatchesResultSchema) {}
export class KeepMatchesDto extends createZodDto(KeepMatchesSchema) {}
export class KeepMatchesResultDto extends createZodDto(KeepMatchesResultSchema) {}
export class MoveMatchesDto extends createZodDto(MoveMatchesSchema) {}
export class MoveMatchesResultDto extends createZodDto(MoveMatchesResultSchema) {}
export class MatchIdParamDto extends createZodDto(z.object({ id: z.uuid() })) {}
export class GameIdParamDto extends createZodDto(z.object({ id: z.uuid() })) {}
export class MatchRevisionDto extends createZodDto(MatchRevisionSchema) {}
export class RestoreRevisionDto extends createZodDto(RestoreRevisionSchema) {}
export class RevisionParamDto extends createZodDto(
	z.object({ id: z.uuid(), revision: z.coerce.number().int().positive() })
) {}
export class MatchTagDto extends createZodDto(MatchTagSchema) {}
export class SetMatchTagsDto extends createZodDto(SetMatchTagsSchema) {}
export class ReviewGameDto extends createZodDto(ReviewGameSchema) {}
export class GameReviewDto extends createZodDto(GameReviewSchema) {}
export class ResolveSourceProposalDto extends createZodDto(ResolveSourceProposalSchema) {}
