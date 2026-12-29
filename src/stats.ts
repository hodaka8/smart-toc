import type { HeadingCache, ListItemCache } from 'obsidian';
import type { OutlineHeading } from './headings';
import type { CountUnit } from './settings';

export interface CountOptions {
	countUnit: CountUnit;
	includeMarkdownInCharCount: boolean;
	includeHeadingInCharCount: boolean;
}

export interface SectionStats {
	charCount: number;
	unfinishedTasks: number;
}

export interface NoteStats {
	charCount: number;
	headingCount: number;
	unfinishedTasks: number;
}

export function countSectionStats(
	content: string,
	allHeadings: HeadingCache[],
	listItems: ListItemCache[] | undefined,
	visibleHeadings: OutlineHeading[],
	options: CountOptions,
): Map<number, SectionStats> {
	const lines = content.split(/\r?\n/);
	const lastLine = Math.max(lines.length - 1, 0);
	const stats = new Map<number, SectionStats>();

	for (const heading of visibleHeadings) {
		const endLine = sectionEndLine(allHeadings, heading.index, lastLine);
		const startLine = sectionStartLine(
			lines,
			allHeadings,
			heading,
			options.includeHeadingInCharCount,
		);
		const sectionText =
			startLine > endLine
				? ''
				: lines.slice(startLine, endLine + 1).join('\n');
		stats.set(heading.index, {
			charCount: countSection(sectionText, options),
			unfinishedTasks: countUnfinishedTasks(
				listItems,
				heading.line,
				endLine,
			),
		});
	}

	return stats;
}

export function countNoteStats(
	content: string,
	allHeadings: HeadingCache[],
	listItems: ListItemCache[] | undefined,
	options: CountOptions,
): NoteStats {
	const lines = content.split(/\r?\n/);
	const lastLine = Math.max(lines.length - 1, 0);
	const noteText = options.includeHeadingInCharCount
		? content
		: omitHeadingLines(lines, allHeadings).join('\n');

	return {
		charCount: countSection(noteText, options),
		headingCount: allHeadings.length,
		unfinishedTasks: countUnfinishedTasks(listItems, 0, lastLine),
	};
}

function omitHeadingLines(
	lines: string[],
	allHeadings: HeadingCache[],
): string[] {
	const skip = new Set<number>();

	for (const heading of allHeadings) {
		const start = heading.position.start.line;
		const end = heading.position.end.line;
		for (let line = start; line <= end; line++) {
			skip.add(line);
		}
		if (end <= start && isSetextUnderline(lines[start + 1])) {
			skip.add(start + 1);
		}
	}

	return lines.filter((_, index) => !skip.has(index));
}

function sectionStartLine(
	lines: string[],
	allHeadings: HeadingCache[],
	heading: OutlineHeading,
	includeHeading: boolean,
): number {
	if (includeHeading) {
		return heading.line;
	}

	const cacheHeading = allHeadings[heading.index];
	const headingEnd = cacheHeading?.position.end.line ?? heading.line;
	if (headingEnd > heading.line) {
		return headingEnd + 1;
	}

	if (isSetextUnderline(lines[heading.line + 1])) {
		return heading.line + 2;
	}

	return heading.line + 1;
}

function sectionEndLine(
	headings: HeadingCache[],
	index: number,
	lastLine: number,
): number {
	const current = headings[index];
	if (!current) {
		return lastLine;
	}

	for (let i = index + 1; i < headings.length; i++) {
		const next = headings[i];
		if (next && next.level <= current.level) {
			return Math.max(next.position.start.line - 1, current.position.start.line);
		}
	}

	return lastLine;
}

function countSection(text: string, options: CountOptions): number {
	const source = options.includeMarkdownInCharCount
		? text
		: stripMarkdown(text);

	if (options.countUnit === 'words') {
		return countWords(source);
	}

	return countChars(source);
}

function countChars(text: string): number {
	return [...text.replace(/\s+/g, '')].length;
}

function countWords(text: string): number {
	const words = text.trim().split(/\s+/).filter((word) => word.length > 0);
	return words.length;
}

function countUnfinishedTasks(
	listItems: ListItemCache[] | undefined,
	startLine: number,
	endLine: number,
): number {
	if (!listItems) {
		return 0;
	}

	return listItems.filter((item) => {
		const line = item.position.start.line;
		return item.task === ' ' && line >= startLine && line <= endLine;
	}).length;
}

function isSetextUnderline(line: string | undefined): boolean {
	return !!line && /^\s{0,3}(?:=+|-+)\s*$/.test(line);
}

function stripMarkdown(text: string): string {
	let result = text.replace(/\r\n/g, '\n');

	result = result.replace(/^```[^\n]*$/gm, '');
	result = result.replace(/^~~~[^\n]*$/gm, '');
	result = result.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
	result = result.replace(/!\[([^\]]*)\]\[[^\]]*\]/g, '$1');
	result = result.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
	result = result.replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1');
	result = result.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2');
	result = result.replace(/\[\[([^\]]+)\]\]/g, '$1');
	result = result.replace(/<((?:https?:\/\/|mailto:)[^>\s]+)>/gi, '$1');
	result = result.replace(/<\/?[a-zA-Z][^>]*>/g, '');

	result = result
		.split('\n')
		.map((line) => stripMarkdownLine(line))
		.join('\n');

	result = result.replace(/`([^`]+)`/g, '$1');
	result = result.replace(/\*\*([^*]+)\*\*/g, '$1');
	result = result.replace(/__([^_]+)__/g, '$1');
	result = result.replace(/~~([^~]+)~~/g, '$1');
	result = result.replace(/\*([^*]+)\*/g, '$1');
	result = result.replace(/_([^_]+)_/g, '$1');

	return result;
}

function stripMarkdownLine(line: string): string {
	let next = line;
	next = next.replace(/^\s{0,3}#{1,6}\s+/, '');
	next = next.replace(/\s+#+\s*$/, '');

	if (isSetextUnderline(next) || isHorizontalRule(next) || isTableDivider(next)) {
		return '';
	}

	next = next.replace(/^\s{0,3}(?:>\s?)+/, '');
	next = next.replace(/^\s{0,3}(?:[-*+]|\d+[.)])\s+/, '');
	next = next.replace(/^\s*\[[^\]]\]\s+/, '');
	next = next.replace(/\|/g, ' ');
	return next;
}

function isHorizontalRule(line: string): boolean {
	return /^\s{0,3}(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/.test(line);
}

function isTableDivider(line: string): boolean {
	return /^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/.test(line);
}
