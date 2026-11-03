import {
	ImportJobPageSchema,
	ImportJobReplayPageSchema,
	ImportJobReplaysQuerySchema,
	ImportJobSchema,
	ImportJobsQuerySchema,
	ImportShowdownReplaysSchema,
	ImportShowdownUserSchema,
} from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class ImportJobDto extends createZodDto(ImportJobSchema) {}
export class ImportJobPageDto extends createZodDto(ImportJobPageSchema) {}
export class ImportJobReplayPageDto extends createZodDto(ImportJobReplayPageSchema) {}
export class ImportJobReplaysQueryDto extends createZodDto(ImportJobReplaysQuerySchema) {}
export class ImportJobsQueryDto extends createZodDto(ImportJobsQuerySchema) {}
export class ImportShowdownReplaysDto extends createZodDto(ImportShowdownReplaysSchema) {}
export class ImportShowdownUserDto extends createZodDto(ImportShowdownUserSchema) {}
export class ImportJobIdParamDto extends createZodDto(z.object({ id: z.uuid() })) {}
