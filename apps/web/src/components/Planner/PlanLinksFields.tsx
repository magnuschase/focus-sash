'use client';

import { takeLinksFromNotes } from '@focus-sash/integrations';
import { Button, InputFormFieldRHF, MonoLabel, toast } from '@focus-sash/ui';
import { ListPlus, Plus, X } from 'lucide-react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import {
	MAX_PLAN_LINKS,
	type PlannedOpponentFormValues,
} from '@/lib/schemas/planner/plannedOpponentForm.schema';

const HAS_LINK = /https?:\/\//i;

/**
 * The replays and videos kept with a plan, each with what to look at in it. Links written in the
 * plan's notes can be taken out of them into links of their own.
 */
export const PlanLinksFields = ({ index }: { index: number }) => {
	const { control, getValues, setValue } = useFormContext<PlannedOpponentFormValues>();
	const links = useFieldArray({ control, name: `plans.${index}.links` });
	const notes = useWatch({ control, name: `plans.${index}.notes` });
	const room = MAX_PLAN_LINKS - links.fields.length;

	const takeFromNotes = () => {
		const taken = takeLinksFromNotes(getValues(`plans.${index}.notes`), room);
		const known = new Set(getValues(`plans.${index}.links`).map((link) => link.url));
		const fresh = taken.links.filter((link) => !known.has(link.url));
		links.append(fresh);
		setValue(`plans.${index}.notes`, taken.notes, { shouldDirty: true });
		toast.success(
			fresh.length === 1
				? 'One link taken from the notes: save the plan to keep it'
				: `${fresh.length} links taken from the notes: save the plan to keep them`
		);
	};

	return (
		<div className='flex flex-col gap-2'>
			<div className='flex flex-wrap items-center justify-between gap-2'>
				<MonoLabel>Replays and videos</MonoLabel>
				<span className='flex flex-wrap gap-1'>
					{room > 0 && HAS_LINK.test(notes) && (
						<Button type='button' size='sm' variant='ghost' onClick={takeFromNotes}>
							<ListPlus aria-hidden />
							Take links from the notes
						</Button>
					)}
					<Button
						type='button'
						size='sm'
						variant='ghost'
						disabled={room <= 0}
						onClick={() => links.append({ url: '', note: '' })}
					>
						<Plus aria-hidden />
						Add a link
					</Button>
				</span>
			</div>
			{links.fields.length ? (
				<ol className='flex flex-col gap-3'>
					{links.fields.map((link, at) => (
						<li
							key={link.id}
							className='grid items-start gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]'
						>
							<InputFormFieldRHF<PlannedOpponentFormValues>
								name={`plans.${index}.links.${at}.url`}
								label={`Link ${at + 1}`}
								type='url'
								placeholder='https://replay.pokemonshowdown.com/…'
								autocomplete={false}
							/>
							<InputFormFieldRHF<PlannedOpponentFormValues>
								name={`plans.${index}.links.${at}.note`}
								label='What to look at'
								placeholder='e.g. the switch on turn 1'
								maxLength={200}
								autocomplete={false}
							/>
							<Button
								type='button'
								size='sm'
								variant='ghost'
								className='self-end sm:mb-1'
								aria-label={`Remove link ${at + 1} of plan ${index + 1}`}
								onClick={() => links.remove(at)}
							>
								<X aria-hidden />
								<span className='sm:hidden'>Remove</span>
							</Button>
						</li>
					))}
				</ol>
			) : (
				<p className='text-xs text-subtle'>
					Showdown replays or recordings of this matchup, yours or anyone&apos;s, to open from the
					plan.
				</p>
			)}
		</div>
	);
};
