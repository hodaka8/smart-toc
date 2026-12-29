import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';
import type { SettingDefinitionControl, SettingDefinitionGroup } from 'obsidian';
import type * as I18n from '../src/i18n';
import type * as Settings from '../src/settings';
import type { HeadingMapSettings, HeadingMapSettingTab } from '../src/settings';
import type * as Mock from './obsidian-mock';

const jiti = createJiti(import.meta.url, {
	alias: {
		obsidian: fileURLToPath(new URL('./obsidian-mock.ts', import.meta.url)),
	},
});
const { DEFAULT_SETTINGS, HeadingMapSettingTab: Tab } = jiti(
	'../src/settings.ts',
) as typeof Settings;
const { resolveLanguage, t } = jiti('../src/i18n.ts') as typeof I18n;

type Row = SettingDefinitionControl<keyof HeadingMapSettings>;

function setup(saved: Partial<HeadingMapSettings> = {}) {
	const calls: string[] = [];
	const plugin = {
		settings: { ...DEFAULT_SETTINGS, ...saved } as HeadingMapSettings,
		language() {
			return resolveLanguage(this.settings.uiLanguage);
		},
		async saveSettings() {
			calls.push('save');
		},
		refreshViews() {
			calls.push('refresh');
		},
	};
	const tab = new Tab(
		{} as HeadingMapSettingTab['app'],
		plugin as unknown as HeadingMapSettingTab['plugin'],
	);
	const mock = tab as unknown as Mock.PluginSettingTab;
	const groups = () =>
		tab.getSettingDefinitions() as SettingDefinitionGroup<
			keyof HeadingMapSettings
		>[];
	const rows = () => groups().flatMap((group) => (group.items ?? []) as Row[]);
	return { plugin, tab, mock, calls, groups, rows };
}

function otherValue(row: Row, current: unknown): unknown {
	const { control } = row;
	if (control.type === 'slider') return 3;
	if (control.type === 'dropdown') {
		return Object.keys(control.options).find((option) => option !== current);
	}
	return !current;
}

describe('declarative settings', () => {
	it('covers every setting exactly once', () => {
		const keys = setup().rows().map((row) => row.control.key);
		assert.deepEqual([...keys].sort(), Object.keys(DEFAULT_SETTINGS).sort());
	});

	for (const uiLanguage of ['en', 'ja'] as const) {
		it(`matches the legacy display() tab (${uiLanguage})`, async () => {
			const legacy = setup({ uiLanguage, maxDepth: 4 });
			const modern = setup({ uiLanguage, maxDepth: 4 });
			legacy.tab.display();

			const legacyLayout = legacy.mock.containerEl.rows.map((row) =>
				row.heading
					? { heading: row.name }
					: {
							name: row.name,
							desc: row.desc,
							type: row.control?.type,
							value: row.control?.value,
							limits: row.control?.limits,
							options: row.control?.options,
						},
			);
			const modernLayout = modern.groups().flatMap((group) => [
				{ heading: group.heading },
				...((group.items ?? []) as Row[]).map(({ name, desc, control }) => ({
					name,
					desc,
					type: control.type,
					value: modern.tab.getControlValue(control.key),
					limits:
						control.type === 'slider'
							? [control.min, control.max, control.step]
							: undefined,
					options: control.type === 'dropdown' ? control.options : {},
				})),
			]);
			assert.deepEqual(modernLayout, legacyLayout);

			const legacyControls = legacy.mock.containerEl.rows.flatMap((row) =>
				row.control ? [row.control] : [],
			);
			const rows = modern.rows();
			for (const [index, row] of rows.entries()) {
				const value = otherValue(row, modern.tab.getControlValue(row.control.key));
				legacy.calls.length = 0;
				modern.calls.length = 0;
				await legacyControls[index]?.change(value);
				await modern.tab.setControlValue(row.control.key, value);
				assert.equal(modern.plugin.settings[row.control.key], value);
				assert.deepEqual(modern.plugin.settings, legacy.plugin.settings);
				assert.deepEqual(modern.calls, ['save', 'refresh']);
				assert.deepEqual(modern.calls, legacy.calls);
			}
		});
	}

	it('rebuilds labels in the new language without rendering display()', async () => {
		const { tab, mock, rows } = setup({ uiLanguage: 'en' });
		assert.equal(rows()[0]?.name, t('en', 'settings.depth.name'));
		await tab.setControlValue('uiLanguage', 'ja');
		assert.equal(mock.updates, 1);
		assert.equal(rows()[0]?.name, t('ja', 'settings.depth.name'));
		assert.equal(mock.containerEl.rows.length, 0);
	});

	it('reads changes made outside the settings tab', () => {
		const { plugin, tab } = setup();
		plugin.settings.maxDepth = 2;
		plugin.settings.compactMode = true;
		assert.equal(tab.getControlValue('maxDepth'), 2);
		assert.equal(tab.getControlValue('compactMode'), true);
	});

	it('ignores unknown keys and invalid values', async () => {
		const { plugin, tab, calls } = setup();
		await tab.setControlValue('unknown', true);
		await tab.setControlValue('toString', true);
		await tab.setControlValue('maxDepth', 7);
		await tab.setControlValue('compactMode', 'true');
		await tab.setControlValue('trackingMode', 'nope');
		assert.equal(tab.getControlValue('toString'), undefined);
		assert.deepEqual(plugin.settings, DEFAULT_SETTINGS);
		assert.deepEqual(calls, []);
	});
});
