import { getLanguage } from 'obsidian';

export type UiLanguageSetting = 'auto' | 'ja' | 'en';
export type ResolvedLanguage = 'ja' | 'en';

const TRANSLATIONS = {
	en: {
		'ribbon.open': 'Open Smart TOC',
		'command.open': 'Open Smart TOC',
		'command.toggle': 'Toggle Smart TOC',
		'command.next': 'Go to next heading',
		'command.previous': 'Go to previous heading',
		'command.current': 'Go to current heading',
		'command.focusFilter': 'Focus Smart TOC filter',
		'view.title': 'Smart TOC',
		'view.empty.noNote': 'Open a Markdown note to see its headings.',
		'view.empty.noHeadings': 'No headings found in this note.',
		'view.filter.placeholder': 'Filter headings',
		'view.chars': '{count} chars',
		'view.words': '{count} words',
		'view.tasks': '{count} open',
		'settings.depth.name': 'Maximum heading depth',
		'settings.depth.desc':
			'Only headings at or above this level appear in the outline (1 = h1 only, 6 = h1–h6).',
		'settings.tracking.name': 'Tracking mode',
		'settings.tracking.desc':
			'Choose how the current heading is highlighted while you read or write.',
		'settings.tracking.auto': 'Auto (scroll while reading, cursor while writing)',
		'settings.tracking.scroll': 'Always follow scroll position',
		'settings.tracking.cursor': 'Always follow cursor position',
		'settings.chars.name': 'Show counts',
		'settings.chars.desc':
			'Show the character or word count of each section.',
		'settings.unit.name': 'Count unit',
		'settings.unit.desc':
			'Count characters or whitespace-separated words. Word counts work best for languages such as English and Spanish.',
		'settings.unit.characters': 'Characters',
		'settings.unit.words': 'Words',
		'settings.markdown.name': 'Include Markdown markers',
		'settings.markdown.desc':
			'Count Markdown markers such as heading hashes, emphasis, and links.',
		'settings.headingCount.name': 'Include heading line',
		'settings.headingCount.desc':
			'Count the current heading line. Child heading lines still count toward the parent section.',
		'settings.tasks.name': 'Show unfinished tasks',
		'settings.tasks.desc':
			'Show how many unfinished tasks are in each section.',
		'settings.language.name': 'Interface language',
		'settings.language.desc':
			'Choose the language for commands, settings, and the sidebar. Reload the plugin after changing this.',
		'settings.language.auto': 'Auto (follow Obsidian)',
		'settings.language.ja': 'Japanese',
		'settings.language.en': 'English',
	},
	ja: {
		'ribbon.open': 'Smart TOC を開く',
		'command.open': 'Smart TOC を開く',
		'command.toggle': 'Smart TOC を開く / 閉じる',
		'command.next': '次の見出しへ移動',
		'command.previous': '前の見出しへ移動',
		'command.current': '現在の見出しへ移動',
		'command.focusFilter': 'Smart TOC の絞り込みにフォーカス',
		'view.title': 'Smart TOC',
		'view.empty.noNote': '見出しを表示するには Markdown ノートを開いてください。',
		'view.empty.noHeadings': 'このノートに見出しはありません。',
		'view.filter.placeholder': '見出しを絞り込む',
		'view.chars': '{count}文字',
		'view.words': '{count}語',
		'view.tasks': '未完了 {count}',
		'settings.depth.name': '見出しの最大深さ',
		'settings.depth.desc':
			'このレベルまでの見出しを目次に表示します（1 は h1 のみ、6 は h1〜h6）。',
		'settings.tracking.name': '現在位置の追従',
		'settings.tracking.desc':
			'閲覧中と執筆中に、現在の見出しをどう強調するかを選びます。',
		'settings.tracking.auto': '自動（閲覧中はスクロール、執筆中はカーソル）',
		'settings.tracking.scroll': '常にスクロール位置に合わせる',
		'settings.tracking.cursor': '常にカーソル位置に合わせる',
		'settings.chars.name': 'カウントを表示',
		'settings.chars.desc': '各節の文字数または単語数を表示します。',
		'settings.unit.name': 'カウント単位',
		'settings.unit.desc':
			'文字数か、空白で区切った単語数かを選びます。単語数は英語やスペイン語などに向いています。',
		'settings.unit.characters': '文字数',
		'settings.unit.words': '単語数',
		'settings.markdown.name': 'マークダウン記号を含める',
		'settings.markdown.desc':
			'見出しの # や強調、リンクなどの記号も数えます。',
		'settings.headingCount.name': '見出し行を含める',
		'settings.headingCount.desc':
			'その見出し行も数えます。子見出しの行は親の節に残します。',
		'settings.tasks.name': '未完了タスクを表示',
		'settings.tasks.desc': '各節にある未完了タスクの数を表示します。',
		'settings.language.name': '表示言語',
		'settings.language.desc':
			'コマンド、設定、サイドバーの言語を選びます。変更後はプラグインを再読み込みしてください。',
		'settings.language.auto': '自動（Obsidian に合わせる）',
		'settings.language.ja': '日本語',
		'settings.language.en': '英語',
	},
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.en;

export function resolveLanguage(setting: UiLanguageSetting): ResolvedLanguage {
	if (setting === 'ja' || setting === 'en') {
		return setting;
	}

	const language = getLanguage().toLowerCase();
	return language === 'ja' || language.startsWith('ja') ? 'ja' : 'en';
}

export function t(
	language: ResolvedLanguage,
	key: TranslationKey,
	vars?: Record<string, string | number>,
): string {
	let text: string = TRANSLATIONS[language][key] ?? TRANSLATIONS.en[key];
	if (!vars) {
		return text;
	}

	for (const [name, value] of Object.entries(vars)) {
		text = text.replaceAll(`{${name}}`, String(value));
	}
	return text;
}
