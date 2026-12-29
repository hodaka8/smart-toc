import type { App, HeadingCache, TFile } from 'obsidian';

export interface OutlineHeading {
	heading: string;
	level: number;
	line: number;
	index: number;
}

/** Normalize full-width and half-width differences for filtering only. */
export function normalizeHeadingText(text: string): string {
	return text.normalize('NFKC').toLowerCase();
}

export function getOutlineHeadings(
	app: App,
	file: TFile,
	maxDepth: number,
): OutlineHeading[] {
	const cache = app.metadataCache.getFileCache(file);
	const headings = cache?.headings ?? [];

	return headings
		.map((heading, index) => toOutlineHeading(heading, index))
		.filter((heading) => heading.level <= maxDepth);
}

function toOutlineHeading(heading: HeadingCache, index: number): OutlineHeading {
	return {
		heading: heading.heading,
		level: heading.level,
		line: heading.position.start.line,
		index,
	};
}

export function headingMatchesFilter(
	heading: OutlineHeading,
	filter: string,
): boolean {
	const needle = normalizeHeadingText(filter.trim());
	if (!needle) {
		return true;
	}
	return normalizeHeadingText(heading.heading).includes(needle);
}
