import { App, PluginSettingTab, Setting } from 'obsidian';
import HeadingMapPlugin from './main';
import { t, UiLanguageSetting } from './i18n';

export type TrackingMode = 'auto' | 'scroll' | 'cursor';
export type CountUnit = 'characters' | 'words';

export interface HeadingMapSettings {
	maxDepth: number;
	trackingMode: TrackingMode;
	showCharCount: boolean;
	countUnit: CountUnit;
	includeMarkdownInCharCount: boolean;
	includeHeadingInCharCount: boolean;
	showUnfinishedTasks: boolean;
	uiLanguage: UiLanguageSetting;
}

export const DEFAULT_SETTINGS: HeadingMapSettings = {
	maxDepth: 6,
	trackingMode: 'auto',
	showCharCount: true,
	countUnit: 'characters',
	includeMarkdownInCharCount: false,
	includeHeadingInCharCount: false,
	showUnfinishedTasks: true,
	uiLanguage: 'auto',
};

export class HeadingMapSettingTab extends PluginSettingTab {
	plugin: HeadingMapPlugin;

	constructor(app: App, plugin: HeadingMapPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		const language = this.plugin.language();

		containerEl.empty();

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

		new Setting(containerEl)
			.setName(t(language, 'settings.chars.name'))
			.setDesc(t(language, 'settings.chars.desc'))
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.showCharCount)
					.onChange(async (value) => {
						this.plugin.settings.showCharCount = value;
						await this.plugin.saveSettings();
						this.plugin.refreshViews();
					}),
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

		new Setting(containerEl)
			.setName(t(language, 'settings.markdown.name'))
			.setDesc(t(language, 'settings.markdown.desc'))
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.includeMarkdownInCharCount)
					.onChange(async (value) => {
						this.plugin.settings.includeMarkdownInCharCount = value;
						await this.plugin.saveSettings();
						this.plugin.refreshViews();
					}),
			);

		new Setting(containerEl)
			.setName(t(language, 'settings.headingCount.name'))
			.setDesc(t(language, 'settings.headingCount.desc'))
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.includeHeadingInCharCount)
					.onChange(async (value) => {
						this.plugin.settings.includeHeadingInCharCount = value;
						await this.plugin.saveSettings();
						this.plugin.refreshViews();
					}),
			);

		new Setting(containerEl)
			.setName(t(language, 'settings.tasks.name'))
			.setDesc(t(language, 'settings.tasks.desc'))
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.showUnfinishedTasks)
					.onChange(async (value) => {
						this.plugin.settings.showUnfinishedTasks = value;
						await this.plugin.saveSettings();
						this.plugin.refreshViews();
					}),
			);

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
}
