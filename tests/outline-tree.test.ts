import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { OutlineHeading } from '../src/headings';
import {
	buildOutlineTree,
	collectSearchVisibleIndexes,
	findVisibleHighlightIndex,
	getOutlineDepth,
	getVisibleHeadings,
} from '../src/outline-tree';

function heading(
	index: number,
	level: number,
	text: string,
	line = index,
): OutlineHeading {
	return { heading: text, level, line, index };
}

describe('outline tree', () => {
	it('nests headings by the nearest shallower parent', () => {
		const headings = [
			heading(0, 1, 'A'),
			heading(1, 2, 'B'),
			heading(2, 3, 'C'),
			heading(3, 2, 'D'),
		];
		const tree = buildOutlineTree(headings);

		assert.equal(tree.get(0)?.parentIndex, null);
		assert.deepEqual(tree.get(0)?.childIndexes, [1, 3]);
		assert.equal(tree.get(1)?.parentIndex, 0);
		assert.equal(tree.get(2)?.parentIndex, 1);
		assert.equal(tree.get(3)?.parentIndex, 0);
	});

	it('measures indent depth from displayed parents rather than heading level', () => {
		const headings = [heading(0, 2, 'Section'), heading(1, 4, 'Detail')];
		const tree = buildOutlineTree(headings);

		assert.equal(getOutlineDepth(tree, 0), 0);
		assert.equal(getOutlineDepth(tree, 1), 1);
	});

	it('treats a skipped level as a child of the previous shallower heading', () => {
		const headings = [heading(0, 2, 'Section'), heading(1, 4, 'Detail')];
		const tree = buildOutlineTree(headings);

		assert.equal(tree.get(1)?.parentIndex, 0);
		assert.deepEqual(tree.get(0)?.childIndexes, [1]);
	});

	it('keeps duplicate heading names as separate nodes', () => {
		const headings = [
			heading(0, 1, 'Notes'),
			heading(1, 2, 'Notes'),
			heading(2, 1, 'Notes'),
		];
		const tree = buildOutlineTree(headings);

		assert.equal(tree.get(1)?.parentIndex, 0);
		assert.equal(tree.get(2)?.parentIndex, null);
	});

	it('hides descendants of a collapsed heading', () => {
		const headings = [
			heading(0, 1, 'A'),
			heading(1, 2, 'B'),
			heading(2, 2, 'C'),
		];
		const tree = buildOutlineTree(headings);
		const visible = getVisibleHeadings(
			headings,
			tree,
			new Set([0]),
			null,
		);

		assert.deepEqual(
			visible.map((item) => item.index),
			[0],
		);
	});

	it('shows matching headings and their parents while searching', () => {
		const headings = [
			heading(0, 1, 'Alpha'),
			heading(1, 2, 'Beta'),
			heading(2, 3, 'Gamma'),
			heading(3, 1, 'Delta'),
		];
		const tree = buildOutlineTree(headings);
		const searchVisible = collectSearchVisibleIndexes(
			headings,
			tree,
			(item) => item.heading === 'Gamma',
		);
		const visible = getVisibleHeadings(
			headings,
			tree,
			new Set([0, 1]),
			searchVisible,
		);

		assert.deepEqual(
			visible.map((item) => item.index),
			[0, 1, 2],
		);
	});

	it('highlights the nearest visible ancestor when the current heading is collapsed', () => {
		const headings = [
			heading(0, 1, 'A'),
			heading(1, 2, 'B'),
			heading(2, 3, 'C'),
		];
		const tree = buildOutlineTree(headings);
		const highlight = findVisibleHighlightIndex(tree, 2, new Set([0]));

		assert.deepEqual(highlight, { index: 0, ancestor: true });
	});
});
