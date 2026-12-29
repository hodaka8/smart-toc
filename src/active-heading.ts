import { MarkdownView } from 'obsidian';
import { getOutlineHeadings, OutlineHeading } from './headings';
import {
	getPreviewLineFromDom,
	lineFromScroll,
	readModeScroll,
} from './preview';
import { TrackingMode } from './settings';

export function resolveTrackingMode(
	view: MarkdownView,
	mode: TrackingMode,
): 'scroll' | 'cursor' {
	if (mode === 'scroll' || mode === 'cursor') {
		return mode;
	}
	return view.getMode() === 'preview' ? 'scroll' : 'cursor';
}

export function getActiveHeadingIndex(
	view: MarkdownView,
	headings: OutlineHeading[],
	mode: TrackingMode,
): number | null {
	if (headings.length === 0) {
		return null;
	}

	const line = getTrackedLine(view, resolveTrackingMode(view, mode));
	if (line === null) {
		return null;
	}

	let active: OutlineHeading | null = null;

	for (const heading of headings) {
		if (heading.line <= line) {
			active = heading;
		} else {
			break;
		}
	}

	return active?.index ?? headings[0]?.index ?? null;
}

function getTrackedLine(
	view: MarkdownView,
	mode: 'scroll' | 'cursor',
): number | null {
	if (mode === 'cursor' && view.getMode() === 'source') {
		return view.editor.getCursor().line;
	}

	if (view.getMode() === 'preview' && view.file) {
		const outline = getOutlineHeadings(view.app, view.file, 6);
		const domLine = getPreviewLineFromDom(view, outline);
		if (domLine !== null) {
			return domLine;
		}
	}

	const scroll = readModeScroll(view);
	if (scroll !== null) {
		return lineFromScroll(scroll);
	}

	return null;
}
