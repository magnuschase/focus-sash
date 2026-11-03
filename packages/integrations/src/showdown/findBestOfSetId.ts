// "|uhtml|bestof|<h2><strong>Game 2</strong> of <a href="/game-bestof3-<format>-<number>">a best-of-3</a></h2>";
// a private set's link ends in "-<password>pw".
const BEST_OF_LINK = /^\|uhtml\|bestof\|.*href="\/game-(bestof3-[a-z0-9]+-\d+)(?:-[a-z0-9]+pw)?"/m;

/**
 * The id Showdown gives a whole Bo3 set (without a private set's password); every game of the set
 * links to it. Null for Bo1 games.
 */
export const findBestOfSetId = (log: string): string | null => BEST_OF_LINK.exec(log)?.[1] ?? null;
