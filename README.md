# Smart TOC

**English** | [日本語](README.ja.md)

Shows the active note outline in the Obsidian sidebar. Click a heading to jump to it, follow the current section while you read or write, and see character counts plus unfinished tasks for each section.

## Features

- Left sidebar outline for the active Markdown note
- Flat outline rows with nested indentation, optional indentation guides, and collapse controls
- Filter headings by name; matching headings stay visible with their parent headings
- Click a heading to jump to that section in editing or reading view
- Current section highlight: scroll position while reading, cursor position while writing (can be turned off)
- Tracking mode: automatic, always follow scroll, or always follow the cursor
- Limit the outline to a chosen heading depth from H1 to H6
- Character or word counts that work for Japanese notes, plus unfinished task counts
- Compact toolbar for toggling current-heading highlight, expanding or collapsing the outline, changing heading depth, toggling statistics, and opening display options
- Statistics footer with whole-note character, heading, and unfinished task totals
- Compact mode for denser outlines
- Optional character-count units beside each heading
- Interface language follows Obsidian, with Japanese and English (※管理画面は日本語にも対応しています。)

## How to use

1. Enable **Smart TOC** under **Settings → Community plugins**.
2. Open a Markdown note.
3. Click the list icon in the left ribbon, or run **Smart TOC: Open Smart TOC** from the command palette.
4. Click a heading in the sidebar to jump to it.
5. Type in **Filter headings** to narrow the outline, or run **Smart TOC: Focus Smart TOC filter**.
6. Use the toolbar to turn current-heading highlight on or off, expand or collapse sections, change heading depth, toggle statistics, or open view options.

Configure heading depth, appearance, tracking mode, current-heading highlight, counts, count units, statistics, and interface language under **Settings → Smart TOC**.

## Hotkeys

Smart TOC does not assign default hotkeys. Open **Settings → Hotkeys**, search for **Smart TOC**, and assign a key to any command.

Available commands:

- **Open Smart TOC**
- **Toggle Smart TOC**
- **Go to next heading**
- **Go to previous heading**
- **Go to current heading**
- **Focus Smart TOC filter**

## Installation

### Manually installing the plugin

Copy `main.js`, `manifest.json`, and `styles.css` into:

```
<YourVault>/.obsidian/plugins/hodapress-smart-toc/
```

Reload Obsidian and enable **Smart TOC** under **Settings → Community plugins**.

The plugin folder name must match the plugin id `hodapress-smart-toc`.

### Building from source

```bash
npm install
npm run build
```

This produces `main.js` at the project root, alongside `manifest.json`.

## Development

```bash
npm install
npm run dev
npm test
npm run lint
```

## License

This project is licensed under the [MIT License](LICENSE).

## Links
- [Website](https://waction.org/)
- [YouTube - HodaPress](https://www.youtube.com/@HodaPress/)
