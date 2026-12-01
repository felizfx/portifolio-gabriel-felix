<script lang="ts">
	import { scroll } from '../state/scroll.svelte';
</script>

<div class="track" aria-hidden="true">
	<div class="fill" style:transform="scaleX({scroll.page})"></div>
</div>

<style>
	.track {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 60;
		height: 3px;
		pointer-events: none;
	}
	.fill {
		height: 100%;
		background: var(--accent);
		transform-origin: left;
	}
</style>
