import type {
	SettingDefinitionControl,
	SettingDefinitionGroup,
} from 'obsidian';
import { t, ResolvedLanguage, TranslationKey, UiLanguageSetting } from './i18n';
import type { CountUnit, HeadingMapSettings, TrackingMode } from './settings';

export type SettingKey = keyof HeadingMapSettings;
type ToggleKey = {
	[K in SettingKey]: HeadingMapSettings[K] extends boolean ? K : never;
}[SettingKey];
type SettingRow = SettingDefinitionControl<SettingKey>;

const MIN_DEPTH = 1;
const MAX_DEPTH = 6;

const TRACKING_MODES: readonly TrackingMode[] = ['auto', 'scroll', 'cursor'];
const COUNT_UNITS: readonly CountUnit[] = ['characters', 'words'];
const UI_LANGUAGES: readonly UiLanguageSetting[] = ['auto', 'ja', 'en'];

const CHOICES: Partial<Record<SettingKey, readonly string[]>> = {
	trackingMode: TRACKING_MODES,
	countUnit: COUNT_UNITS,
	uiLanguage: UI_LANGUAGES,
};

type Label =
	| 'depth'
	| 'compact'
	| 'guides'
	| 'toolbar'
	| 'tooltips'
	| 'tracking'
	| 'highlight'
	| 'outlineStats'
	| 'chars'
	| 'units'
	| 'unit'
	| 'markdown'
	| 'headingCount'
	| 'tasks'
	| 'footer'
	| 'language';

/**
 * Declarative settings for Obsidian 1.13.0 and later.
 * Keep the items and their order in sync with HeadingMapSettingTab.display().
 */
export function buildSettingDefinitions(
	language: ResolvedLanguage,
): SettingDefinitionGroup<SettingKey>[] {
	const tr = (key: TranslationKey) => t(language, key);

	const row = (label: Label, control: SettingRow['control']): SettingRow => ({
		name: tr(`settings.${label}.name`),
		desc: tr(`settings.${label}.desc`),
		control,
	});

	const toggle = (key: ToggleKey, label: Label): SettingRow =>
		row(label, { type: 'toggle', key });

	const dropdown = (
		key: 'trackingMode' | 'countUnit' | 'uiLanguage',
		label: 'tracking' | 'unit' | 'language',
		values: readonly string[],
	): SettingRow => {
		const options: Record<string, string> = {};
		for (const value of values) {
			options[value] = tr(`settings.${label}.${value}` as TranslationKey);
		}
		return row(label, {
			type: 'dropdown',
			key,
			options,
		});
	};

	const group = (
		name: 'general' | 'appearance' | 'navigation' | 'statistics' | 'language',
		items: SettingRow[],
	): SettingDefinitionGroup<SettingKey> => ({
		type: 'group',
		heading: tr(`settings.group.${name}`),
		items,
	});

	return [
		group('general', [
			row('depth', {
				type: 'slider',
				key: 'maxDepth',
				min: MIN_DEPTH,
				max: MAX_DEPTH,
				step: 1,
			}),
		]),
		group('appearance', [
			toggle('compactMode', 'compact'),
			toggle('showIndentGuides', 'guides'),
			toggle('showToolbar', 'toolbar'),
			toggle('showHeadingTooltips', 'tooltips'),
		]),
		group('navigation', [
			dropdown('trackingMode', 'tracking', TRACKING_MODES),
			toggle('showActiveHighlight', 'highlight'),
		]),
		group('statistics', [
			toggle('showOutlineStats', 'outlineStats'),
			toggle('showCharCount', 'chars'),
			toggle('showCharCountUnits', 'units'),
			dropdown('countUnit', 'unit', COUNT_UNITS),
			toggle('includeMarkdownInCharCount', 'markdown'),
			toggle('includeHeadingInCharCount', 'headingCount'),
			toggle('showUnfinishedTasks', 'tasks'),
			toggle('showStatsFooter', 'footer'),
		]),
		group('language', [dropdown('uiLanguage', 'language', UI_LANGUAGES)]),
	];
}

export function isSettingKey(
	defaults: HeadingMapSettings,
	key: string,
): key is SettingKey {
	return Object.prototype.hasOwnProperty.call(defaults, key);
}

/**
 * Writes `value` to `settings[key]` when it is a value the matching control
 * can produce. Returns false and leaves `settings` untouched otherwise.
 */
export function applySettingValue(
	settings: HeadingMapSettings,
	defaults: HeadingMapSettings,
	key: string,
	value: unknown,
): key is SettingKey {
	if (
		!isSettingKey(defaults, key) ||
		!isValidSettingValue(defaults, key, value)
	) {
		return false;
	}
	writeSetting(settings, key, value as HeadingMapSettings[SettingKey]);
	return true;
}

function writeSetting<K extends SettingKey>(
	settings: HeadingMapSettings,
	key: K,
	value: HeadingMapSettings[K],
): void {
	settings[key] = value;
}

function isValidSettingValue(
	defaults: HeadingMapSettings,
	key: SettingKey,
	value: unknown,
): boolean {
	if (typeof value !== typeof defaults[key]) {
		return false;
	}
	if (typeof value === 'number') {
		return (
			Number.isInteger(value) && value >= MIN_DEPTH && value <= MAX_DEPTH
		);
	}
	const choices = CHOICES[key];
	return choices ? choices.includes(String(value)) : true;
}
