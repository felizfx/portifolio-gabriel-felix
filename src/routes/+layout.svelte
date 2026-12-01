<script lang="ts">
	import '@fontsource-variable/bricolage-grotesque';
	import '@fontsource-variable/inter';
	import '#lib/design-system/tokens.css';
	import '#lib/design-system/base.css';
	import { SkipLink, Toast } from '#lib/design-system/index.ts';

	let { children } = $props();
</script>

<SkipLink />
<div class="app">
	{@render children()}
</div>
<Toast />

<style>
	.app {
		position: relative;
		isolation: isolate;
		min-height: 100vh;
	}
</style>
