import { MarkdownView } from 'obsidian';
import { OutlineHeading } from './headings';

export function readModeScroll(view: MarkdownView): number | null {
	const raw: unknown =
		view.getMode() === 'preview'
			? view.previewMode.getScroll()
			: view.currentMode.getScroll();

	if (typeof raw === 'number' && Number.isFinite(raw)) {
		return raw;
	}

	return null;
}

export function lineFromScroll(scroll: number): number {
	return Math.max(0, Math.round(scroll));
}

export function getRenderedPreviewHeadings(view: MarkdownView): HTMLElement[] {
	const elements = view.previewMode.containerEl.querySelectorAll(
		'h1, h2, h3, h4, h5, h6',
	);
	const headings: HTMLElement[] = [];

	elements.forEach((element) => {
		if (element.instanceOf(HTMLElement)) {
			headings.push(element);
		}
	});

	return headings;
}

export function alignRenderedHeadings(
	outline: OutlineHeading[],
	rendered: HTMLElement[],
): number | null {
	if (rendered.length === 0 || outline.length < rendered.length) {
		return null;
	}

	const texts = rendered.map((element) => headingText(element));

	for (let start = 0; start <= outline.length - texts.length; start++) {
		let matched = true;
		for (let offset = 0; offset < texts.length; offset++) {
			if (outline[start + offset]?.heading !== texts[offset]) {
				matched = false;
				break;
			}
		}
		if (matched) {
			return start;
		}
	}

	return null;
}

export function findRenderedHeading(
	view: MarkdownView,
	outline: OutlineHeading[],
	heading: OutlineHeading,
): HTMLElement | null {
	const rendered = getRenderedPreviewHeadings(view);
	const start = alignRenderedHeadings(outline, rendered);
	if (start === null) {
		return null;
	}

	const offset = heading.index - start;
	return rendered[offset] ?? null;
}

export function getPreviewLineFromDom(
	view: MarkdownView,
	outline: OutlineHeading[],
): number | null {
	const rendered = getRenderedPreviewHeadings(view);
	const start = alignRenderedHeadings(outline, rendered);
	if (start === null) {
		return null;
	}

	const scroller = view.previewMode.containerEl.querySelector(
		'.markdown-preview-view',
	);
	if (!scroller?.instanceOf(HTMLElement)) {
		return outline[start]?.line ?? null;
	}

	const top = scroller.getBoundingClientRect().top + 40;
	let activeOffset = 0;

	for (let offset = 0; offset < rendered.length; offset++) {
		const element = rendered[offset];
		if (element && element.getBoundingClientRect().top <= top) {
			activeOffset = offset;
		} else {
			break;
		}
	}

	return outline[start + activeOffset]?.line ?? null;
}

function headingText(element: HTMLElement): string {
	return element.getAttribute('data-heading') ?? element.textContent ?? '';
}
