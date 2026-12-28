import type { IMailMessage } from './MailMessage.interface';

interface IMailContent {
	to: string;
	subject: string;
	/** Paragraphs above the link. */
	intro: string[];
	link: { label: string; url: string };
	/** Paragraphs below the link. */
	outro: string[];
}

const escapeHtml = (text: string) =>
	text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');

const paragraph = (text: string) => `<p>${escapeHtml(text)}</p>`;

/** A message around one link, as plain text and as HTML. */
export const toMailMessage = ({ to, subject, intro, link, outro }: IMailContent): IMailMessage => ({
	to,
	subject,
	text: `${[...intro, `${link.label}:\n${link.url}`, ...outro].join('\n\n')}\n\nFocus Sash\n`,
	html: [
		'<div style="max-width:480px;font-family:sans-serif;font-size:15px;line-height:1.5">',
		...intro.map(paragraph),
		`<p><a href="${escapeHtml(link.url)}">${escapeHtml(link.label)}</a></p>`,
		...outro.map(paragraph),
		'<p>Focus Sash</p>',
		'</div>',
	].join('\n'),
});
