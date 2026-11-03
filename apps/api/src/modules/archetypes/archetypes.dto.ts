import {
	ArchetypePageSchema,
	ArchetypeSchema,
	ArchetypesQuerySchema,
	SaveArchetypeSchema,
} from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class ArchetypesQueryDto extends createZodDto(ArchetypesQuerySchema) {}
export class ArchetypePageDto extends createZodDto(ArchetypePageSchema) {}
export class ArchetypeDto extends createZodDto(ArchetypeSchema) {}
export class SaveArchetypeDto extends createZodDto(SaveArchetypeSchema) {}
export class ArchetypeIdParamDto extends createZodDto(z.object({ id: z.uuid() })) {}
