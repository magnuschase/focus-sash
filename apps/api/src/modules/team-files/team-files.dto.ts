import { ImportTeamFileSchema, TeamFileImportSchema, TeamFileSchema } from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class TeamFileDto extends createZodDto(TeamFileSchema) {}
export class TeamFileParamDto extends createZodDto(z.object({ teamId: z.uuid() })) {}
export class ImportTeamFileDto extends createZodDto(ImportTeamFileSchema) {}
export class TeamFileImportDto extends createZodDto(TeamFileImportSchema) {}
