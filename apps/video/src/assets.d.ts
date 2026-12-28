declare module '*.png' {
	const url: string;
	export default url;
}

declare module '*.pdf' {
	const url: string;
	export default url;
}

declare module '*.ttf' {
	const url: string;
	export default url;
}

declare module 'pdfjs-dist/build/pdf.worker.mjs' {
	export const WorkerMessageHandler: object;
}
