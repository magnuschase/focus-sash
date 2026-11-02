import { Injectable, type ArgumentMetadata, type PipeTransform } from '@nestjs/common';
import {
	VALIDATION_LOCATION,
	type ApiErrorDetail,
	type ValidationLocation,
} from '@focus-sash/contracts';
import type { ZodType } from 'zod';
import { ValidationError } from '../errors/ValidationError';

const LOCATION_BY_PARAM_TYPE: Record<ArgumentMetadata['type'], ValidationLocation> = {
	body: VALIDATION_LOCATION.Body,
	query: VALIDATION_LOCATION.Query,
	param: VALIDATION_LOCATION.Params,
	custom: VALIDATION_LOCATION.Body,
};

const getZodSchema = (metatype: ArgumentMetadata['metatype']): ZodType | undefined => {
	// DTO classes made with nestjs-zod's `createZodDto` expose their schema as a static property.
	if (typeof metatype === 'function' && 'schema' in metatype) {
		return (metatype as unknown as { schema: ZodType }).schema;
	}
	return undefined;
};

/**
 * Validates `@Body()`, `@Query()` and `@Param()` against their Zod DTO and reports every issue at once,
 * tagged with where it came from.
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
	transform(value: unknown, metadata: ArgumentMetadata) {
		const schema = getZodSchema(metadata.metatype);
		if (!schema) {
			return value;
		}

		const result = schema.safeParse(value);
		if (result.success) {
			return result.data;
		}

		const location = LOCATION_BY_PARAM_TYPE[metadata.type];
		const details: ApiErrorDetail[] = result.error.issues.flatMap((issue) => {
			const prefix = issue.path.join('.');
			// Report each unknown key as its own field instead of one error on the parent object.
			if (issue.code === 'unrecognized_keys') {
				return issue.keys.map((key) => ({
					location,
					field: prefix ? `${prefix}.${key}` : key,
					message: `Unrecognized field "${key}"`,
				}));
			}
			return [{ location, field: prefix || metadata.data || '(root)', message: issue.message }];
		});
		throw new ValidationError(details);
	}
}
