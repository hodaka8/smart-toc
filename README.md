# Smart TOC

Shows the active note outline in the Obsidian sidebar. Click a heading to jump to it, follow the current section while you read or write, and see character counts plus unfinished tasks for each section.

## Features

- Left sidebar outline for the active Markdown note
- Click a heading to jump to that section in editing or reading view
- Current section highlight: scroll position while reading, cursor position while writing
- Character counts that work for Japanese notes, plus unfinished task counts
- Interface language follows Obsidian, with Japanese and English

## How to use

1. Enable **Smart TOC** under **Settings → Community plugins**.
2. Open a Markdown note.
3. Click the list icon in the left ribbon, or run **Smart TOC: Open Smart TOC** from the command palette.
4. Click a heading in the sidebar to jump to it.

Configure heading depth, tracking mode, counts, and interface language under **Settings → Smart TOC**.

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
npm run lint
```

## License

This project is licensed under the [MIT License](LICENSE).
