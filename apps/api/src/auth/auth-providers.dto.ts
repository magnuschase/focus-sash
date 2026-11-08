import { AuthProvidersSchema } from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';

export class AuthProvidersDto extends createZodDto(AuthProvidersSchema) {}
