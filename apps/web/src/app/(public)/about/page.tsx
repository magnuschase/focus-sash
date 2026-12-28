import type { Metadata } from 'next';
import Link from 'next/link';
import { ContactLink } from '@/components/Public/ContactLink';
import { PublicDocument } from '@/components/Public/PublicDocument';

export const metadata: Metadata = {
	title: 'About',
	description: 'What Focus Sash does and how to use it to prepare for Pokémon VGC tournaments.',
};

const STAGES = [
	{
		title: 'Collect',
		text: 'Showdown replays, Limitless and Pokedata tournaments and your own match notes come into one place.',
	},
	{
		title: 'Review',
		text: 'Each game lands in the team that played it, with usage, lead pairs, matchups and win rates.',
	},
	{
		title: 'Prepare',
		text: 'Turn that into lead and back plans for the teams you expect, and run damage calcs against them.',
	},
] as const;

const AboutPage = () => (
	<PublicDocument title='About Focus Sash'>
		<p>
			Focus Sash is a preparation tool for Pokémon VGC tournaments, built for Pokémon Champions. It
			puts your games from Pokémon Showdown, tournaments and your own notes in one place, so you can
			see how a team really performs and plan for what you will face.
		</p>

		<h2>How it works</h2>
		<div className='mt-4 grid gap-3 sm:grid-cols-3'>
			{STAGES.map(({ title, text }, index) => (
				<div key={title} className='rounded-lg border border-border/70 bg-surface-raised/50 p-4'>
					<span className='font-mono text-xs text-muted'>{index + 1}</span>
					<h3 className='font-heading font-semibold text-foreground'>{title}</h3>
					<p className='text-sm'>{text}</p>
				</div>
			))}
		</div>

		<h2>Get started</h2>
		<ol>
			<li>
				<Link href='/login'>Create an account</Link> with an e-mail address or Discord. An e-mail
				address has to be confirmed first: open the link we send to it, then sign in. If you forget
				your password, choose <strong>Forgot password?</strong> when signing in.
			</li>
			<li>
				On the <Link href='/teams'>Teams page</Link>, use <strong>import a team</strong> with a
				Pokepaste link or a Showdown export. Your first team becomes your active team, shown at the
				top of every page.
			</li>
			<li>
				On the <Link href='/user'>Account page</Link>, add your <strong>player names</strong>: your
				Showdown alts, Limitless username and RK9 name. Imports use them to tell which side is you.
			</li>
			<li>
				On the <Link href='/import'>Import page</Link>, paste your replay links or enter your
				Showdown name, and start the import.
			</li>
			<li>
				Open <strong>team</strong> in the bottom bar to see what you played.
			</li>
		</ol>

		<h2>Import Showdown replays</h2>
		<p>
			Paste any number of replay links, or enter a Showdown name and format to fetch the public
			replays of that name. The import queue shows live progress, and each game lands in the team
			that played it. Replays you already have are skipped. Games that do not match one of your
			teams wait under <strong>sort imported games</strong>.
		</p>

		<h2>Review a team</h2>
		<p>Open a team and use its tabs:</p>
		<ul>
			<li>
				<strong>games:</strong> every game, with filters and a mark for the ones you have reviewed.
			</li>
			<li>
				<strong>matches:</strong> your sets and the notes on them.
			</li>
			<li>
				<strong>usage:</strong> what you brought, your lead pairs and their win rates.
			</li>
			<li>
				<strong>matchups:</strong> how you do against each opposing Pokémon and archetype.
			</li>
			<li>
				<strong>planner:</strong> the opposing teams you are preparing for.
			</li>
			<li>
				<strong>moves:</strong> which moves you used, from replays only.
			</li>
			<li>
				<strong>members:</strong> the Pokémon on the team. The pencil on each one changes its nature
				and Stat Points.
			</li>
		</ul>
		<p>
			Under the members, the team&apos;s settings keep its paste. Save another pokepast.es link to
			take the six from that paste, or use <strong>Import from text</strong> to change the team as
			Showdown export text or paste another one over it; <strong>Copy team</strong> copies it in
			that format. Once you change a set, the settings say the team has changed since its paste, and
			one click uploads the sets as a new paste that becomes the team&apos;s link.{' '}
			<strong>Upload to PokePaste</strong> also makes an open team sheet, without Stat Points or
			IVs, for your opponents.
		</p>

		<h2>Print a team sheet</h2>
		<p>
			For a tournament on paper, <strong>Team sheet</strong> at the top of a team fills in the
			official Play! Pokémon team list as a PDF: a page for staff, with every stat, and one for your
			opponents. The <Link href='/teamsheet'>team sheet page</Link> takes a pasted team too. Check
			the sheet against your team in the game before you hand it in.
		</p>

		<h2>Note a match</h2>
		<p>
			In the matches tab of a team, add a note for a set you played. Record the opposing six, what
			each side brought and led with in every game, who mega evolved, and your own notes. A game
			imported from Showdown links its replay; any other can link a recording of it instead, e.g. on
			YouTube. Every change is kept, and any earlier version can be brought back.
		</p>

		<h2>Tag opponents with archetypes</h2>
		<p>
			On the <Link href='/archetypes'>Archetypes page</Link>, describe the teams you keep meeting,
			or start from suggestions based on your opponents. Matches whose opposing six fits an
			archetype are tagged automatically, and any tag you add or remove by hand stays that way. An
			archetype applies to every regulation, new ones included, unless you restrict it to some; the
			page can show only those of one regulation. The matchups tab then shows your record against
			each archetype.
		</p>

		<h2>Plan for opposing teams</h2>
		<p>
			In the planner tab of a team, use <strong>Add an opponent team</strong>, take one from a match
			or a tournament, or add many at once from their pokepast.es links. Write lead and back plans
			with notes, note the Stat Points of the opposing Pokémon, and see the games you played against
			that team. From there, the damage calculator opens on that matchup. A team&apos;s sprites open
			its pokepaste when it has one, and <strong>Copy team</strong> copies it in Showdown&apos;s
			format, as it does in a match&apos;s notes.
		</p>
		<p>
			An opposing team keeps its pokepaste in sync as your own teams do: loading a link fills its
			six from that paste, the editor says when their sets have changed since it, and one click
			uploads them as a new paste that becomes its link.
		</p>
		<p>
			Each plan keeps the replays and videos of the matchup, yours or anyone&apos;s: a Showdown
			replay or a recording on YouTube, with what to look at in it. They show as links under the
			plan, easy to open on a phone between rounds. Links you wrote in a plan&apos;s notes move to
			links of their own with <strong>Take links from the notes</strong>.
		</p>

		<h2>Follow tournaments</h2>
		<p>
			On the <Link href='/tours'>Tournaments page</Link>, paste a Limitless or Pokedata link or
			search for a tournament, then choose the team to file the rounds under and the name you played
			as (for official tournaments on Pokedata, your full name as on RK9). For an official
			tournament, turn on <strong>Follow while it runs</strong> for live updates; Limitless shares a
			tournament only once it is over, so import it after its last round. If the site later changes
			a round you edited, you choose between its version and yours.
		</p>

		<h2>Calculate damage</h2>
		<p>
			The <Link href='/calc'>damage calculator</Link> is built for Pokémon Champions, with Stat
			Points, mega evolutions, sample sets and field conditions. It starts from your active team,
			and the opponent side has six slots you can fill by importing a paste. From a game note or a
			planned team it opens on that matchup, and a result can be saved to its notes.
		</p>

		<h2>Move a team between tools</h2>
		<p>
			Use <strong>export the team</strong> on the page of a team to download it with everything
			noted about it, in the Focus Sash or VS Recorder format. Both formats can also be imported.
		</p>

		<h2>Install it as an app</h2>
		<p>
			Focus Sash can sit on your home screen and open like an app, without the browser&apos;s bars.
			Pages you opened before also open without a network, with what they showed then; saving
			changes needs a connection.
		</p>
		<ul>
			<li>
				<strong>iPhone and iPad:</strong> in Safari, tap the Share button, then{' '}
				<strong>Add to Home Screen</strong>.
			</li>
			<li>
				<strong>Android:</strong> in Chrome, open the ⋮ menu and tap <strong>Install app</strong>{' '}
				(or <strong>Add to Home screen</strong>).
			</li>
			<li>
				<strong>Computer:</strong> in Chrome or Edge, click the install icon at the right end of the
				address bar.
			</li>
		</ul>

		<h2>Credits and contact</h2>
		<p>
			Focus Sash is a free, unofficial fan project. Pokémon data and sprites come from Pokémon
			Showdown, shared teams from Pokepaste and tournament results from Limitless and Pokedata. The
			damage calculator is based on the NCP VGC Damage Calculator, used under the MIT License.
		</p>
		<p>
			It is not affiliated with, endorsed or sponsored by Nintendo, Creatures Inc., GAME FREAK inc.
			or The Pokémon Company. Pokémon and all related names and images are trademarks of their
			respective owners.
		</p>
		<p>
			Questions or ideas? Write to <ContactLink />.
		</p>
	</PublicDocument>
);

export default AboutPage;
