import { ItemView, MarkdownView, TFile, WorkspaceLeaf } from 'obsidian';
import HeadingMapPlugin from './main';
import { getActiveHeadingIndex } from './active-heading';
import {
	getOutlineHeadings,
	headingMatchesFilter,
	OutlineHeading,
} from './headings';
import { t } from './i18n';
import { jumpToHeading } from './navigate';
import { countSectionStats, SectionStats } from './stats';

export const VIEW_TYPE_HEADING_MAP = 'hodapress-smart-toc-view';

export class HeadingMapView extends ItemView {
	plugin: HeadingMapPlugin;
	private filter = '';
	private lastFilePath: string | null = null;
	private renderToken = 0;
	private listEl: HTMLElement | null = null;
	private filterEl: HTMLInputElement | null = null;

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
		await this.refresh();
	}

	async onClose(): Promise<void> {
		this.contentEl.empty();
		this.listEl = null;
		this.filterEl = null;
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

		if (!view || !file) {
			this.renderMessage(t(language, 'view.empty.noNote'));
			return;
		}

		const headings = getOutlineHeadings(
			this.app,
			file,
			this.plugin.settings.maxDepth,
		);

		if (headings.length === 0) {
			this.renderMessage(t(language, 'view.empty.noHeadings'));
			return;
		}

		const stats = await this.loadStats(file, headings);
		if (token !== this.renderToken) {
			return;
		}

		const visible = headings.filter((heading) =>
			headingMatchesFilter(heading, this.filter),
		);

		if (!this.listEl) {
			return;
		}

		this.listEl.empty();

		if (visible.length === 0) {
			this.listEl.createDiv({
				cls: 'heading-map-empty',
				text: t(language, 'view.empty.noHeadings'),
			});
			return;
		}

		const activeIndex = getActiveHeadingIndex(
			view,
			headings,
			this.plugin.settings.trackingMode,
		);

		for (const heading of visible) {
			this.renderHeading(
				this.listEl,
				view,
				heading,
				stats.get(heading.index),
				activeIndex,
			);
		}
	}

	async focusFilter(): Promise<void> {
		await this.refresh();
		this.filterEl?.focus();
	}

	updateActiveHeading(): void {
		const view = this.plugin.getMarkdownView();
		if (!view?.file) {
			return;
		}

		const headings = getOutlineHeadings(
			this.app,
			view.file,
			this.plugin.settings.maxDepth,
		);
		const activeIndex = getActiveHeadingIndex(
			view,
			headings,
			this.plugin.settings.trackingMode,
		);
		if (activeIndex === null) {
			return;
		}

		this.contentEl.querySelectorAll('.heading-map-item').forEach((el) => {
			if (!el.instanceOf(HTMLElement)) {
				return;
			}
			const index = Number(el.dataset.index);
			el.toggleClass('is-active', index === activeIndex);
		});
	}

	private ensureChrome(language: ReturnType<HeadingMapPlugin['language']>): void {
		if (!this.filterEl) {
			this.filterEl = this.contentEl.createEl('input', {
				cls: 'heading-map-filter',
				attr: {
					type: 'search',
				},
			});
			this.registerDomEvent(this.filterEl, 'input', () => {
				this.filter = this.filterEl?.value ?? '';
				void this.refresh();
			});
		}

		this.filterEl.placeholder = t(language, 'view.filter.placeholder');
		if (this.filterEl.value !== this.filter) {
			this.filterEl.value = this.filter;
		}

		if (!this.listEl) {
			this.listEl = this.contentEl.createDiv({ cls: 'heading-map-list' });
		}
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
		activeIndex: number | null,
	): void {
		const language = this.plugin.language();
		const item = listEl.createDiv({
			cls: `heading-map-item heading-map-level-${heading.level}`,
			attr: {
				'data-index': String(heading.index),
			},
		});
		item.toggleClass('is-active', heading.index === activeIndex);

		const button = item.createEl('button', {
			cls: 'heading-map-button',
			attr: { type: 'button' },
		});
		button.createSpan({
			cls: 'heading-map-title',
			text: heading.heading,
		});

		const meta = button.createSpan({ cls: 'heading-map-meta' });
		if (this.plugin.settings.showCharCount && stats) {
			const countKey =
				this.plugin.settings.countUnit === 'words'
					? 'view.words'
					: 'view.chars';
			meta.createSpan({
				cls: 'heading-map-count',
				text: t(language, countKey, { count: stats.charCount }),
			});
		}
		if (
			this.plugin.settings.showUnfinishedTasks &&
			stats &&
			stats.unfinishedTasks > 0
		) {
			meta.createSpan({
				cls: 'heading-map-tasks',
				text: t(language, 'view.tasks', { count: stats.unfinishedTasks }),
			});
		}

		button.addEventListener('click', () => {
			jumpToHeading(view, heading);
			this.updateActiveHeading();
			window.requestAnimationFrame(() => {
				this.updateActiveHeading();
			});
		});
	}

	private async loadStats(
		file: TFile,
		headings: OutlineHeading[],
	): Promise<Map<number, SectionStats>> {
		const cache = this.app.metadataCache.getFileCache(file);
		const content = await this.app.vault.cachedRead(file);
		return countSectionStats(
			content,
			cache?.headings ?? [],
			cache?.listItems,
			headings,
			{
				countUnit: this.plugin.settings.countUnit,
				includeMarkdownInCharCount:
					this.plugin.settings.includeMarkdownInCharCount,
				includeHeadingInCharCount:
					this.plugin.settings.includeHeadingInCharCount,
			},
		);
	}
}
