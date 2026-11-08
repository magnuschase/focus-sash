import { ApiErrorSchema } from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';

export class ApiErrorDto extends createZodDto(ApiErrorSchema) {}
