import { MeSchema } from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';

export class MeDto extends createZodDto(MeSchema) {}
