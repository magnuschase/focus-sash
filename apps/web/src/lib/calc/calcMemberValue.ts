/** The set selector's value for a member of the user's team or of the imported opponent team. */
export const calcMemberValue = (source: 'team' | 'opponent', index: number) => `${source}:${index}`;
