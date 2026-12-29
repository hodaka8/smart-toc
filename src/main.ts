import { MarkdownView, Plugin, WorkspaceLeaf } from 'obsidian';
import { CollapseState } from './collapse-state';
import { resolveLanguage, t } from './i18n';
import {
	DEFAULT_SETTINGS,
	HeadingMapSettings,
	HeadingMapSettingTab,
} from './settings';
import { registerCommands } from './commands';
import { HeadingMapView, VIEW_TYPE_HEADING_MAP } from './view';

export default class HeadingMapPlugin extends Plugin {
	settings!: HeadingMapSettings;
	collapseState = new CollapseState();
	private lastMarkdownPath: string | null = null;
	private refreshTimer: number | null = null;
	private composing = false;
	private refreshAfterComposition = false;

	async onload(): Promise<void> {
		await this.loadSettings();

		this.registerView(
			VIEW_TYPE_HEADING_MAP,
			(leaf) => new HeadingMapView(leaf, this),
		);

		this.addRibbonIcon('list-tree', t(this.language(), 'ribbon.open'), () => {
			void this.activateView();
		});

		registerCommands(this);

		this.addSettingTab(new HeadingMapSettingTab(this.app, this));

		this.registerEvent(
			this.app.workspace.on('file-open', (file) => {
				if (file?.extension === 'md') {
					this.lastMarkdownPath = file.path;
				}
				this.refreshViews();
			}),
		);
		this.registerEvent(
			this.app.workspace.on('active-leaf-change', () => {
				const view = this.app.workspace.getActiveViewOfType(MarkdownView);
				if (view?.file) {
					this.lastMarkdownPath = view.file.path;
				}
				this.refreshViews();
			}),
		);
		this.registerEvent(
			this.app.workspace.on('layout-change', () => {
				this.updateActiveHeadings();
			}),
		);
		this.registerEvent(
			this.app.workspace.on('editor-change', () => {
				this.refreshViews();
			}),
		);
		this.registerEvent(
			this.app.metadataCache.on('changed', (file) => {
				if (file.path === this.getMarkdownView()?.file?.path) {
					this.refreshViews();
				}
			}),
		);
		this.registerDomEvent(document, 'compositionstart', () => {
			this.composing = true;
		});
		this.registerDomEvent(document, 'compositionend', () => {
			this.finishComposition();
		});
	}

	onunload(): void {
		if (this.refreshTimer !== null) {
			window.clearTimeout(this.refreshTimer);
			this.refreshTimer = null;
		}
	}

	language() {
		return resolveLanguage(this.settings.uiLanguage);
	}

	private finishComposition(): void {
		this.composing = false;
		if (this.refreshAfterComposition) {
			this.refreshAfterComposition = false;
			this.refreshViews();
		}
	}

	async activateView(): Promise<void> {
		const { workspace } = this.app;
		let leaf: WorkspaceLeaf | null =
			workspace.getLeavesOfType(VIEW_TYPE_HEADING_MAP)[0] ?? null;

		if (!leaf) {
			leaf = workspace.getLeftLeaf(false);
			if (!leaf) {
				return;
			}
			await leaf.setViewState({
				type: VIEW_TYPE_HEADING_MAP,
				active: true,
			});
		}

		await workspace.revealLeaf(leaf);
	}

	getMarkdownView(): MarkdownView | null {
		const active = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (active) {
			return active;
		}

		if (this.lastMarkdownPath) {
			for (const leaf of this.app.workspace.getLeavesOfType('markdown')) {
				if (
					leaf.view instanceof MarkdownView &&
					leaf.view.file?.path === this.lastMarkdownPath
				) {
					return leaf.view;
				}
			}
		}

		for (const leaf of this.app.workspace.getLeavesOfType('markdown')) {
			if (leaf.view instanceof MarkdownView) {
				return leaf.view;
			}
		}

		return null;
	}

	refreshViews(): void {
		if (this.composing) {
			this.refreshAfterComposition = true;
			return;
		}

		if (this.refreshTimer !== null) {
			window.clearTimeout(this.refreshTimer);
		}
		this.refreshTimer = window.setTimeout(() => {
			this.refreshTimer = null;
			for (const leaf of this.app.workspace.getLeavesOfType(
				VIEW_TYPE_HEADING_MAP,
			)) {
				if (leaf.view instanceof HeadingMapView) {
					void leaf.view.refresh();
				}
			}
		}, 50);
	}

	updateActiveHeadings(): void {
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_HEADING_MAP)) {
			if (leaf.view instanceof HeadingMapView) {
				leaf.view.updateActiveHeading();
			}
		}
	}

	async loadSettings(): Promise<void> {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			(await this.loadData()) as Partial<HeadingMapSettings>,
		);
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}
}
