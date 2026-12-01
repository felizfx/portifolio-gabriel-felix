<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { NoToneMapping } from 'three';
	import { motion } from '../state/motion.svelte';
	import VoxelSwarm from './VoxelSwarm.svelte';

	type Props = {
		count: number;
		maxDpr: number;
		staticIndex: number;
		onready?: () => void;
		onlost?: () => void;
	};
	let { count, maxDpr, staticIndex, onready, onlost }: Props = $props();

	// Com animações ligadas o laço roda todo quadro; pausado, só desenha quando algo muda.
	let renderMode = $derived<'always' | 'on-demand'>(motion.enabled ? 'always' : 'on-demand');
</script>

<Canvas {renderMode} dpr={[1, maxDpr]} toneMapping={NoToneMapping} shadows={false}>
	<VoxelSwarm {count} {staticIndex} {onready} {onlost} />
</Canvas>
