import { TeamFileSchema } from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class TeamFileDto extends createZodDto(TeamFileSchema) {}
export class TeamFileParamDto extends createZodDto(z.object({ teamId: z.uuid() })) {}
