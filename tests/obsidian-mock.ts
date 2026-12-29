// Minimal stand-in for the Obsidian runtime, used by tests/settings.test.ts.

export interface MockControl {
	type: 'toggle' | 'slider' | 'dropdown';
	value: unknown;
	limits?: number[];
	options: Record<string, string>;
	change: (value: unknown) => Promise<void>;
}

export interface MockContainer {
	rows: Setting[];
	empty(): void;
}

export function getLanguage(): string {
	return 'en';
}

export function requireApiVersion(): boolean {
	return true;
}

export class PluginSettingTab {
	containerEl: MockContainer = {
		rows: [],
		empty() {
			this.rows = [];
		},
	};
	updates = 0;

	constructor(public app: unknown) {}

	update(): void {
		this.updates++;
	}
}

class Control {
	constructor(private control: MockControl) {}
	setValue(value: unknown) {
		this.control.value = value;
		return this;
	}
	setLimits(...limits: number[]) {
		this.control.limits = limits;
		return this;
	}
	setDynamicTooltip() {
		return this;
	}
	addOption(value: string, label: string) {
		this.control.options[value] = label;
		return this;
	}
	onChange(change: (value: unknown) => Promise<void>) {
		this.control.change = change;
		return this;
	}
}

export class Setting {
	name = '';
	desc = '';
	heading = false;
	control?: MockControl;

	constructor(container: MockContainer) {
		container.rows.push(this);
	}
	setName(name: string) {
		this.name = name;
		return this;
	}
	setDesc(desc: string) {
		this.desc = desc;
		return this;
	}
	setHeading() {
		this.heading = true;
		return this;
	}
	addToggle(cb: (c: Control) => unknown) {
		return this.add('toggle', cb);
	}
	addSlider(cb: (c: Control) => unknown) {
		return this.add('slider', cb);
	}
	addDropdown(cb: (c: Control) => unknown) {
		return this.add('dropdown', cb);
	}
	private add(type: MockControl['type'], cb: (c: Control) => unknown) {
		this.control = { type, value: undefined, options: {}, change: async () => {} };
		cb(new Control(this.control));
		return this;
	}
}
