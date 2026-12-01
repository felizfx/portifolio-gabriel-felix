<script lang="ts">
	import '@fontsource-variable/bricolage-grotesque';
	import '@fontsource-variable/inter';
	import '#lib/design-system/tokens.css';
	import '#lib/design-system/base.css';

	let { children } = $props();
</script>

<div class="app">
	{@render children()}
</div>

<style>
	.app {
		position: relative;
		isolation: isolate;
		min-height: 100vh;
	}
</style>
