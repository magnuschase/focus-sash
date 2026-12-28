-- Turns a throwaway copy of the database into one account's demo data that is safe to film. Never run it on a
-- real database.
--
--   psql -v account=<the account's e-mail> -v team=<the team's name> -d <the copy> < clean.sql
--
-- It works by replacing, not by looking for bad words: every free text, name, link and id is emptied or
-- rewritten first, and only the texts written in this file come back. Statistics are the account's own.
\set ON_ERROR_STOP on
begin;

-- One account and one team of it.
delete from users where email <> :'account';
delete from teams where name <> :'team';
delete from tournaments t
where not exists (select 1 from tournament_entries e where e.tournament_id = t.id)
	and not exists (select 1 from matches m where m.tournament_id = t.id);
delete from replays r where not exists (select 1 from games g where g.replay_id = r.id);

-- Sign-in data, and everything an import or a replay remembers about where it came from.
delete from sessions;
delete from verifications;
delete from accounts;
delete from import_jobs;
delete from match_revisions;
update users set name = 'Trainer', email = 'demo@focus-sash.test', image = null, role = 'user';

-- Opponents: one number for each name, so sets and rematches still belong together.
create temp table rivals as
select opponent_name as original, 'Rival ' || row_number() over (order by min(played_at), opponent_name) as alias
from matches group by opponent_name;

-- Replays: no id, link, password, log or player names; what the statistics need stays.
create temp table replay_ids as
select r.id as original, 'demo-' || row_number() over (order by r.uploaded_at, r.id) as alias from replays r;
create temp table replay_rivals as
select distinct on (g.replay_id) g.replay_id, rivals.original, rivals.alias
from games g join matches m on m.id = g.match_id join rivals on rivals.original = m.opponent_name
where g.replay_id is not null;
update replays r set
	password = null,
	best_of_set_id = null,
	log = '',
	players = array['Trainer', x.alias],
	raw = r.raw || jsonb_build_object(
		'url', '',
		'p1', case when lower(regexp_replace(r.raw->>'p1', '[^A-Za-z0-9]', '', 'g')) = lower(regexp_replace(x.original, '[^A-Za-z0-9]', '', 'g')) then x.alias else 'Trainer' end,
		'p2', case when lower(regexp_replace(r.raw->>'p1', '[^A-Za-z0-9]', '', 'g')) = lower(regexp_replace(x.original, '[^A-Za-z0-9]', '', 'g')) then 'Trainer' else x.alias end
	)
from replay_rivals x where x.replay_id = r.id;
alter table games drop constraint games_replay_id_replays_id_fk;
update games g set replay_id = i.alias from replay_ids i where i.original = g.replay_id;
update replays r set id = i.alias from replay_ids i where i.original = r.id;
alter table games add constraint games_replay_id_replays_id_fk
	foreign key (replay_id) references replays (id) on delete set null;

-- Dates move together by a fixed number of days, so no game can be looked up by when it was played.
update matches set played_at = played_at + interval '29 days', created_at = played_at + interval '29 days', updated_at = played_at + interval '29 days';
update games set played_at = played_at + interval '29 days', reviewed_at = reviewed_at + interval '29 days';
update replays set uploaded_at = uploaded_at + interval '29 days';

-- Matches and games: no notes, videos or what the tournament's site said.
update matches m set
	opponent_name = rivals.alias,
	notes = '',
	source_state = null,
	source_proposal = null,
	version = 1,
	round_label = case
		when round_label is null then null
		when round_label ~* 'regional' then 'Regional Championship · ' || coalesce(substring(round_label from 'R\d+$'), 'Swiss')
		when round_label ~* 'challenge' then 'League Challenge · ' || coalesce(substring(round_label from 'R\d+$'), 'Swiss')
		when round_label ~* '(swiss R\d+|top \d+|finals?)' then 'Weekly Cup · ' || initcap(substring(round_label from '(?i)(swiss R\d+|top \d+|finals?)'))
		else 'Friendly set'
	end
from rivals where rivals.original = m.opponent_name;
update games set notes = '', video_url = null;

-- Tournaments: the results stay, what they are called and where they were does not.
update tournaments t set
	name = 'Weekly Cup #' || n.rank,
	organizer = 'Community',
	external_id = lpad(n.rank::text, 24, '0'),
	url = 'https://example.com/tournament/' || n.rank,
	starts_at = starts_at + interval '29 days',
	finished_at = finished_at + interval '29 days',
	synced_at = starts_at + interval '29 days'
from (select id, row_number() over (order by starts_at) as rank from tournaments) n where n.id = t.id;
update matches m set round_label = t.name || substring(m.round_label from ' · .*$')
from tournaments t where t.id = m.tournament_id;
update tournament_entries set player = 'trainer', player_name = 'Trainer', synced_at = synced_at + interval '29 days';

-- The account's own names, and only the archetypes that are named after how a team plays.
delete from player_aliases;
insert into player_aliases (user_id, platform, handle) select id, 'SHOWDOWN', 'Trainer' from users;
insert into player_aliases (user_id, platform, handle) select id, 'LIMITLESS', 'Trainer' from users;
update archetypes set description = '', name = case name
	when 'anty-meta' then 'anti-meta' when 'zard-froslass' then 'charizard-froslass'
	when 'tr' then 'trick-room' when 'floette-dnite' then 'floette-dragonite' else name end;
delete from archetypes where name not in (
	'anti-meta', 'balance', 'big6', 'charizard-froslass', 'delphox-balance', 'double-weather', 'drampa',
	'fake-out-bros', 'floette-dragonite', 'hyper-offence', 'offence', 'perish', 'psyspam', 'rain', 'sand', 'snow',
	'staraichu', 'sun', 'toxic-stall', 'trick-room'
);

-- The team keeps its name and its six: it is the one the video is about. Its paste is not linked.
update teams set paste_url = null, linked_paste_text = null, updated_at = now();

-- The planner: opposing teams get a name for what they are. The notes that can be read in the video are the
-- account's own, without names and links; the others are left out.
delete from matchup_plan_links;
update planned_opponents set notes = '', paste_url = null, source_match_id = null, name = 'Planned team ' || (position + 1);
update matchup_plans set notes = '';
create temp table planned_names (position int, name text, notes text);
insert into planned_names values
	(0, 'Swampert DoubleWeather', E'-2 32+ SpA Venusaur Leaf Storm vs. 2 HP / 0 SpD Mega Swampert: 192-228 (108.4 - 128.8%) -- guaranteed OHKO\n\nOur zard should be faster, they should play zard + grimm + venu + arch. We need to play defensively with chomp until screens pass. Setup endgame.'),
	(1, 'Mirror (bulkier zard, speedier arch)', ''),
	(2, 'Runerigus SunRain', ''),
	(3, 'Golisopod Rain', ''),
	(4, 'Armarouge Trick Room', ''),
	(5, 'Mega Camerupt Trick Room', ''),
	(6, 'Big 6 · Sneasler', ''),
	(7, 'Big 6 · Floette', ''),
	(8, 'Big 6 · Salamence', ''),
	(9, 'Delphox Setup', ''),
	(10, 'Floette + Dragonite Balance', ''),
	(11, 'Floette + Salamence Balance', ''),
	(12, 'Floette + Mega Raichu Y', ''),
	(13, 'Floette + Mega Garchomp', ''),
	(14, 'Charizard + Garchomp Z', ''),
	(15, 'Milotic Sand', ''),
	(16, 'Corviknight Sand', ''),
	(17, 'Salamence Sand', ''),
	(18, 'Glimmora Sand', ''),
	(19, 'Hippowdon Perish Trap', ''),
	(20, 'Kommo-o Perish Trap', ''),
	(21, 'Swampert Perish Trap', ''),
	(22, 'Snow Perish Trap', ''),
	(23, 'Floette Perish Trap', ''),
	(24, 'Delphox + Garchomp Z Offense', ''),
	(25, 'Staraptor + Raichu', ''),
	(26, 'Staraptor + Raichu + Milotic', ''),
	(27, 'Froslass + Salamence', ''),
	(28, 'Toxapex Stall', ''),
	(29, 'Aerodactyl + Charizard', '');
update planned_opponents p set name = n.name, notes = n.notes from planned_names n
where n.position = (select count(*) from planned_opponents q where q.position < p.position);
create temp table plan_notes (position int, plan int, notes text);
insert into plan_notes values
	(0, 0, E'Play defensively with chomp until screens pass. Setup endgame. Venu at -2 kills mega Swampert.\nsleep powder the zard, protect our own zard, and we should be fine'),
	(1, 0, E'Gameplan:\n- T1: Sleep Powder -> Zards + Heat Wave (burn 1 turn of sleep)\n- T2: Sludge Bomb Venu + Heat Wave\n\nGet rid of garchomp, matchup is way easier with scarf chomp or runerigus or swampert.'),
	(2, 0, E'Gameplan:\n- T1: Sleep Powder -> Zards + Heat Wave (burn 1 turn of sleep)\n- T2: Sludge Bomb Venu + Heat Wave');
update matchup_plans m set notes = n.notes from plan_notes n, planned_opponents p
where p.id = m.planned_opponent_id
	and n.position = (select count(*) from planned_opponents q where q.position < p.position)
	and n.plan = (select count(*) from matchup_plans q where q.planned_opponent_id = p.id and q.position < m.position);
-- A plan without a note of its own says nothing else.
update planned_opponents set created_at = now(), updated_at = now(), version = 1;

commit;
