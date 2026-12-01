<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onMount } from 'svelte';
	import {
		BoxGeometry,
		BufferGeometry,
		Color,
		EdgesGeometry,
		Float32BufferAttribute,
		Group,
		InstancedMesh,
		LineBasicMaterial,
		LineSegments,
		Mesh,
		MeshStandardMaterial,
		Object3D,
		PerspectiveCamera,
		SRGBColorSpace,
		Vector3
	} from 'three';
	import { motion } from '../state/motion.svelte';
	import { scroll } from '../state/scroll.svelte';
	import { BLINK_MS, blinkClosed, isDoubleBlink, lidCovers, nextBlinkDelay } from './blink';
	import { gazeOffset, idleGaze } from './gaze';
	import { morphSlot, type Pose } from './morph';
	import { assembly, cameraPose, mascotPose, type CameraPose, type MascotPose } from './rig';
	import { RED_300, RED_500, RED_700, RED_900 } from './shapes/colors';
	import { EYE_HALF_HEIGHT, SHAPES } from './shapes/index';
	import { fitShape, mulberry32, scatterSlots } from './slots';
	import { MAT, STATIONS } from './stations';
	import type { Slot } from './types';

	/**
	 * O mundo 3D: uma bancada por seção, a câmera que voa entre elas conforme a rolagem
	 * e o olho (mascote) que acompanha. Toda a matemática vem de módulos puros e testados
	 * (rig, morph, blink, gaze); aqui só ligamos isso ao three.js.
	 */
	type Props = {
		/** estação mostrada quando as animações estão pausadas */
		staticIndex: number;
		onready?: () => void;
		onlost?: () => void;
	};
	let { staticIndex, onready, onlost }: Props = $props();

	const CAMERA_FOV = 32;
	const CUBE_SIZE = 0.9;
	const DESKTOP_MIN_WIDTH = 900;
	const INTRO_MS = 1600;
	const POINTER_IDLE_MS = 4000;
	const DOUBLE_BLINK_GAP_MS = 120;
	const LOOSE_RADIUS = 12;
	const IRIS_PARTS = new Set(['iris', 'pupil', 'glint']);

	const { renderer, size, invalidate } = useThrelte();

	const scratchColor = new Color();
	const toLinear = (slot: Slot): Slot => {
		scratchColor.setRGB(slot.r, slot.g, slot.b, SRGBColorSpace);
		return { ...slot, r: scratchColor.r, g: scratchColor.g, b: scratchColor.b };
	};
	const toSlots = (id: keyof typeof SHAPES) =>
		fitShape(SHAPES[id].voxels, SHAPES[id].voxels.length).map(toLinear);

	const cubeGeometry = new BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
	const cubeMaterial = new MeshStandardMaterial({ roughness: 0.55, metalness: 0 });
	const dummy = new Object3D();
	const pose: Pose = { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, scale: 0, rotX: 0, rotY: 0 };

	// ---- o olho ----
	const eyeSlots = toSlots('eye');
	const eyeCount = eyeSlots.length;
	const eyeScatter = scatterSlots(eyeCount, 14, mulberry32(7)).map(toLinear);
	const eyeMesh = new InstancedMesh(cubeGeometry, cubeMaterial, eyeCount);
	eyeMesh.frustumCulled = false;
	const mascot = new Group();
	mascot.add(eyeMesh);
	const lid = new Color(RED_500);

	// ---- objetos das estações: um único InstancedMesh, com uma faixa de cubos por estação ----
	type PropRange = { station: number; start: number; home: Slot[]; loose: Slot[]; drawn: number };
	const ranges: PropRange[] = [];
	let propCount = 0;
	STATIONS.forEach((station, index) => {
		if (!station.prop) return;
		const { x, y, z } = station.center;
		const home = toSlots(station.prop).map((slot) => ({ ...slot, x: slot.x + x, y: slot.y + y, z: slot.z + z }));
		// soltos, os cubos flutuam em volta da estação, acima do tapete, e ficam menores
		const loose = scatterSlots(home.length, LOOSE_RADIUS, mulberry32(31 + index)).map((slot, i) => ({
			...home[i],
			x: slot.x + x,
			y: Math.abs(slot.y) + 2 + y,
			z: slot.z + z,
			scale: 0.6
		}));
		ranges.push({ station: index, start: propCount, home, loose, drawn: -1 });
		propCount += home.length;
	});
	const propMesh = new InstancedMesh(cubeGeometry, cubeMaterial, propCount);
	propMesh.frustumCulled = false;

	// ---- tapetes ----
	const world = new Group();
	world.add(propMesh);
	const disposables: { dispose(): void }[] = [cubeGeometry, cubeMaterial];
	{
		const matGeometry = new BoxGeometry(MAT.width, MAT.height, MAT.depth);
		const matMaterial = new MeshStandardMaterial({ color: new Color(RED_900), roughness: 0.9 });
		const edgeGeometry = new EdgesGeometry(matGeometry);
		const edgeMaterial = new LineBasicMaterial({ color: new Color(RED_300), transparent: true, opacity: 0.55 });
		const gridMaterial = new LineBasicMaterial({ color: new Color(RED_700), transparent: true, opacity: 0.7 });
		const points: number[] = [];
		const halfW = MAT.width / 2;
		const halfD = MAT.depth / 2;
		for (let gx = -halfW + 4; gx < halfW; gx += 4) points.push(gx, 0, -halfD, gx, 0, halfD);
		for (let gz = -halfD + 3; gz < halfD; gz += 4) points.push(-halfW, 0, gz, halfW, 0, gz);
		const gridGeometry = new BufferGeometry();
		gridGeometry.setAttribute('position', new Float32BufferAttribute(points, 3));
		disposables.push(matGeometry, matMaterial, edgeGeometry, edgeMaterial, gridMaterial, gridGeometry);

		for (const station of STATIONS) {
			const mat = new Group();
			mat.position.set(station.center.x, station.center.y - MAT.height / 2, station.center.z);
			const grid = new LineSegments(gridGeometry, gridMaterial);
			grid.position.y = MAT.height / 2 + 0.02;
			mat.add(new Mesh(matGeometry, matMaterial), new LineSegments(edgeGeometry, edgeMaterial), grid);
			world.add(mat);
		}
	}

	const camera = new PerspectiveCamera(CAMERA_FOV, 1, 1, 400);
	const cam: CameraPose = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };
	const mas: MascotPose = { x: 0, y: 0, z: 0, scale: 1 };
	const target = new Vector3();
	const projected = new Vector3();

	// ---- estado da animação (fora da reatividade: muda todo quadro) ----
	const rng = mulberry32(Date.now() >>> 0);
	let position = 0; // posição contínua entre estações: 1.5 = meio do voo da 1 para a 2
	let introStart = -1;
	let blinkStart = -1;
	let nextBlinkAt = 0;
	let pendingDouble = false;
	let pointerX = 0; // ponteiro em coordenadas de tela normalizadas (-1..1)
	let pointerY = 0;
	let lastPointerAt = -Infinity;
	let finePointer = true;
	let tiltX = 0;
	let tiltY = 0;
	let clock = 0;
	let announced = false;

	/** Enquadramento: o assunto fica à direita no desktop e no alto no celular; o texto ocupa o resto. */
	function layout(): void {
		const { width, height } = size.current;
		if (width === 0 || height === 0) return;
		if (width >= DESKTOP_MIN_WIDTH) camera.setViewOffset(width, height, -0.2 * width, 0, width, height);
		else camera.setViewOffset(width, height, 0, 0.2 * height, width, height);
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
	}

	function placeCamera(): void {
		cameraPose(position, cam);
		target.set(cam.tx, cam.ty, cam.tz);
		camera.position.set(cam.x, cam.y, cam.z);
		// em tela estreita a câmera recua para o assunto caber na largura
		const { width, height } = size.current;
		const aspect = height > 0 ? width / height : 1;
		if (aspect < 1.2) camera.position.sub(target).multiplyScalar(Math.min(2.4, 1.2 / aspect)).add(target);
		camera.lookAt(target);
	}

	function scheduleBlink(now: number): void {
		nextBlinkAt = now + nextBlinkDelay(rng);
		pendingDouble = isDoubleBlink(rng);
	}

	/** Quanto o olho está fechado agora; cuida da agenda de piscadas. */
	function currentBlink(now: number): number {
		if (blinkStart < 0 && now >= nextBlinkAt) blinkStart = now;
		if (blinkStart < 0) return 0;
		const elapsed = now - blinkStart;
		if (elapsed <= BLINK_MS) return blinkClosed(elapsed);
		blinkStart = -1;
		if (pendingDouble) {
			pendingDouble = false;
			nextBlinkAt = now + DOUBLE_BLINK_GAP_MS;
		} else {
			scheduleBlink(now);
		}
		return 0;
	}

	function writeInstance(mesh: InstancedMesh, index: number): void {
		dummy.position.set(pose.x, pose.y, pose.z);
		dummy.rotation.set(pose.rotX, pose.rotY, 0);
		dummy.scale.setScalar(pose.scale);
		dummy.updateMatrix();
		mesh.setMatrixAt(index, dummy.matrix);
		mesh.setColorAt(index, scratchColor.setRGB(pose.r, pose.g, pose.b));
	}

	/** Desenha o olho. `intro` < 1 é a entrada (cubos soltos se juntando). */
	function writeEye(intro: number, gazeX: number, gazeY: number, closed: number): void {
		for (let i = 0; i < eyeCount; i++) {
			const slot = eyeSlots[i];
			if (intro < 1) {
				morphSlot(eyeScatter[i], slot, intro, i, pose);
			} else {
				morphSlot(slot, slot, 0, i, pose);
				if (IRIS_PARTS.has(slot.part)) {
					pose.x += gazeX;
					pose.y += gazeY;
				}
				if (closed > 0 && slot.part !== 'frame' && lidCovers(slot.y, EYE_HALF_HEIGHT, closed)) {
					pose.r = lid.r;
					pose.g = lid.g;
					pose.b = lid.b;
				}
			}
			writeInstance(eyeMesh, i);
		}
		eyeMesh.instanceMatrix.needsUpdate = true;
		if (eyeMesh.instanceColor) eyeMesh.instanceColor.needsUpdate = true;
	}

	/** Desenha os objetos: montados perto da câmera, cubos soltos girando longe dela. */
	function writeProps(animated: boolean): void {
		let changed = false;
		for (const range of ranges) {
			const built = assembly(position, range.station);
			const near = Math.abs(position - range.station) < 1.6;
			// montado e parado, ou longe demais para se ver o giro: não precisa redesenhar
			if (built === range.drawn && (built === 1 || !animated || !near)) continue;
			range.drawn = built;
			changed = true;
			const drift = animated ? (1 - built) * clock : 0;
			for (let i = 0; i < range.home.length; i++) {
				morphSlot(range.loose[i], range.home[i], built, i, pose);
				pose.rotX += drift * (0.3 + (i % 5) * 0.12);
				pose.rotY += drift * (0.2 + (i % 7) * 0.1);
				pose.y += Math.sin(drift * 0.8 + i) * 0.4 * (1 - built);
				writeInstance(propMesh, range.start + i);
			}
		}
		if (changed) {
			propMesh.instanceMatrix.needsUpdate = true;
			if (propMesh.instanceColor) propMesh.instanceColor.needsUpdate = true;
		}
	}

	function announce(): void {
		if (announced) return;
		announced = true;
		onready?.();
	}

	/** Um quadro da animação. */
	function animate(delta: number): void {
		const now = performance.now();
		clock += delta;

		// rolagem suavizada
		const wanted = scroll.index + scroll.t;
		position += (wanted - position) * (1 - Math.exp(-delta * 7));
		if (Math.abs(wanted - position) < 0.0005) position = wanted;

		placeCamera();
		writeProps(true);

		// entrada: cubos soltos formam o olho (só se a página abriu no topo)
		let intro = 1;
		if (introStart >= 0) {
			intro = Math.min(1, (now - introStart) / INTRO_MS);
			if (intro >= 1 || position > 0.02) {
				introStart = -1;
				intro = 1;
				scheduleBlink(now);
			}
		}

		// o olho voa com a câmera e fica sempre de frente para ela
		mascotPose(position, mas);
		mascot.position.set(mas.x, mas.y + Math.sin(clock * 1.2) * 0.3 * mas.scale, mas.z);
		mascot.scale.setScalar(mas.scale);

		// olhar: segue o ponteiro (em relação a onde o olho aparece na tela); sem ponteiro, passeia
		const followsPointer = finePointer && now - lastPointerAt < POINTER_IDLE_MS;
		let gazeX = 0;
		let gazeY = 0;
		let leanX = 0;
		let leanY = 0;
		if (intro >= 1) {
			if (followsPointer) {
				projected.copy(mascot.position).project(camera);
				leanX = pointerX - projected.x;
				leanY = pointerY - projected.y;
				const gaze = gazeOffset(leanX, leanY);
				gazeX = gaze.dx;
				gazeY = gaze.dy;
			} else {
				const gaze = idleGaze(now);
				gazeX = gaze.dx;
				gazeY = gaze.dy;
			}
		}
		writeEye(intro, gazeX, gazeY, intro >= 1 ? currentBlink(now) : 0);

		const ease = 1 - Math.exp(-delta * 5);
		tiltY += (Math.max(-1, Math.min(1, leanX)) * 0.3 - tiltY) * ease;
		tiltX += (Math.max(-1, Math.min(1, -leanY)) * 0.2 - tiltX) * ease;
		mascot.quaternion.copy(camera.quaternion);
		mascot.rotateX(tiltX);
		mascot.rotateY(tiltY);

		announce();
	}

	/** Quadro parado, para quando as animações estão pausadas. */
	function drawStatic(stationIndex: number): void {
		position = Math.min(STATIONS.length - 1, Math.max(0, stationIndex));
		placeCamera();
		for (const range of ranges) range.drawn = -1;
		writeProps(false);
		mascotPose(position, mas);
		mascot.position.set(mas.x, mas.y, mas.z);
		mascot.scale.setScalar(mas.scale);
		mascot.quaternion.copy(camera.quaternion);
		writeEye(1, 0, 0, 0);
		announce();
		invalidate();
	}

	const { start, stop } = useTask(animate, { autoStart: false });

	$effect(() => {
		// depende do tamanho do canvas: reenquadra ao redimensionar ou girar o aparelho
		void size.current;
		layout();
		if (!motion.enabled) drawStatic(staticIndex);
	});

	$effect(() => {
		if (motion.enabled) {
			start();
			return stop;
		}
		drawStatic(staticIndex);
	});

	onMount(() => {
		position = scroll.index + scroll.t;
		const now = performance.now();
		if (motion.enabled && scroll.y < 10) introStart = now;
		else scheduleBlink(now);

		try {
			finePointer = window.matchMedia('(pointer: fine)').matches;
		} catch {
			finePointer = true;
		}

		const onPointerMove = (event: PointerEvent) => {
			// mesmas coordenadas da projeção da câmera, já descontando o enquadramento deslocado
			const desktop = window.innerWidth >= DESKTOP_MIN_WIDTH;
			pointerX = (event.clientX / window.innerWidth) * 2 - 1 - (desktop ? 0.4 : 0);
			pointerY = -((event.clientY / window.innerHeight) * 2 - 1) - (desktop ? 0 : 0.4);
			lastPointerAt = performance.now();
		};
		const canvas = renderer.domElement;
		const onContextLost = (event: Event) => {
			event.preventDefault();
			onlost?.();
		};
		window.addEventListener('pointermove', onPointerMove, { passive: true });
		canvas.addEventListener('webglcontextlost', onContextLost);

		return () => {
			window.removeEventListener('pointermove', onPointerMove);
			canvas.removeEventListener('webglcontextlost', onContextLost);
			for (const item of disposables) item.dispose();
			eyeMesh.dispose();
			propMesh.dispose();
		};
	});
</script>

<T is={camera} makeDefault manual />
<T.AmbientLight intensity={1.5} />
<T.DirectionalLight position={[-8, 14, 20]} intensity={2.2} />
<T is={world} />
<T is={mascot} />
