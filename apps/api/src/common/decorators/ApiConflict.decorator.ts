import { ApiConflictResponse } from '@nestjs/swagger';
import { ApiErrorDto } from '../openapi/ApiError.dto';

/** Documents a handler's `409` answers by their codes: the business rules it enforces. */
export const ApiConflict = (...codes: string[]) =>
	ApiConflictResponse({
		type: ApiErrorDto,
		description: `Breaks a business rule: ${codes.map((code) => `\`${code}\``).join(', ')}`,
	});
