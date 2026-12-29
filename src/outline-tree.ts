import type { OutlineHeading } from './headings';

export interface OutlineNode {
	heading: OutlineHeading;
	parentIndex: number | null;
	childIndexes: number[];
}

export function buildOutlineTree(
	headings: OutlineHeading[],
): Map<number, OutlineNode> {
	const nodes = new Map<number, OutlineNode>();
	const stack: OutlineHeading[] = [];

	for (const heading of headings) {
		while (stack.length > 0) {
			const top = stack[stack.length - 1];
			if (top && top.level < heading.level) {
				break;
			}
			stack.pop();
		}

		const parent = stack[stack.length - 1] ?? null;
		const node: OutlineNode = {
			heading,
			parentIndex: parent?.index ?? null,
			childIndexes: [],
		};
		nodes.set(heading.index, node);

		if (parent) {
			nodes.get(parent.index)?.childIndexes.push(heading.index);
		}

		stack.push(heading);
	}

	return nodes;
}

export function outlineSignature(headings: OutlineHeading[]): string {
	return headings
		.map(
			(heading) =>
				`${heading.index}:${heading.level}:${heading.line}:${heading.heading}`,
		)
		.join('|');
}

export function hasChildren(
	tree: Map<number, OutlineNode>,
	index: number,
): boolean {
	return (tree.get(index)?.childIndexes.length ?? 0) > 0;
}

export function getOutlineDepth(
	tree: Map<number, OutlineNode>,
	index: number,
): number {
	return collectAncestorIndexes(tree, index).length;
}

export function collectAncestorIndexes(
	tree: Map<number, OutlineNode>,
	index: number,
): number[] {
	const ancestors: number[] = [];
	let parentIndex = tree.get(index)?.parentIndex ?? null;

	while (parentIndex !== null) {
		ancestors.push(parentIndex);
		parentIndex = tree.get(parentIndex)?.parentIndex ?? null;
	}

	return ancestors;
}

export function collectSearchVisibleIndexes(
	headings: OutlineHeading[],
	tree: Map<number, OutlineNode>,
	matches: (heading: OutlineHeading) => boolean,
): Set<number> {
	const visible = new Set<number>();

	for (const heading of headings) {
		if (!matches(heading)) {
			continue;
		}

		visible.add(heading.index);
		for (const ancestor of collectAncestorIndexes(tree, heading.index)) {
			visible.add(ancestor);
		}
	}

	return visible;
}

export function isHiddenByCollapse(
	tree: Map<number, OutlineNode>,
	index: number,
	collapsed: Set<number>,
): boolean {
	for (const ancestor of collectAncestorIndexes(tree, index)) {
		if (collapsed.has(ancestor)) {
			return true;
		}
	}
	return false;
}

export function getVisibleHeadings(
	headings: OutlineHeading[],
	tree: Map<number, OutlineNode>,
	collapsed: Set<number>,
	searchVisible: Set<number> | null,
): OutlineHeading[] {
	return headings.filter((heading) => {
		if (searchVisible) {
			return searchVisible.has(heading.index);
		}
		return !isHiddenByCollapse(tree, heading.index, collapsed);
	});
}

export function findVisibleHighlightIndex(
	tree: Map<number, OutlineNode>,
	activeIndex: number,
	visibleIndexes: Set<number>,
): { index: number; ancestor: boolean } | null {
	if (visibleIndexes.has(activeIndex)) {
		return { index: activeIndex, ancestor: false };
	}

	for (const ancestor of collectAncestorIndexes(tree, activeIndex)) {
		if (visibleIndexes.has(ancestor)) {
			return { index: ancestor, ancestor: true };
		}
	}

	return null;
}

export function indexesWithChildren(
	tree: Map<number, OutlineNode>,
): number[] {
	const indexes: number[] = [];
	for (const node of tree.values()) {
		if (node.childIndexes.length > 0) {
			indexes.push(node.heading.index);
		}
	}
	return indexes;
}
