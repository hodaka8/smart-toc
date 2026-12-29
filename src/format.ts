export function formatCount(value: number): string {
	return Math.trunc(value).toLocaleString('en-US');
}
