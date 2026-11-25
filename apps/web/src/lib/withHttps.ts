/** A link as typed, with https:// when it has no protocol, e.g. "pokepast.es/…". */
export const withHttps = (link: string) => (/^https?:\/\//i.test(link) ? link : `https://${link}`);
