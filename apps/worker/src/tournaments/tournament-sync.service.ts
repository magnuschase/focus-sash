import { Inject, Injectable } from '@nestjs/common';
import {
	isLimitlessTournamentFinished,
	limitlessSpeciesId,
	toLimitlessRounds,
} from '@focus-sash/integrations';
import type { IClock } from '../clock/Clock.interface';
import { CLOCK } from '../clock/clock.provider';
import type { ILimitlessSource } from './LimitlessSource.interface';
import { toRoundMatch } from './toRoundMatch';
import { LIMITLESS_SOURCE } from './tournaments.tokens';
import { TournamentsRepository } from './tournaments.repository';
import type { RoundSync } from './RoundSync.type';

/** What a sync did with a round. */
export type RoundOutcome = 'IMPORTED' | 'SKIPPED' | 'FAILED';

export interface ISyncProgress {
	/** The user's finished rounds, once known. */
	onTotal?: (total: number) => Promise<void>;
	onRound?: (outcome: RoundOutcome) => Promise<void>;
}

/** Thrown when the entry to sync is gone, e.g. the user deleted their account meanwhile. */
export class EntryNotFound extends Error {}

/**
 * Brings a user's entry of a Limitless tournament up to date: the tournament (phases, players,
 * whether it is over), the user's record and placing, and every finished round they played: new
 * ones become matches, imported ones follow what Limitless says now unless the user changed what
 * Limitless gives (then Limitless's version waits for them, business rule 3). A finished tournament
 * is not followed any more.
 */
@Injectable()
export class TournamentSyncService {
	constructor(
		private readonly tournamentsRepository: TournamentsRepository,
		@Inject(LIMITLESS_SOURCE) private readonly limitless: ILimitlessSource,
		@Inject(CLOCK) private readonly clock: IClock
	) {}

	async sync(userId: string, tournamentId: string, progress: ISyncProgress = {}) {
		const entry = await this.tournamentsRepository.findEntry(userId, tournamentId);
		if (!entry) {
			throw new EntryNotFound(`No entry of ${userId} in ${tournamentId}`);
		}
		const [details, standings, pairings] = await Promise.all([
			this.limitless.details(entry.externalId),
			this.limitless.standings(entry.externalId),
			this.limitless.pairings(entry.externalId),
		]);
		const now = this.clock.now();
		const finished = isLimitlessTournamentFinished(details.phases, pairings);
		await this.tournamentsRepository.updateTournament(tournamentId, {
			name: details.name,
			players: details.players,
			phases: details.phases,
			finishedAt: finished ? (entry.finishedAt ?? now) : null,
			syncedAt: now,
		});
		const me = standings.find(
			(standing) => standing.player.toLowerCase() === entry.player.toLowerCase()
		);
		await this.tournamentsRepository.updateEntry(userId, tournamentId, {
			...(me
				? {
						placing: me.placing,
						wins: me.record.wins,
						losses: me.record.losses,
						ties: me.record.ties,
						droppedRound: me.drop,
					}
				: {}),
			...(finished ? { followed: false } : {}),
			syncedAt: now,
		});

		const rounds = toLimitlessRounds(pairings, entry.player, details.phases);
		await progress.onTotal?.(rounds.length);
		const sheets = new Map(standings.map((standing) => [standing.player.toLowerCase(), standing]));
		const [imported, known] = await Promise.all([
			this.tournamentsRepository.findImportedRounds(userId, tournamentId),
			this.tournamentsRepository.findKnownSpecies(
				standings.flatMap((standing) =>
					(standing.decklist ?? []).map((member) => limitlessSpeciesId(member.id))
				)
			),
		]);
		// Rounds are labelled and timed by the tournament as Limitless has it now.
		const current = { ...entry, name: details.name, startsAt: new Date(details.date) };
		const counts = { IMPORTED: 0, SKIPPED: 0, FAILED: 0 };
		/** What became of the rounds imported before. */
		const changes: Record<RoundSync, number> = { UNCHANGED: 0, UPDATED: 0, TO_REVIEW: 0 };
		for (const [order, round] of rounds.entries()) {
			const match = toRoundMatch(
				current,
				round,
				order,
				sheets.get(round.opponent.toLowerCase()),
				known
			);
			// eslint-disable-next-line no-await-in-loop -- rounds are stored in order, one at a time
			const outcome = await (
				imported.has(round.key)
					? this.tournamentsRepository.syncRound(match).then((synced): RoundOutcome => {
							changes[synced] += 1;
							return synced === 'UPDATED' ? 'IMPORTED' : 'SKIPPED';
						})
					: this.tournamentsRepository
							.saveRound(match)
							.then((saved): RoundOutcome => (saved ? 'IMPORTED' : 'SKIPPED'))
			).catch((): RoundOutcome => 'FAILED');
			counts[outcome] += 1;
			// eslint-disable-next-line no-await-in-loop -- progress follows the rounds in order
			await progress.onRound?.(outcome);
		}
		return { total: rounds.length, finished, ...counts, changes };
	}
}
