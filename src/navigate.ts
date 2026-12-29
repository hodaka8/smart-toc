import { MarkdownView } from 'obsidian';
import { getOutlineHeadings, OutlineHeading } from './headings';
import { findRenderedHeading } from './preview';

export function jumpToHeading(view: MarkdownView, heading: OutlineHeading): void {
	if (view.getMode() === 'preview') {
		view.previewMode.applyScroll(heading.line);
		scrollPreviewHeadingIntoView(view, heading);
		return;
	}

	const position = { line: heading.line, ch: 0 };
	view.editor.setCursor(position);
	view.editor.scrollIntoView({ from: position, to: position }, true);
	view.editor.focus();
}

function scrollPreviewHeadingIntoView(
	view: MarkdownView,
	heading: OutlineHeading,
): void {
	if (!view.file) {
		return;
	}

	const outline = getOutlineHeadings(view.app, view.file, 6);
	const target = findRenderedHeading(view, outline, heading);
	target?.scrollIntoView({ block: 'start' });
}
