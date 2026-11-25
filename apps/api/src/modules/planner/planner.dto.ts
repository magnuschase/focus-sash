import {
	CreatePlannedOpponentSchema,
	ImportPlannedOpponentsSchema,
	PlannedOpponentPageSchema,
	PlannedOpponentSchema,
	PlannedOpponentsImportSchema,
	PlannedOpponentsQuerySchema,
	ReorderPlannedOpponentsSchema,
	SetMatchTagsSchema,
	UpdatePlannedOpponentSchema,
	UploadPlannedPasteSchema,
} from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class PlannedOpponentsQueryDto extends createZodDto(PlannedOpponentsQuerySchema) {}
export class PlannedOpponentPageDto extends createZodDto(PlannedOpponentPageSchema) {}
export class PlannedOpponentDto extends createZodDto(PlannedOpponentSchema) {}
export class CreatePlannedOpponentDto extends createZodDto(CreatePlannedOpponentSchema) {}
export class UpdatePlannedOpponentDto extends createZodDto(UpdatePlannedOpponentSchema) {}
export class ImportPlannedOpponentsDto extends createZodDto(ImportPlannedOpponentsSchema) {}
export class PlannedOpponentsImportDto extends createZodDto(PlannedOpponentsImportSchema) {}
export class ReorderPlannedOpponentsDto extends createZodDto(ReorderPlannedOpponentsSchema) {}
export class SetPlannedArchetypesDto extends createZodDto(SetMatchTagsSchema) {}
export class UploadPlannedPasteDto extends createZodDto(UploadPlannedPasteSchema) {}
export class PlannedOpponentIdParamDto extends createZodDto(z.object({ id: z.uuid() })) {}
