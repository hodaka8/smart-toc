import obsidianmd from 'eslint-plugin-obsidianmd';
import globals from 'globals';
import { globalIgnores, defineConfig } from 'eslint/config';

export default defineConfig(
	globalIgnores([
		'node_modules',
		'dist',
		'esbuild.config.mjs',
		'version-bump.mjs',
		'versions.json',
		'main.js',
		'package.json',
		'package-lock.json',
		'tsconfig.json',
		'tests',
	]),
	{
		languageOptions: {
			globals: {
				...globals.browser,
			},
			parserOptions: {
				projectService: {
					allowDefaultProject: ['eslint.config.mts', 'manifest.json'],
				},
				tsconfigRootDir: import.meta.dirname,
				extraFileExtensions: ['.json'],
			},
		},
	},
	...obsidianmd.configs.recommended,
	{
		// The fallback settings tab for Obsidian < 1.13.0 still needs these.
		files: ['src/settings.ts'],
		rules: {
			'@typescript-eslint/no-deprecated': [
				'warn',
				{
					allow: [
						{ from: 'file', name: 'display' },
						{ from: 'package', package: 'obsidian', name: 'setDynamicTooltip' },
					],
				},
			],
		},
	},
);
