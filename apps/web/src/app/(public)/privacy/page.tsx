import type { Metadata } from 'next';
import { ContactLink } from '@/components/Public/ContactLink';
import { OperatorIdentity } from '@/components/Public/OperatorIdentity';
import { PublicDocument } from '@/components/Public/PublicDocument';

export const metadata: Metadata = {
	title: 'Privacy Policy',
	description: 'What personal data Focus Sash handles, why, and what you can do about it.',
};

const PrivacyPage = () => (
	<PublicDocument title='Privacy Policy' updated='28 December 2026'>
		<p>
			This page explains what personal data Focus Sash handles, why, who else receives it and what
			you can do about it.
		</p>

		<h2>Who runs Focus Sash</h2>
		<p>
			Focus Sash is a free, non-commercial project run by <OperatorIdentity />, who is the
			controller of your personal data under the GDPR. For anything about your data, write to{' '}
			<ContactLink /> or to the address above.
		</p>

		<h2>What is collected</h2>
		<ul>
			<li>
				<strong>Your account:</strong> name, e-mail address, password (stored only as a salted
				hash), role, account status and when the account was created.
			</li>
			<li>
				<strong>Discord sign-in, if you use it:</strong> your Discord account ID, name, e-mail
				address and avatar, and the tokens Discord issues for that sign-in.
			</li>
			<li>
				<strong>What you add:</strong> teams, your player names on other platforms, matches and
				games, notes, plans, archetypes, tags, damage calculations you save and the imports you run.
			</li>
			<li>
				<strong>Technical data:</strong> the IP address and browser saved with each sign-in session,
				and server logs of requests (IP address, browser, address requested, time and result).
			</li>
			<li>
				<strong>Other players:</strong> replays and tournament results you import can contain the
				public usernames, full names and teams of your opponents.
			</li>
		</ul>
		<p>
			Focus Sash has no analytics, advertising or tracking, sends no marketing e-mail and does not
			sell your data. It only e-mails you about your account: to confirm your address, to reset your
			password, and when someone signs up with an address that already has an account. What you add
			is not shown to other users. Admins can see your name, e-mail address, role and account status
			in order to run the site, and the operator can access the database when maintaining it.
		</p>

		<h2>Why it is used</h2>
		<ul>
			<li>
				<strong>Running your account and the features you use:</strong> needed to provide the
				service you signed up for (Article 6(1)(b) GDPR).
			</li>
			<li>
				<strong>Keeping the service secure and recoverable,</strong> through confirmed e-mail
				addresses, sessions, logs and backups: legitimate interest in protecting the service and
				your data (Article 6(1)(f) GDPR).
			</li>
			<li>
				<strong>Showing opponents from what you import:</strong> legitimate interest in letting you
				review your own games (Article 6(1)(f) GDPR).
			</li>
			<li>
				<strong>Answering your messages:</strong> legitimate interest in replying to you (Article
				6(1)(f) GDPR).
			</li>
		</ul>
		<p>
			You do not have to give any data, but the service cannot work without an account. No decisions
			with legal or similarly significant effects are made automatically.
		</p>

		<h2>Cookies and browser storage</h2>
		<p>
			Focus Sash only stores on your device what it needs to work and what you choose, nothing that
			tracks you, so it does not ask for cookie consent.
		</p>
		<ul>
			<li>A session cookie keeps you signed in, for up to 7 days after you last use the site.</li>
			<li>A short-lived cookie protects the Discord sign-in while it is in progress.</li>
			<li>
				Your browser&apos;s local storage holds unsaved notebook drafts, collapsed planner sections,
				how the planner shows its teams, the calculator&apos;s opponent slots and whether the
				background follows your mouse. These stay on your device.
			</li>
			<li>
				Once you download a team sheet, local storage also keeps the player details you put on it
				(such as your name, Player ID and date of birth) for the next one. The sheet is made in your
				browser, so they are never sent to us, and they are deleted when you sign out, when your
				session ends and when the sign-in page opens.
			</li>
			<li>
				So that it opens without a network, your browser keeps a copy of what you last saw while
				signed in (in IndexedDB) and of the pages you opened (in the cache of the site&apos;s
				service worker). This copy is never sent anywhere. It is deleted when you sign out, when
				your session ends and when the sign-in page opens, and it is not used once you have not
				opened Focus Sash for 7 days. On a device others use too, sign out when you are done.
			</li>
			<li>
				The site&apos;s own code and images are kept by the service worker too, so it opens offline;
				they hold no personal data.
			</li>
			<li>Cloudflare may set a strictly necessary security cookie of its own.</li>
		</ul>

		<h2>Who else receives data</h2>
		<ul>
			<li>
				<strong>Mikrus (mikr.us)</strong> hosts the server and the database in Finland. Its mail
				server also sends the e-mails about your account, so it handles your e-mail address and what
				they say.
			</li>
			<li>
				<strong>Cloudflare</strong> sits in front of the site, so all traffic, including your IP
				address, passes through it. Cloudflare can process data outside the EU under safeguards such
				as the EU Standard Contractual Clauses.
			</li>
			<li>
				<strong>Discord</strong> handles your sign-in if you choose to use it.
			</li>
			<li>
				<strong>Pokémon Showdown:</strong> your browser loads Pokémon sprites and item icons
				directly from it, so it sees your IP address.
			</li>
			<li>
				<strong>Services you import from:</strong> when you import, the server asks Pokémon
				Showdown, Pokepaste, Limitless, Pokedata or VS Recorder for the link, player name or code
				you entered. It does not send them your account details.
			</li>
		</ul>

		<h2>How long data is kept</h2>
		<ul>
			<li>
				<strong>Your account and what you add:</strong> until you delete them or your account.
			</li>
			<li>
				<strong>An account whose e-mail address is never confirmed:</strong> deleted 7 days after
				the sign-up, at the next daily clean-up.
			</li>
			<li>
				<strong>Sign-in sessions:</strong> until you sign out or delete your account. A session
				stops working 7 days after it was last used.
			</li>
			<li>
				<strong>The offline copy on your device:</strong> until you sign out or your session ends;
				it is not used after 7 days without opening Focus Sash.
			</li>
			<li>
				<strong>Server logs:</strong> limited to 30 MB for each part of the service, and cleared
				whenever the service is updated.
			</li>
			<li>
				<strong>Backups:</strong> daily copies of the database and a copy from before each update.
				Data you delete can remain in them for up to 8 days.
			</li>
		</ul>

		<h2>Deleting your account</h2>
		<p>
			You can delete your account at any time from the Account page, using Delete account. Your
			account, teams, matches, notes, plans and imports are deleted immediately. Admin accounts have
			to be made regular users first. Shared information that is not personal, such as the Pokémon
			database and public tournament details, remains.
		</p>

		<h2>Your rights</h2>
		<p>
			Under the GDPR you can ask for access to your data, its correction or erasure, restriction of
			its processing and a copy in a portable format, and you can object to processing based on
			legitimate interest. Write to <ContactLink /> and you will get an answer within one month. You
			can also export a team and everything noted about it from the app at any time.
		</p>
		<p>
			You can complain to the President of the Personal Data Protection Office in Poland (
			<a href='https://uodo.gov.pl'>uodo.gov.pl</a>) or to the data protection authority of your
			country.
		</p>

		<h2>Security</h2>
		<p>
			Passwords are stored only as salted hashes, your browser connects to Cloudflare over HTTPS,
			and the database and its backups cannot be reached directly from the internet. No online
			service can be perfectly secure, so please use a password you do not use anywhere else.
		</p>

		<h2>Children</h2>
		<p>
			Focus Sash is not meant for people under 16. If you believe a child under 16 has created an
			account, write to <ContactLink /> and it will be deleted.
		</p>

		<h2>Changes to this policy</h2>
		<p>When this policy changes, the new version is published here with a new date.</p>
	</PublicDocument>
);

export default PrivacyPage;
