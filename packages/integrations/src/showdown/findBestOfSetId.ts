// "|uhtml|bestof|<h2><strong>Game 2</strong> of <a href="/game-bestof3-<format>-<number>">a best-of-3</a></h2>"
const BEST_OF_LINK = /^\|uhtml\|bestof\|.*href="\/game-(bestof3-[a-z0-9]+-\d+)"/m;

/** The id Showdown gives a whole Bo3 set; every game of the set links to it. Null for Bo1 games. */
export const findBestOfSetId = (log: string): string | null => BEST_OF_LINK.exec(log)?.[1] ?? null;
