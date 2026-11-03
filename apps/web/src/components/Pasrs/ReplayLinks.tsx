/** "G1 · G2 · G3" links to a set's replays; a game that was not imported shows as plain text. */
export const ReplayLinks = ({ urls }: { urls: Array<string | null> }) => (
	<span className='inline-flex gap-2 font-mono text-xs'>
		{urls.map((url, index) =>
			url ? (
				<a
					key={url}
					href={url}
					target='_blank'
					rel='noreferrer'
					className='text-link hover:underline'
				>
					{`G${index + 1}`}
				</a>
			) : (
				<span key={index} className='text-subtle'>
					{`G${index + 1}`}
				</span>
			)
		)}
	</span>
);
