import { Menu, setIcon, setTooltip } from 'obsidian';
import HeadingMapPlugin from './main';
import { t } from './i18n';

export interface ToolbarHandlers {
	toggleActiveHighlight: () => void;
	expandAll: () => void;
	collapseAll: () => void;
	setDepth: (depth: number) => void;
	toggleOutlineStats: () => void;
	toggleSetting: (
		key:
			| 'showCharCount'
			| 'showUnfinishedTasks'
			| 'showIndentGuides'
			| 'showStatsFooter'
			| 'compactMode'
			| 'showActiveHighlight',
	) => void;
}

export function renderToolbar(
	toolbarEl: HTMLElement,
	plugin: HeadingMapPlugin,
	narrow: boolean,
	handlers: ToolbarHandlers,
): void {
	const language = plugin.language();
	toolbarEl.empty();
	toolbarEl.toggleClass('is-narrow', narrow);

	addHighlightButton(toolbarEl, plugin, handlers.toggleActiveHighlight);

	if (!narrow) {
		addIconButton(
			toolbarEl,
			'chevrons-up-down',
			t(language, 'view.toolbar.expand'),
			handlers.expandAll,
		);
		addIconButton(
			toolbarEl,
			'chevrons-down-up',
			t(language, 'view.toolbar.collapse'),
			handlers.collapseAll,
		);
	}

	const depthButton = toolbarEl.createEl('button', {
		cls: 'heading-map-toolbar-btn heading-map-toolbar-depth',
		attr: {
			type: 'button',
			'aria-label': t(language, 'view.toolbar.depth'),
		},
	});
	depthButton.setText(`H${plugin.settings.maxDepth}`);
	setTooltip(depthButton, t(language, 'view.toolbar.depth'));
	depthButton.addEventListener('click', (event) => {
		const menu = new Menu();
		for (let depth = 1; depth <= 6; depth++) {
			menu.addItem((item) => {
				item
					.setTitle(`H${depth}`)
					.setChecked(plugin.settings.maxDepth === depth)
					.onClick(() => {
						handlers.setDepth(depth);
					});
			});
		}
		menu.showAtMouseEvent(event);
	});

	if (!narrow) {
		addIconButton(
			toolbarEl,
			plugin.settings.showOutlineStats ? 'eye' : 'eye-off',
			t(language, 'view.toolbar.stats'),
			handlers.toggleOutlineStats,
		);
	}

	const optionsButton = toolbarEl.createEl('button', {
		cls: 'heading-map-toolbar-btn',
		attr: {
			type: 'button',
			'aria-label': t(language, 'view.toolbar.options'),
		},
	});
	setIcon(optionsButton, 'sliders-horizontal');
	setTooltip(optionsButton, t(language, 'view.toolbar.options'));
	optionsButton.addEventListener('click', (event) => {
		showViewOptions(event, plugin, narrow, handlers);
	});
}

function showViewOptions(
	event: MouseEvent,
	plugin: HeadingMapPlugin,
	narrow: boolean,
	handlers: ToolbarHandlers,
): void {
	const language = plugin.language();
	const menu = new Menu();

	if (narrow) {
		menu.addItem((item) => {
			item
				.setTitle(t(language, 'view.toolbar.expand'))
				.setIcon('chevrons-up-down')
				.onClick(() => {
					handlers.expandAll();
				});
		});
		menu.addItem((item) => {
			item
				.setTitle(t(language, 'view.toolbar.collapse'))
				.setIcon('chevrons-down-up')
				.onClick(() => {
					handlers.collapseAll();
				});
		});
		menu.addItem((item) => {
			item
				.setTitle(t(language, 'view.toolbar.stats'))
				.setIcon(plugin.settings.showOutlineStats ? 'eye' : 'eye-off')
				.setChecked(plugin.settings.showOutlineStats)
				.onClick(() => {
					handlers.toggleOutlineStats();
				});
		});
		menu.addSeparator();
	}

	addToggleItem(
		menu,
		t(language, 'settings.highlight.name'),
		plugin.settings.showActiveHighlight,
		() => {
			handlers.toggleSetting('showActiveHighlight');
		},
	);
	addToggleItem(
		menu,
		t(language, 'settings.chars.name'),
		plugin.settings.showCharCount,
		() => {
			handlers.toggleSetting('showCharCount');
		},
	);
	addToggleItem(
		menu,
		t(language, 'settings.tasks.name'),
		plugin.settings.showUnfinishedTasks,
		() => {
			handlers.toggleSetting('showUnfinishedTasks');
		},
	);
	addToggleItem(
		menu,
		t(language, 'settings.guides.name'),
		plugin.settings.showIndentGuides,
		() => {
			handlers.toggleSetting('showIndentGuides');
		},
	);
	addToggleItem(
		menu,
		t(language, 'settings.footer.name'),
		plugin.settings.showStatsFooter,
		() => {
			handlers.toggleSetting('showStatsFooter');
		},
	);
	addToggleItem(
		menu,
		t(language, 'settings.compact.name'),
		plugin.settings.compactMode,
		() => {
			handlers.toggleSetting('compactMode');
		},
	);

	menu.showAtMouseEvent(event);
}

function addToggleItem(
	menu: Menu,
	title: string,
	checked: boolean,
	onClick: () => void,
): void {
	menu.addItem((item) => {
		item.setTitle(title).setChecked(checked).onClick(onClick);
	});
}

function addHighlightButton(
	toolbarEl: HTMLElement,
	plugin: HeadingMapPlugin,
	onClick: () => void,
): void {
	const language = plugin.language();
	const enabled = plugin.settings.showActiveHighlight;
	const label = t(
		language,
		enabled ? 'view.toolbar.highlight.on' : 'view.toolbar.highlight.off',
	);
	const button = addIconButton(
		toolbarEl,
		enabled ? 'locate-fixed' : 'locate-off',
		label,
		onClick,
	);
	button.toggleClass('is-on', enabled);
	button.toggleClass('is-off', !enabled);
	button.setAttr('aria-pressed', enabled ? 'true' : 'false');
}

function addIconButton(
	toolbarEl: HTMLElement,
	icon: string,
	label: string,
	onClick: () => void,
): HTMLButtonElement {
	const button = toolbarEl.createEl('button', {
		cls: 'heading-map-toolbar-btn',
		attr: {
			type: 'button',
			'aria-label': label,
		},
	});
	setIcon(button, icon);
	setTooltip(button, label);
	button.addEventListener('click', onClick);
	return button;
}
