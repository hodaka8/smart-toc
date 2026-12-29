import {
	ItemView,
	MarkdownView,
	setIcon,
	setTooltip,
	TFile,
	WorkspaceLeaf,
} from 'obsidian';
import HeadingMapPlugin from './main';
import { getActiveHeadingIndex } from './active-heading';
import { formatCount } from './format';
import {
	getOutlineHeadings,
	headingMatchesFilter,
	OutlineHeading,
} from './headings';
import { t } from './i18n';
import { jumpToHeading } from './navigate';
import {
	buildOutlineTree,
	collectSearchVisibleIndexes,
	findVisibleHighlightIndex,
	getOutlineDepth,
	getVisibleHeadings,
	hasChildren,
	indexesWithChildren,
	OutlineNode,
} from './outline-tree';
import {
	countNoteStats,
	countSectionStats,
	NoteStats,
	SectionStats,
} from './stats';
import { renderToolbar } from './toolbar';

export const VIEW_TYPE_HEADING_MAP = 'hodapress-smart-toc-view';

const MIN_TOOLBAR_BUTTON_WIDTH = 24;
const TOOLBAR_COLUMNS = 6;

export class HeadingMapView extends ItemView {
	plugin: HeadingMapPlugin;
	private filter = '';
	private lastFilePath: string | null = null;
	private renderToken = 0;
	private toolbarEl: HTMLElement | null = null;
	private listEl: HTMLElement | null = null;
	private filterWrapEl: HTMLElement | null = null;
	private filterEl: HTMLInputElement | null = null;
	private filterClearEl: HTMLButtonElement | null = null;
	private footerEl: HTMLElement | null = null;
	private resizeObserver: ResizeObserver | null = null;
	private narrow = false;
	private currentView: MarkdownView | null = null;
	private currentHeadings: OutlineHeading[] = [];
	private currentTree: Map<number, OutlineNode> = new Map();
	private currentSectionStats = new Map<number, SectionStats>();
	private currentNoteStats: NoteStats | null = null;

	constructor(leaf: WorkspaceLeaf, plugin: HeadingMapPlugin) {
		super(leaf);
		this.plugin = plugin;
		this.navigation = false;
	}

	getViewType(): string {
		return VIEW_TYPE_HEADING_MAP;
	}

	getDisplayText(): string {
		return t(this.plugin.language(), 'view.title');
	}

	getIcon(): string {
		return 'list-tree';
	}

	async onOpen(): Promise<void> {
		this.contentEl.addClass('heading-map-view');
		const doc = this.contentEl.ownerDocument;
		this.registerDomEvent(doc, 'selectionchange', () => {
			this.updateActiveHeading();
		});
		this.registerDomEvent(
			doc,
			'scroll',
			() => {
				this.updateActiveHeading();
			},
			{ capture: true },
		);
		this.registerInterval(
			window.setInterval(() => {
				this.updateActiveHeading();
			}, 120),
		);
		this.resizeObserver = new ResizeObserver(() => {
			this.handleResize();
		});
		this.resizeObserver.observe(this.contentEl);
		await this.refresh();
	}

	async onClose(): Promise<void> {
		this.resizeObserver?.disconnect();
		this.resizeObserver = null;
		this.contentEl.empty();
		this.toolbarEl = null;
		this.listEl = null;
		this.filterWrapEl = null;
		this.filterEl = null;
		this.filterClearEl = null;
		this.footerEl = null;
	}

	async refresh(): Promise<void> {
		const token = ++this.renderToken;
		const language = this.plugin.language();
		const view = this.plugin.getMarkdownView();
		const file = view?.file ?? null;

		if (file?.path !== this.lastFilePath) {
			this.filter = '';
			this.lastFilePath = file?.path ?? null;
		}

		this.ensureChrome(language);
		this.applyAppearance();
		this.renderToolbar();

		if (!view || !file) {
			this.currentView = null;
			this.currentHeadings = [];
			this.currentTree = new Map();
			this.currentSectionStats = new Map();
			this.currentNoteStats = null;
			this.renderMessage(t(language, 'view.empty.noNote'));
			this.renderFooter();
			return;
		}

		const headings = getOutlineHeadings(
			this.app,
			file,
			this.plugin.settings.maxDepth,
		);
		const loaded = await this.loadStats(file, headings);
		if (token !== this.renderToken) {
			return;
		}

		this.currentView = view;
		this.currentHeadings = headings;
		this.currentTree = buildOutlineTree(headings);
		this.currentSectionStats = loaded.sectionStats;
		this.currentNoteStats = loaded.noteStats;
		this.renderOutline();
		this.renderFooter();
	}

	async focusFilter(): Promise<void> {
		await this.refresh();
		this.filterEl?.focus();
	}

	updateActiveHeading(): void {
		const view = this.plugin.getMarkdownView();
		if (
			!view?.file ||
			view.file.path !== this.lastFilePath ||
			this.currentHeadings.length === 0
		) {
			return;
		}

		const activeIndex = getActiveHeadingIndex(
			view,
			this.currentHeadings,
			this.plugin.settings.trackingMode,
		);
		this.applyActiveClasses(activeIndex);
	}

	private ensureChrome(
		language: ReturnType<HeadingMapPlugin['language']>,
	): void {
		if (!this.toolbarEl) {
			this.toolbarEl = this.contentEl.createDiv({
				cls: 'heading-map-toolbar',
			});
		}

		if (!this.filterEl) {
			this.filterWrapEl = this.contentEl.createDiv({
				cls: 'heading-map-filter-wrap',
			});
			const iconEl = this.filterWrapEl.createSpan({
				cls: 'heading-map-filter-icon',
			});
			setIcon(iconEl, 'search');
			this.filterEl = this.filterWrapEl.createEl('input', {
				cls: 'heading-map-filter',
				attr: {
					type: 'search',
				},
			});
			this.filterClearEl = this.filterWrapEl.createEl('button', {
				cls: 'heading-map-filter-clear',
				attr: {
					type: 'button',
				},
			});
			setIcon(this.filterClearEl, 'x');
			this.registerDomEvent(this.filterEl, 'input', () => {
				this.filter = this.filterEl?.value ?? '';
				this.updateFilterClear();
				this.renderOutline();
			});
			this.registerDomEvent(this.filterClearEl, 'click', () => {
				this.filter = '';
				if (this.filterEl) {
					this.filterEl.value = '';
					this.filterEl.focus();
				}
				this.updateFilterClear();
				this.renderOutline();
			});
		}

		this.filterEl.placeholder = t(language, 'view.filter.placeholder');
		if (this.filterEl.value !== this.filter) {
			this.filterEl.value = this.filter;
		}
		if (this.filterClearEl) {
			const clearLabel = t(language, 'view.filter.clear');
			this.filterClearEl.setAttr('aria-label', clearLabel);
			setTooltip(this.filterClearEl, clearLabel);
		}
		this.updateFilterClear();

		if (!this.listEl) {
			this.listEl = this.contentEl.createDiv({ cls: 'heading-map-list' });
		}

		if (!this.footerEl) {
			this.footerEl = this.contentEl.createDiv({
				cls: 'heading-map-footer',
			});
		}
	}

	private applyAppearance(): void {
		const settings = this.plugin.settings;
		this.contentEl.toggleClass('is-compact', settings.compactMode);
		this.contentEl.toggleClass('show-indent-guides', settings.showIndentGuides);
		this.contentEl.toggleClass('is-narrow', this.narrow);
		this.toolbarEl?.toggleClass('is-hidden', !settings.showToolbar);
		this.toolbarEl?.toggleClass('is-narrow', this.narrow);
		this.footerEl?.toggleClass('is-hidden', !settings.showStatsFooter);
	}

	private renderToolbar(): void {
		if (!this.toolbarEl) {
			return;
		}

		renderToolbar(this.toolbarEl, this.plugin, this.narrow, {
			toggleActiveHighlight: () => {
				void this.toggleActiveHighlight();
			},
			expandAll: () => {
				this.expandAll();
			},
			collapseAll: () => {
				this.collapseAll();
			},
			setDepth: (depth) => {
				void this.setDepth(depth);
			},
			toggleOutlineStats: () => {
				void this.toggleOutlineStats();
			},
			toggleSetting: (key) => {
				void this.toggleSetting(key);
			},
		});
	}

	private renderOutline(): void {
		if (!this.listEl) {
			return;
		}

		const language = this.plugin.language();
		const view = this.currentView;
		this.listEl.empty();

		if (!view?.file) {
			this.renderMessage(t(language, 'view.empty.noNote'));
			return;
		}

		if (this.currentHeadings.length === 0) {
			this.renderMessage(t(language, 'view.empty.noHeadings'));
			return;
		}

		const visible = this.getDisplayedHeadings();
		if (visible.length === 0) {
			this.renderMessage(t(language, 'view.empty.noHeadings'));
			return;
		}

		const collapsed = this.getCollapsed();
		const searching = this.filter.trim().length > 0;
		const activeIndex = getActiveHeadingIndex(
			view,
			this.currentHeadings,
			this.plugin.settings.trackingMode,
		);

		for (const heading of visible) {
			this.renderHeading(
				this.listEl,
				view,
				heading,
				this.currentSectionStats.get(heading.index),
				collapsed,
				searching,
			);
		}

		this.applyActiveClasses(activeIndex);
		window.requestAnimationFrame(() => {
			this.updateHeadingTooltips();
		});
	}

	private getDisplayedHeadings(): OutlineHeading[] {
		const collapsed = this.getCollapsed();
		const filter = this.filter.trim();
		const searchVisible = filter
			? collectSearchVisibleIndexes(
					this.currentHeadings,
					this.currentTree,
					(heading) => headingMatchesFilter(heading, filter),
				)
			: null;

		return getVisibleHeadings(
			this.currentHeadings,
			this.currentTree,
			collapsed,
			searchVisible,
		);
	}

	private getCollapsed(): Set<number> {
		const path = this.currentView?.file?.path;
		if (!path) {
			return new Set();
		}
		return this.plugin.collapseState.getCollapsed(path, this.currentHeadings);
	}

	private renderMessage(text: string): void {
		if (!this.listEl) {
			return;
		}
		this.listEl.empty();
		this.listEl.createDiv({
			cls: 'heading-map-empty',
			text,
		});
	}

	private renderHeading(
		listEl: HTMLElement,
		view: MarkdownView,
		heading: OutlineHeading,
		stats: SectionStats | undefined,
		collapsed: Set<number>,
		searching: boolean,
	): void {
		const language = this.plugin.language();
		const children = hasChildren(this.currentTree, heading.index);
		const isCollapsed = !searching && collapsed.has(heading.index);
		const depth = getOutlineDepth(this.currentTree, heading.index);
		const item = listEl.createDiv({
			cls: `heading-map-item${heading.level === 1 ? ' is-h1' : ''}`,
			attr: {
				'data-index': String(heading.index),
				'data-level': String(heading.level),
				'data-depth': String(depth),
			},
		});
		item.style.setProperty('--heading-map-depth', String(depth));

		const row = item.createDiv({ cls: 'heading-map-row' });

		if (children) {
			const toggle = row.createEl('button', {
				cls: 'heading-map-toggle',
				attr: {
					type: 'button',
					'aria-expanded': isCollapsed ? 'false' : 'true',
					'aria-label': t(
						language,
						isCollapsed ? 'view.expand' : 'view.collapse',
					),
				},
			});
			setIcon(toggle, isCollapsed ? 'chevron-right' : 'chevron-down');
			toggle.addEventListener('click', (event) => {
				event.preventDefault();
				event.stopPropagation();
				this.toggleCollapsed(heading.index);
			});
		} else {
			row.createSpan({ cls: 'heading-map-toggle-spacer' });
		}

		const button = row.createEl('button', {
			cls: 'heading-map-button',
			attr: { type: 'button' },
		});
		button.createSpan({
			cls: 'heading-map-title',
			text: heading.heading,
		});

		const meta = button.createSpan({ cls: 'heading-map-meta' });
		if (
			this.plugin.settings.showOutlineStats &&
			this.plugin.settings.showUnfinishedTasks &&
			stats &&
			stats.unfinishedTasks > 0
		) {
			meta.createSpan({
				cls: 'heading-map-tasks',
				text: t(language, 'view.tasks', {
					count: formatCount(stats.unfinishedTasks),
				}),
			});
		}
		if (
			this.plugin.settings.showOutlineStats &&
			this.plugin.settings.showCharCount &&
			stats
		) {
			const countKey =
				this.plugin.settings.countUnit === 'words'
					? 'view.words'
					: 'view.chars';
			const formatted = formatCount(stats.charCount);
			const withUnit = t(language, countKey, { count: formatted });
			const countEl = meta.createSpan({
				cls: 'heading-map-count',
				text: this.plugin.settings.showCharCountUnits
					? withUnit
					: formatted,
			});
			if (!this.plugin.settings.showCharCountUnits) {
				setTooltip(countEl, withUnit);
			}
		}

		const jump = () => {
			jumpToHeading(view, heading);
			this.updateActiveHeading();
			window.requestAnimationFrame(() => {
				this.updateActiveHeading();
			});
		};
		button.addEventListener('click', jump);
		row.addEventListener('click', (event) => {
			if (event.target === row) {
				jump();
			}
		});
	}

	private renderFooter(): void {
		if (!this.footerEl) {
			return;
		}

		const language = this.plugin.language();
		this.footerEl.empty();

		if (!this.plugin.settings.showStatsFooter || !this.currentNoteStats) {
			return;
		}

		const stats = this.currentNoteStats;
		const countKey =
			this.plugin.settings.countUnit === 'words'
				? 'view.footer.words'
				: 'view.footer.chars';
		const countTooltip =
			this.plugin.settings.countUnit === 'words'
				? 'view.footer.words.tooltip'
				: 'view.footer.chars.tooltip';

		this.addFooterItem(
			'type',
			t(language, countKey, { count: formatCount(stats.charCount) }),
			t(language, countTooltip),
		);
		this.addFooterItem(
			'list-tree',
			t(language, 'view.footer.headings', {
				count: formatCount(stats.headingCount),
			}),
			t(language, 'view.footer.headings.tooltip'),
		);
		this.addFooterItem(
			'check-square',
			t(language, 'view.footer.tasks', {
				count: formatCount(stats.unfinishedTasks),
			}),
			t(language, 'view.footer.tasks.tooltip'),
		);
	}

	private addFooterItem(icon: string, text: string, tooltip: string): void {
		if (!this.footerEl) {
			return;
		}

		const item = this.footerEl.createSpan({ cls: 'heading-map-footer-item' });
		const iconEl = item.createSpan({ cls: 'heading-map-footer-icon' });
		setIcon(iconEl, icon);
		item.createSpan({ text });
		setTooltip(item, tooltip);
	}

	private applyActiveClasses(activeIndex: number | null): void {
		this.contentEl.querySelectorAll('.heading-map-item').forEach((el) => {
			if (!el.instanceOf(HTMLElement)) {
				return;
			}
			el.removeClass('is-active');
			el.removeClass('is-active-ancestor');
		});

		if (!this.plugin.settings.showActiveHighlight || activeIndex === null) {
			return;
		}

		const visibleIndexes = new Set(
			this.getDisplayedHeadings().map((heading) => heading.index),
		);
		const highlight = findVisibleHighlightIndex(
			this.currentTree,
			activeIndex,
			visibleIndexes,
		);
		if (!highlight) {
			return;
		}

		const target = this.contentEl.querySelector(
			`.heading-map-item[data-index="${highlight.index}"]`,
		);
		if (!target?.instanceOf(HTMLElement)) {
			return;
		}

		target.addClass(highlight.ancestor ? 'is-active-ancestor' : 'is-active');
	}

	private updateHeadingTooltips(): void {
		const enabled = this.plugin.settings.showHeadingTooltips;
		this.contentEl.querySelectorAll('.heading-map-title').forEach((el) => {
			if (!el.instanceOf(HTMLElement)) {
				return;
			}
			const fullText = el.textContent ?? '';
			if (enabled && el.scrollWidth > el.clientWidth && fullText) {
				setTooltip(el, fullText);
				return;
			}
			setTooltip(el, '');
		});
	}

	private updateFilterClear(): void {
		this.filterClearEl?.toggleClass('is-visible', this.filter.length > 0);
	}

	private handleResize(): void {
		const width =
			this.toolbarEl && this.plugin.settings.showToolbar
				? this.toolbarEl.clientWidth
				: this.contentEl.clientWidth;
		const nextNarrow =
			width > 0 && width / TOOLBAR_COLUMNS < MIN_TOOLBAR_BUTTON_WIDTH;
		if (nextNarrow !== this.narrow) {
			this.narrow = nextNarrow;
			this.applyAppearance();
			this.renderToolbar();
		}
		this.updateHeadingTooltips();
	}

	private toggleCollapsed(index: number): void {
		const path = this.currentView?.file?.path;
		if (!path || this.filter.trim()) {
			return;
		}
		this.plugin.collapseState.toggle(path, this.currentHeadings, index);
		this.renderOutline();
	}

	private expandAll(): void {
		const path = this.currentView?.file?.path;
		if (!path) {
			return;
		}
		this.plugin.collapseState.expandAll(path, this.currentHeadings);
		this.renderOutline();
	}

	private collapseAll(): void {
		const path = this.currentView?.file?.path;
		if (!path) {
			return;
		}
		this.plugin.collapseState.collapseAll(
			path,
			this.currentHeadings,
			indexesWithChildren(this.currentTree),
		);
		this.renderOutline();
	}

	private async toggleActiveHighlight(): Promise<void> {
		this.plugin.settings.showActiveHighlight =
			!this.plugin.settings.showActiveHighlight;
		await this.plugin.saveSettings();
		this.plugin.refreshViews();
	}

	private async setDepth(depth: number): Promise<void> {
		this.plugin.settings.maxDepth = depth;
		await this.plugin.saveSettings();
		this.plugin.refreshViews();
	}

	private async toggleOutlineStats(): Promise<void> {
		this.plugin.settings.showOutlineStats =
			!this.plugin.settings.showOutlineStats;
		await this.plugin.saveSettings();
		this.plugin.refreshViews();
	}

	private async toggleSetting(
		key:
			| 'showCharCount'
			| 'showUnfinishedTasks'
			| 'showIndentGuides'
			| 'showStatsFooter'
			| 'compactMode'
			| 'showActiveHighlight',
	): Promise<void> {
		this.plugin.settings[key] = !this.plugin.settings[key];
		await this.plugin.saveSettings();
		this.plugin.refreshViews();
	}

	private async loadStats(
		file: TFile,
		headings: OutlineHeading[],
	): Promise<{
		sectionStats: Map<number, SectionStats>;
		noteStats: NoteStats;
	}> {
		const cache = this.app.metadataCache.getFileCache(file);
		const content = await this.app.vault.cachedRead(file);
		const allHeadings = cache?.headings ?? [];
		const options = {
			countUnit: this.plugin.settings.countUnit,
			includeMarkdownInCharCount:
				this.plugin.settings.includeMarkdownInCharCount,
			includeHeadingInCharCount:
				this.plugin.settings.includeHeadingInCharCount,
		};
		const needsSectionStats =
			this.plugin.settings.showOutlineStats &&
			(this.plugin.settings.showCharCount ||
				this.plugin.settings.showUnfinishedTasks);

		return {
			sectionStats: needsSectionStats
				? countSectionStats(
						content,
						allHeadings,
						cache?.listItems,
						headings,
						options,
					)
				: new Map<number, SectionStats>(),
			noteStats: countNoteStats(
				content,
				allHeadings,
				cache?.listItems,
				options,
			),
		};
	}
}
