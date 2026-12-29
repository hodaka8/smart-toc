import { MarkdownView } from 'obsidian';
import HeadingMapPlugin from './main';
import { getActiveHeadingIndex } from './active-heading';
import { getOutlineHeadings, OutlineHeading } from './headings';
import { t } from './i18n';
import { jumpToHeading } from './navigate';
import { HeadingMapView, VIEW_TYPE_HEADING_MAP } from './view';

export function registerCommands(plugin: HeadingMapPlugin): void {
	const language = plugin.language();

	plugin.addCommand({
		id: 'open',
		name: t(language, 'command.open'),
		callback: () => {
			void plugin.activateView();
		},
	});

	plugin.addCommand({
		id: 'toggle',
		name: t(language, 'command.toggle'),
		callback: () => {
			void toggleView(plugin);
		},
	});

	plugin.addCommand({
		id: 'next-heading',
		name: t(language, 'command.next'),
		checkCallback: (checking) =>
			runHeadingCommand(plugin, checking, (view, headings) => {
				jumpRelativeHeading(plugin, view, headings, 1);
			}),
	});

	plugin.addCommand({
		id: 'previous-heading',
		name: t(language, 'command.previous'),
		checkCallback: (checking) =>
			runHeadingCommand(plugin, checking, (view, headings) => {
				jumpRelativeHeading(plugin, view, headings, -1);
			}),
	});

	plugin.addCommand({
		id: 'current-heading',
		name: t(language, 'command.current'),
		checkCallback: (checking) =>
			runHeadingCommand(plugin, checking, (view, headings) => {
				const heading = getCurrentHeading(plugin, view, headings);
				if (heading) {
					jumpToHeading(view, heading);
				}
			}),
	});

	plugin.addCommand({
		id: 'focus-filter',
		name: t(language, 'command.focusFilter'),
		callback: () => {
			void focusFilter(plugin);
		},
	});
}

async function toggleView(plugin: HeadingMapPlugin): Promise<void> {
	const leaf = plugin.app.workspace.getLeavesOfType(VIEW_TYPE_HEADING_MAP)[0];
	if (leaf) {
		leaf.detach();
		return;
	}

	await plugin.activateView();
}

async function focusFilter(plugin: HeadingMapPlugin): Promise<void> {
	await plugin.activateView();
	const leaf = plugin.app.workspace.getLeavesOfType(VIEW_TYPE_HEADING_MAP)[0];
	if (leaf?.view instanceof HeadingMapView) {
		await leaf.view.focusFilter();
	}
}

function runHeadingCommand(
	plugin: HeadingMapPlugin,
	checking: boolean,
	run: (view: MarkdownView, headings: OutlineHeading[]) => void,
): boolean {
	const view = plugin.getMarkdownView();
	if (!view?.file) {
		return false;
	}

	const headings = getOutlineHeadings(
		plugin.app,
		view.file,
		plugin.settings.maxDepth,
	);
	if (headings.length === 0) {
		return false;
	}

	if (!checking) {
		run(view, headings);
	}

	return true;
}

function jumpRelativeHeading(
	plugin: HeadingMapPlugin,
	view: MarkdownView,
	headings: OutlineHeading[],
	direction: 1 | -1,
): void {
	const current = getCurrentHeading(plugin, view, headings);
	const currentPos = current
		? headings.findIndex((heading) => heading.index === current.index)
		: -1;

	let nextPos: number;
	if (currentPos === -1) {
		nextPos = direction === 1 ? 0 : headings.length - 1;
	} else {
		nextPos = currentPos + direction;
	}

	const target = headings[nextPos];
	if (!target) {
		return;
	}

	jumpToHeading(view, target);
}

function getCurrentHeading(
	plugin: HeadingMapPlugin,
	view: MarkdownView,
	headings: OutlineHeading[],
): OutlineHeading | null {
	const activeIndex = getActiveHeadingIndex(
		view,
		headings,
		plugin.settings.trackingMode,
	);
	if (activeIndex === null) {
		return null;
	}

	return headings.find((heading) => heading.index === activeIndex) ?? null;
}
