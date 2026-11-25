import {
	DeleteTeamQuerySchema,
	ImportTeamSchema,
	ParsedPasteSchema,
	ParsePasteSchema,
	PokepasteUploadSchema,
	ReplaceTeamPasteSchema,
	TeamPageSchema,
	TeamSchema,
	TeamsQuerySchema,
	UpdateTeamMemberSchema,
	UpdateTeamSchema,
	UploadPokepasteSchema,
} from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class TeamsQueryDto extends createZodDto(TeamsQuerySchema) {}
export class TeamDto extends createZodDto(TeamSchema) {}
export class TeamPageDto extends createZodDto(TeamPageSchema) {}
export class ImportTeamDto extends createZodDto(ImportTeamSchema) {}
export class ParsePasteDto extends createZodDto(ParsePasteSchema) {}
export class ParsedPasteDto extends createZodDto(ParsedPasteSchema) {}
export class UpdateTeamDto extends createZodDto(UpdateTeamSchema) {}
export class TeamIdParamDto extends createZodDto(z.object({ id: z.uuid() })) {}
export class UpdateTeamMemberDto extends createZodDto(UpdateTeamMemberSchema) {}
export class TeamMemberParamDto extends createZodDto(
	z.object({ id: z.uuid(), slot: z.coerce.number().int().min(1).max(6) })
) {}
export class UploadPokepasteDto extends createZodDto(UploadPokepasteSchema) {}
export class PokepasteUploadDto extends createZodDto(PokepasteUploadSchema) {}
export class ReplaceTeamPasteDto extends createZodDto(ReplaceTeamPasteSchema) {}
export class DeleteTeamQueryDto extends createZodDto(DeleteTeamQuerySchema) {}
