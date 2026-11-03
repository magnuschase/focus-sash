import { redirect } from 'next/navigation';

/** Usage lives in the team workspace. */
const UsagePage = () => redirect('/team/usage');

export default UsagePage;
