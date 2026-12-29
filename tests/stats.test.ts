import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { HeadingCache, ListItemCache } from 'obsidian';
import type { OutlineHeading } from '../src/headings';
import { countNoteStats, countSectionStats } from '../src/stats';

const OPTIONS = {
	countUnit: 'characters' as const,
	includeMarkdownInCharCount: true,
	includeHeadingInCharCount: true,
};

function cacheHeading(
	heading: string,
	level: number,
	line: number,
): HeadingCache {
	return {
		heading,
		level,
		position: {
			start: { line, col: 0, offset: 0 },
			end: { line, col: heading.length, offset: 0 },
		},
	};
}

function outlineFrom(headings: HeadingCache[]): OutlineHeading[] {
	return headings.map((heading, index) => ({
		heading: heading.heading,
		level: heading.level,
		line: heading.position.start.line,
		index,
	}));
}

function taskItem(line: number, task = ' '): ListItemCache {
	return {
		task,
		position: {
			start: { line, col: 0, offset: 0 },
			end: { line, col: 10, offset: 0 },
		},
		parent: -1,
	};
}

describe('note stats', () => {
	it('counts the whole note once instead of summing nested sections', () => {
		const content = [
			'intro text',
			'# Parent',
			'parent body',
			'## Child',
			'child body',
		].join('\n');
		const headings = [
			cacheHeading('Parent', 1, 1),
			cacheHeading('Child', 2, 3),
		];
		const outline = outlineFrom(headings);
		const sectionStats = countSectionStats(
			content,
			headings,
			undefined,
			outline,
			OPTIONS,
		);
		const noteStats = countNoteStats(content, headings, undefined, OPTIONS);
		const parentCount = sectionStats.get(0)?.charCount ?? 0;
		const childCount = sectionStats.get(1)?.charCount ?? 0;

		assert.ok(parentCount + childCount > noteStats.charCount);
		assert.equal(noteStats.headingCount, 2);
	});

	it('includes body text that appears before the first heading', () => {
		const withPreface = 'preface\n# Title\nbody';
		const withoutPreface = '# Title\nbody';
		const headings = [cacheHeading('Title', 1, 1)];
		const withPrefaceStats = countNoteStats(
			withPreface,
			headings,
			undefined,
			OPTIONS,
		);
		const withoutPrefaceStats = countNoteStats(
			withoutPreface,
			[cacheHeading('Title', 1, 0)],
			undefined,
			OPTIONS,
		);

		assert.ok(withPrefaceStats.charCount > withoutPrefaceStats.charCount);
	});

	it('counts characters and unfinished tasks when a note has no headings', () => {
		const content = 'plain note\n- [ ] todo\n- [x] done';
		const listItems = [taskItem(1), taskItem(2, 'x')];
		const stats = countNoteStats(content, [], listItems, OPTIONS);

		assert.equal(stats.headingCount, 0);
		assert.equal(stats.unfinishedTasks, 1);
		assert.ok(stats.charCount > 0);
	});

	it('does not change note totals when only visible headings are filtered', () => {
		const content = '# One\nalpha\n# Two\nbeta';
		const headings = [cacheHeading('One', 1, 0), cacheHeading('Two', 1, 2)];
		const allStats = countNoteStats(content, headings, undefined, OPTIONS);
		const visibleOnly = outlineFrom(headings).filter(
			(heading) => heading.heading === 'One',
		);
		countSectionStats(content, headings, undefined, visibleOnly, OPTIONS);
		const again = countNoteStats(content, headings, undefined, OPTIONS);

		assert.deepEqual(again, allStats);
	});
});
