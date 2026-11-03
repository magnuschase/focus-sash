import { PasrsReportQuerySchema, PasrsReportSchema } from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';

export class PasrsReportDto extends createZodDto(PasrsReportSchema) {}
export class PasrsReportQueryDto extends createZodDto(PasrsReportQuerySchema) {}
