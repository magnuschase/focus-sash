'use client';

import { useFormats, useImportTeam } from '@focus-sash/hooks';
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	InputFormFieldRHF,
	SelectFormFieldRHF,
	Spinner,
	TextareaFormFieldRHF,
	cn,
	toast,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { pickDefaultFormatId, toFormatOptions } from '@/lib/formats';
import {
	IMPORT_SOURCE,
	createImportTeamFormSchema,
	type ImportSource,
	type ImportTeamFormValues,
} from '@/lib/schemas/teams/importTeamForm.schema';

const SOURCES: Array<{ value: ImportSource; label: string }> = [
	{ value: IMPORT_SOURCE.Link, label: 'pokepast.es link' },
	{ value: IMPORT_SOURCE.Text, label: 'paste text' },
];

export const ImportTeamForm = () => {
	const router = useRouter();
	const [source, setSource] = useState<ImportSource>(IMPORT_SOURCE.Link);
	const { data: formats = [] } = useFormats();
	const importTeam = useImportTeam();

	const form = useForm<ImportTeamFormValues>({
		resolver: zodResolver(createImportTeamFormSchema(source)),
		defaultValues: { name: '', formatId: '', pasteUrl: '', pasteText: '' },
	});

	// Pre-select the newest format once formats have loaded.
	useEffect(() => {
		if (!form.getValues('formatId') && formats.length) {
			form.setValue('formatId', pickDefaultFormatId(formats));
		}
	}, [form, formats]);

	const onSubmit = async ({ name, formatId, pasteUrl, pasteText }: ImportTeamFormValues) => {
		try {
			const team = await importTeam.mutateAsync({
				formatId,
				name: name.trim() || undefined,
				...(source === IMPORT_SOURCE.Link ? { pasteUrl: pasteUrl.trim() } : { pasteText }),
			});
			toast.success(`Imported ${team.name}`);
			router.push(`/teams/${team.id}`);
		} catch {
			// The mutation's hook shows the error.
		}
	};

	return (
		<Card>
			<CardHeader className='flex-col items-start gap-1'>
				<CardTitle>import a team</CardTitle>
				<CardDescription>
					From a pokepast.es link or Showdown export text. Your first team becomes the active one.
				</CardDescription>
			</CardHeader>
			<div role='tablist' aria-label='Paste source' className='mb-5 flex gap-1'>
				{SOURCES.map((option) => (
					<Button
						key={option.value}
						type='button'
						role='tab'
						aria-selected={source === option.value}
						size='sm'
						variant={source === option.value ? 'secondary' : 'ghost'}
						className={cn(source === option.value && 'text-foreground')}
						onClick={() => {
							setSource(option.value);
							form.clearErrors();
						}}
					>
						{option.label}
					</Button>
				))}
			</div>
			<FormProvider {...form}>
				<form className='flex flex-col gap-5' onSubmit={form.handleSubmit(onSubmit)} noValidate>
					{source === IMPORT_SOURCE.Link ? (
						<InputFormFieldRHF<ImportTeamFormValues>
							name='pasteUrl'
							label='Pokepaste link'
							placeholder='https://pokepast.es/…'
							autocomplete={false}
						/>
					) : (
						<TextareaFormFieldRHF<ImportTeamFormValues>
							name='pasteText'
							label='Showdown export'
							placeholder={'Incineroar @ Sitrus Berry\nAbility: Intimidate\n- Fake Out'}
							rows={10}
						/>
					)}
					<div className='grid gap-5 sm:grid-cols-2'>
						<InputFormFieldRHF<ImportTeamFormValues>
							name='name'
							label='Name'
							placeholder='defaults to the paste title'
							maxLength={60}
						/>
						<SelectFormFieldRHF<ImportTeamFormValues>
							name='formatId'
							label='Format'
							placeholder='Pick a format'
							options={toFormatOptions(formats)}
						/>
					</div>
					<Button
						type='submit'
						variant='primary'
						className='self-start'
						disabled={importTeam.isPending}
					>
						{importTeam.isPending && <Spinner className='text-white' />}
						Import team
					</Button>
				</form>
			</FormProvider>
		</Card>
	);
};
