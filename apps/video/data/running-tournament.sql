-- One staged row for the tournaments scene, run after `clean.sql`: the regional's hand-noted rounds as an official
-- tournament that is still running, so its live sync can be switched on.
\set ON_ERROR_STOP on
begin;
insert into tournaments (source, external_id, name, format_id, starts_at, players, organizer, url, phases, synced_at)
select 'POKEDATA', 'demo-regional', 'Regional Championship', t.format_id, now() - interval '9 hours', 512, 'Official',
	'https://example.com/tournament/regional', '[]'::jsonb, now()
from teams t limit 1;
insert into tournament_entries (user_id, tournament_id, team_id, player, player_name, followed, wins, losses, ties, synced_at)
select t.user_id, e.id, t.id, 'trainer', 'Trainer', false, 5, 3, 0, now()
from teams t, tournaments e where e.external_id = 'demo-regional' limit 1;
update matches set
	tournament_id = (select id from tournaments where external_id = 'demo-regional'),
	tournament_round_key = substring(round_label from 'R(\d+)$')
where round_label like 'Regional Championship%';
commit;
