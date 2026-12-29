import type { OutlineHeading } from './headings';
import { outlineSignature } from './outline-tree';

interface StoredCollapse {
	signature: string;
	collapsed: Set<number>;
}

export class CollapseState {
	private readonly byPath = new Map<string, StoredCollapse>();

	getCollapsed(path: string, headings: OutlineHeading[]): Set<number> {
		const signature = outlineSignature(headings);
		const stored = this.byPath.get(path);

		if (!stored || stored.signature !== signature) {
			const collapsed = new Set<number>();
			this.byPath.set(path, { signature, collapsed });
			return collapsed;
		}

		return stored.collapsed;
	}

	toggle(path: string, headings: OutlineHeading[], index: number): void {
		const collapsed = this.getCollapsed(path, headings);
		if (collapsed.has(index)) {
			collapsed.delete(index);
			return;
		}
		collapsed.add(index);
	}

	expand(path: string, headings: OutlineHeading[], indexes: number[]): void {
		const collapsed = this.getCollapsed(path, headings);
		for (const index of indexes) {
			collapsed.delete(index);
		}
	}

	expandAll(path: string, headings: OutlineHeading[]): void {
		this.getCollapsed(path, headings).clear();
	}

	collapseAll(
		path: string,
		headings: OutlineHeading[],
		indexes: number[],
	): void {
		const collapsed = this.getCollapsed(path, headings);
		collapsed.clear();
		for (const index of indexes) {
			collapsed.add(index);
		}
	}
}
