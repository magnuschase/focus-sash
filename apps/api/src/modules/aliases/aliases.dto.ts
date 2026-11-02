import { CreatePlayerAliasSchema, PlayerAliasSchema } from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class PlayerAliasDto extends createZodDto(PlayerAliasSchema) {}
export class CreatePlayerAliasDto extends createZodDto(CreatePlayerAliasSchema) {}
export class AliasIdParamDto extends createZodDto(z.object({ id: z.uuid() })) {}
