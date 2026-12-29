import {
	App,
	PluginSettingTab,
	requireApiVersion,
	Setting,
	SettingDefinitionItem,
} from 'obsidian';
import HeadingMapPlugin from './main';
import { t, UiLanguageSetting } from './i18n';
import {
	applySettingValue,
	buildSettingDefinitions,
	isSettingKey,
} from './setting-definitions';

export type TrackingMode = 'auto' | 'scroll' | 'cursor';
export type CountUnit = 'characters' | 'words';

export interface HeadingMapSettings {
	maxDepth: number;
	trackingMode: TrackingMode;
	showActiveHighlight: boolean;
	showCharCount: boolean;
	countUnit: CountUnit;
	includeMarkdownInCharCount: boolean;
	includeHeadingInCharCount: boolean;
	showUnfinishedTasks: boolean;
	showCharCountUnits: boolean;
	showOutlineStats: boolean;
	showStatsFooter: boolean;
	compactMode: boolean;
	showIndentGuides: boolean;
	showToolbar: boolean;
	showHeadingTooltips: boolean;
	uiLanguage: UiLanguageSetting;
}

export const DEFAULT_SETTINGS: HeadingMapSettings = {
	maxDepth: 6,
	trackingMode: 'auto',
	showActiveHighlight: true,
	showCharCount: true,
	countUnit: 'characters',
	includeMarkdownInCharCount: false,
	includeHeadingInCharCount: false,
	showUnfinishedTasks: true,
	showCharCountUnits: true,
	showOutlineStats: true,
	showStatsFooter: true,
	compactMode: false,
	showIndentGuides: true,
	showToolbar: true,
	showHeadingTooltips: true,
	uiLanguage: 'auto',
};

export class HeadingMapSettingTab extends PluginSettingTab {
	plugin: HeadingMapPlugin;

	constructor(app: App, plugin: HeadingMapPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	// Obsidian 1.13.0+: rendered from these definitions; display() is skipped.
	getSettingDefinitions(): SettingDefinitionItem[] {
		return buildSettingDefinitions(this.plugin.language());
	}

	getControlValue(key: string): unknown {
		return isSettingKey(DEFAULT_SETTINGS, key)
			? this.plugin.settings[key]
			: undefined;
	}

	// Replaces Obsidian's default save so every change goes through the same
	// save-then-refresh path as display() and the toolbar.
	async setControlValue(key: string, value: unknown): Promise<void> {
		if (
			!applySettingValue(
				this.plugin.settings,
				DEFAULT_SETTINGS,
				key,
				value,
			)
		) {
			return;
		}
		await this.plugin.saveSettings();
		if (requireApiVersion('1.13.0') && key === 'uiLanguage') {
			// Rebuilds the tab and the search index in the new language.
			this.update();
		}
		this.plugin.refreshViews();
	}

	// Obsidian < 1.13.0. Keep in sync with buildSettingDefinitions().
	display(): void {
		const { containerEl } = this;
		const language = this.plugin.language();

		containerEl.empty();

		new Setting(containerEl)
			.setName(t(language, 'settings.group.general'))
			.setHeading();

		new Setting(containerEl)
			.setName(t(language, 'settings.depth.name'))
			.setDesc(t(language, 'settings.depth.desc'))
			.addSlider((slider) =>
				slider
					.setLimits(1, 6, 1)
					.setValue(this.plugin.settings.maxDepth)
					.setDynamicTooltip()
					.onChange(async (value) => {
						this.plugin.settings.maxDepth = value;
						await this.plugin.saveSettings();
						this.plugin.refreshViews();
					}),
			);

		new Setting(containerEl)
			.setName(t(language, 'settings.group.appearance'))
			.setHeading();

		this.addToggle(
			containerEl,
			t(language, 'settings.compact.name'),
			t(language, 'settings.compact.desc'),
			() => this.plugin.settings.compactMode,
			(value) => {
				this.plugin.settings.compactMode = value;
			},
		);
		this.addToggle(
			containerEl,
			t(language, 'settings.guides.name'),
			t(language, 'settings.guides.desc'),
			() => this.plugin.settings.showIndentGuides,
			(value) => {
				this.plugin.settings.showIndentGuides = value;
			},
		);
		this.addToggle(
			containerEl,
			t(language, 'settings.toolbar.name'),
			t(language, 'settings.toolbar.desc'),
			() => this.plugin.settings.showToolbar,
			(value) => {
				this.plugin.settings.showToolbar = value;
			},
		);
		this.addToggle(
			containerEl,
			t(language, 'settings.tooltips.name'),
			t(language, 'settings.tooltips.desc'),
			() => this.plugin.settings.showHeadingTooltips,
			(value) => {
				this.plugin.settings.showHeadingTooltips = value;
			},
		);

		new Setting(containerEl)
			.setName(t(language, 'settings.group.navigation'))
			.setHeading();

		new Setting(containerEl)
			.setName(t(language, 'settings.tracking.name'))
			.setDesc(t(language, 'settings.tracking.desc'))
			.addDropdown((dropdown) =>
				dropdown
					.addOption('auto', t(language, 'settings.tracking.auto'))
					.addOption('scroll', t(language, 'settings.tracking.scroll'))
					.addOption('cursor', t(language, 'settings.tracking.cursor'))
					.setValue(this.plugin.settings.trackingMode)
					.onChange(async (value) => {
						this.plugin.settings.trackingMode = value as TrackingMode;
						await this.plugin.saveSettings();
						this.plugin.refreshViews();
					}),
			);

		this.addToggle(
			containerEl,
			t(language, 'settings.highlight.name'),
			t(language, 'settings.highlight.desc'),
			() => this.plugin.settings.showActiveHighlight,
			(value) => {
				this.plugin.settings.showActiveHighlight = value;
			},
		);

		new Setting(containerEl)
			.setName(t(language, 'settings.group.statistics'))
			.setHeading();

		this.addToggle(
			containerEl,
			t(language, 'settings.outlineStats.name'),
			t(language, 'settings.outlineStats.desc'),
			() => this.plugin.settings.showOutlineStats,
			(value) => {
				this.plugin.settings.showOutlineStats = value;
			},
		);
		this.addToggle(
			containerEl,
			t(language, 'settings.chars.name'),
			t(language, 'settings.chars.desc'),
			() => this.plugin.settings.showCharCount,
			(value) => {
				this.plugin.settings.showCharCount = value;
			},
		);
		this.addToggle(
			containerEl,
			t(language, 'settings.units.name'),
			t(language, 'settings.units.desc'),
			() => this.plugin.settings.showCharCountUnits,
			(value) => {
				this.plugin.settings.showCharCountUnits = value;
			},
		);

		new Setting(containerEl)
			.setName(t(language, 'settings.unit.name'))
			.setDesc(t(language, 'settings.unit.desc'))
			.addDropdown((dropdown) =>
				dropdown
					.addOption('characters', t(language, 'settings.unit.characters'))
					.addOption('words', t(language, 'settings.unit.words'))
					.setValue(this.plugin.settings.countUnit)
					.onChange(async (value) => {
						this.plugin.settings.countUnit = value as CountUnit;
						await this.plugin.saveSettings();
						this.plugin.refreshViews();
					}),
			);

		this.addToggle(
			containerEl,
			t(language, 'settings.markdown.name'),
			t(language, 'settings.markdown.desc'),
			() => this.plugin.settings.includeMarkdownInCharCount,
			(value) => {
				this.plugin.settings.includeMarkdownInCharCount = value;
			},
		);
		this.addToggle(
			containerEl,
			t(language, 'settings.headingCount.name'),
			t(language, 'settings.headingCount.desc'),
			() => this.plugin.settings.includeHeadingInCharCount,
			(value) => {
				this.plugin.settings.includeHeadingInCharCount = value;
			},
		);
		this.addToggle(
			containerEl,
			t(language, 'settings.tasks.name'),
			t(language, 'settings.tasks.desc'),
			() => this.plugin.settings.showUnfinishedTasks,
			(value) => {
				this.plugin.settings.showUnfinishedTasks = value;
			},
		);
		this.addToggle(
			containerEl,
			t(language, 'settings.footer.name'),
			t(language, 'settings.footer.desc'),
			() => this.plugin.settings.showStatsFooter,
			(value) => {
				this.plugin.settings.showStatsFooter = value;
			},
		);

		new Setting(containerEl)
			.setName(t(language, 'settings.group.language'))
			.setHeading();

		new Setting(containerEl)
			.setName(t(language, 'settings.language.name'))
			.setDesc(t(language, 'settings.language.desc'))
			.addDropdown((dropdown) =>
				dropdown
					.addOption('auto', t(language, 'settings.language.auto'))
					.addOption('ja', t(language, 'settings.language.ja'))
					.addOption('en', t(language, 'settings.language.en'))
					.setValue(this.plugin.settings.uiLanguage)
					.onChange(async (value) => {
						this.plugin.settings.uiLanguage = value as UiLanguageSetting;
						await this.plugin.saveSettings();
						this.display();
						this.plugin.refreshViews();
					}),
			);
	}

	private addToggle(
		containerEl: HTMLElement,
		name: string,
		desc: string,
		getValue: () => boolean,
		setValue: (value: boolean) => void,
	): void {
		new Setting(containerEl)
			.setName(name)
			.setDesc(desc)
			.addToggle((toggle) =>
				toggle.setValue(getValue()).onChange(async (value) => {
					setValue(value);
					await this.plugin.saveSettings();
					this.plugin.refreshViews();
				}),
			);
	}
}
