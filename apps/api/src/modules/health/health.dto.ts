import { HealthSchema } from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';

export class HealthDto extends createZodDto(HealthSchema) {}
