'use client';

import { PLAYER_PLATFORM } from '@focus-sash/contracts';
import { useAliases, useCreateAlias, useDeleteAlias } from '@focus-sash/hooks';
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	InputFormFieldRHF,
	MonoLabel,
	SelectFormFieldRHF,
	Spinner,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { FormProvider, useForm } from 'react-hook-form';
import { PLATFORM_LABEL, PLATFORM_OPTIONS } from '@/lib/platforms';
import { AliasFormSchema, type AliasFormValues } from '@/lib/schemas/aliases/aliasForm.schema';

/** The user's names on Showdown, Limitless and RK9, used to recognise them in imported games. */
export const AliasesCard = () => {
	const { data: aliases = [], isPending } = useAliases();
	const createAlias = useCreateAlias();
	const deleteAlias = useDeleteAlias();
	const form = useForm<AliasFormValues>({
		resolver: zodResolver(AliasFormSchema),
		defaultValues: { platform: PLAYER_PLATFORM.Showdown, handle: '' },
	});

	const onSubmit = async (values: AliasFormValues) => {
		try {
			await createAlias.mutateAsync(values);
			form.reset({ platform: values.platform, handle: '' });
		} catch {
			// The mutation's hook shows the error.
		}
	};

	return (
		<Card>
			<CardHeader className='flex-col items-start gap-1'>
				<CardTitle>player names</CardTitle>
				<CardDescription>
					Your Showdown alts, Limitless username and RK9 name, so imported games know which side is
					you.
				</CardDescription>
			</CardHeader>

			{isPending ? (
				<Spinner />
			) : (
				<dl className='mb-6 flex flex-col gap-3'>
					{Object.values(PLAYER_PLATFORM).map((platform) => {
						const names = aliases.filter((alias) => alias.platform === platform);
						return (
							<div key={platform} className='flex flex-wrap items-center gap-2'>
								<MonoLabel className='w-44'>{PLATFORM_LABEL[platform]}</MonoLabel>
								{names.length === 0 && <dd className='text-sm text-subtle'>—</dd>}
								{names.map((alias) => (
									<dd
										key={alias.id}
										className='inline-flex items-center gap-1 rounded-md bg-surface-raised py-1 pr-1 pl-2.5 text-sm'
									>
										{alias.handle}
										<Button
											size='icon'
											variant='ghost'
											className='size-6'
											aria-label={`Remove ${alias.handle}`}
											disabled={deleteAlias.isPending}
											onClick={() => deleteAlias.mutate(alias.id)}
										>
											<X />
										</Button>
									</dd>
								))}
							</div>
						);
					})}
				</dl>
			)}

			<FormProvider {...form}>
				<form
					className='grid gap-4 sm:grid-cols-[14rem_1fr_auto] sm:items-end'
					onSubmit={form.handleSubmit(onSubmit)}
					noValidate
				>
					<SelectFormFieldRHF<AliasFormValues>
						name='platform'
						label='Platform'
						options={PLATFORM_OPTIONS}
					/>
					<InputFormFieldRHF<AliasFormValues>
						name='handle'
						label='Name'
						placeholder='e.g. your Showdown username'
						autocomplete={false}
						maxLength={50}
					/>
					<Button type='submit' disabled={createAlias.isPending}>
						{createAlias.isPending && <Spinner />}
						Add
					</Button>
				</form>
			</FormProvider>
		</Card>
	);
};
