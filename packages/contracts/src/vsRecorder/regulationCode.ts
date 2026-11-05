/** The regulation of VS Recorder's "VGC 2026 Regulation M-C" as the app writes it ("M-C"). */
export const regulationCode = (regulation: string | null) =>
	regulation ? (/Regulation\s+(\S+)\s*$/i.exec(regulation)?.[1]?.toUpperCase() ?? null) : null;
