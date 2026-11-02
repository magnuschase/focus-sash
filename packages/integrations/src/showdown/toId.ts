/** Showdown's `toID`: lower-case, ASCII letters and digits only ("Urshifu-Rapid-Strike" → "urshifurapidstrike"). */
export const toId = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '');
