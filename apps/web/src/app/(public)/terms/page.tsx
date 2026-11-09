import type { Metadata } from 'next';
import Link from 'next/link';
import { ContactLink } from '@/components/Public/ContactLink';
import { OperatorIdentity } from '@/components/Public/OperatorIdentity';
import { PublicDocument } from '@/components/Public/PublicDocument';

export const metadata: Metadata = {
	title: 'Terms and Conditions',
	description: 'The rules for using Focus Sash.',
};

const TermsPage = () => (
	<PublicDocument title='Terms and Conditions' updated='9 November 2026'>
		<p>
			These terms apply to your use of Focus Sash. By creating an account you accept them. The{' '}
			<Link href='/privacy'>Privacy Policy</Link> explains how your data is handled.
		</p>

		<h2>The service</h2>
		<p>
			Focus Sash is a free, non-commercial tool for preparing for Pokémon VGC tournaments: keeping
			teams, importing and noting games, reviewing statistics, planning matchups and calculating
			damage. It is run by <OperatorIdentity />, who can be reached at <ContactLink />.
		</p>

		<h2>What you need</h2>
		<p>
			An up-to-date web browser with JavaScript and cookies enabled, an internet connection, and an
			e-mail address or a Discord account.
		</p>

		<h2>Your account</h2>
		<ul>
			<li>You must be at least 16 years old.</li>
			<li>Give accurate details and keep your password to yourself.</li>
			<li>You are responsible for what is done with your account.</li>
			<li>
				The agreement between you and the operator starts when you create an account and ends when
				the account is deleted.
			</li>
		</ul>

		<h2>Acceptable use</h2>
		<p>You must not:</p>
		<ul>
			<li>add anything illegal, or anything that infringes the rights of others;</li>
			<li>use the service to harass or harm other people;</li>
			<li>try to reach data or parts of the service that are not meant for you;</li>
			<li>overload, probe or disrupt the service, for example with automated mass requests.</li>
		</ul>

		<h2>Your content</h2>
		<p>
			What you add stays yours, and you are responsible for it. You allow the operator to store and
			process it only as far as needed to run the service for you.
		</p>

		<h2>Calculations and statistics</h2>
		<p>
			Damage calculations, statistics and suggestions are estimates. They can be wrong, or out of
			date after a game update, so check anything important before relying on it.
		</p>

		<h2>Other services</h2>
		<p>
			Focus Sash can import from Pokémon Showdown, Pokepaste, Limitless, Pokedata and VS Recorder,
			and can sign you in with Discord. These are independent services with their own terms, and the
			operator does not control them. Features that depend on them can stop working if they change.
		</p>

		<h2>Not affiliated with Nintendo or The Pokémon Company</h2>
		<p>
			Focus Sash is an unofficial fan project. It is not affiliated with, endorsed or sponsored by
			Nintendo, Creatures Inc., GAME FREAK inc. or The Pokémon Company. Pokémon and all related
			names and images are trademarks of their respective owners.
		</p>

		<h2>Availability</h2>
		<p>
			The service is free and provided as it is. It can change, be unavailable or end at any time,
			and data can be lost, so keep your own copy of anything important.
		</p>

		<h2>Liability</h2>
		<p>
			To the extent the law allows, the operator is not liable for loss or damage caused by using
			the service or being unable to use it. Nothing in these terms limits liability that cannot be
			limited by law, or your rights as a consumer.
		</p>

		<h2>Ending your use of the service</h2>
		<p>
			You can stop at any time by deleting your account from the Account page. The operator can
			deactivate an account that breaks these terms or endangers the service, and will tell you why
			where possible.
		</p>

		<h2>Complaints</h2>
		<p>
			Send complaints to <ContactLink />, describing the problem. You will get an answer within 14
			days.
		</p>

		<h2>Changes to these terms</h2>
		<p>
			Changes are published on this page with a new date, and significant changes at least 14 days
			before they apply. If you do not accept them, you can delete your account.
		</p>

		<h2>Governing law</h2>
		<p>
			These terms are governed by Polish law. If you are a consumer, you keep the protection of the
			mandatory laws of the country where you live.
		</p>
	</PublicDocument>
);

export default TermsPage;
