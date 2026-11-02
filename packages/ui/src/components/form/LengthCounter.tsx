import { cn } from '../../lib/cn';

/** "LENGTH: 12/50" hint shown next to the label of length-limited text fields. */
export const LengthCounter = ({ value, maxLength }: { value?: string; maxLength: number }) => (
	<span className={cn((value?.length ?? 0) > maxLength && 'text-danger')}>
		LENGTH: {value?.length ?? 0}/{maxLength}
	</span>
);
