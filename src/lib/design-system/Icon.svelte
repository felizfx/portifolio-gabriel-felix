<script lang="ts" module>
	export type IconName =
		| 'github'
		| 'linkedin'
		| 'mail'
		| 'copy'
		| 'external'
		| 'pause'
		| 'play'
		| 'arrow-up'
		| 'arrow-down'
		| 'close';

	/** Caminhos em viewBox 24×24, traço (stroke). */
	const PATHS: Record<IconName, string[]> = {
		github: [
			'M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.100 5.400 3.100a4.200 4.200 0 0 0-.100 3.200A4.600 4.600 0 0 0 4 9.500c0 4.600 2.700 5.700 5.500 6-.600.600-.600 1.200-.500 2V21'
		],
		linkedin: [
			'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z',
			'M2 9h4v12H2z',
			'M4 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'
		],
		mail: ['M3 5h18v14H3z', 'm3 7 9 6 9-6'],
		copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
		external: ['M14 4h6v6', 'M20 4 10 14', 'M18 14v6H4V6h6'],
		pause: ['M8 5v14', 'M16 5v14'],
		play: ['M7 4v16l13-8z'],
		'arrow-up': ['M12 19V5', 'm5 12 7-7 7 7'],
		'arrow-down': ['M12 5v14', 'm19 12-7 7-7-7'],
		close: ['M6 6l12 12', 'M18 6 6 18']
	};
</script>

<script lang="ts">
	let { name, size = 20 }: { name: IconName; size?: number } = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	focusable="false"
>
	{#each PATHS[name] as d (d)}
		<path {d} />
	{/each}
</svg>

<style>
	svg {
		flex: none;
	}
</style>
