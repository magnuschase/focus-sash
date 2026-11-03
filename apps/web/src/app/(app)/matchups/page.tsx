import { redirect } from 'next/navigation';

/** Matchups live in the team workspace. */
const MatchupsPage = () => redirect('/team/matchups');

export default MatchupsPage;
