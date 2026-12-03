<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onMount, untrack } from 'svelte';
	import {
		BoxGeometry,
		BufferGeometry,
		Color,
		DirectionalLight,
		EdgesGeometry,
		Float32BufferAttribute,
		Fog,
		Group,
		InstancedMesh,
		LineBasicMaterial,
		LineSegments,
		Mesh,
		MeshBasicMaterial,
		MeshStandardMaterial,
		Object3D,
		PerspectiveCamera,
		PlaneGeometry,
		PointLight,
		SRGBColorSpace,
		Vector3
	} from 'three';
	import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
	import { council } from '../content/council';
	import { motion } from '../state/motion.svelte';
	import { scroll } from '../state/scroll.svelte';
	import { BLINK_MS, blinkClosed, isDoubleBlink, lidCovers, nextBlinkDelay } from './blink';
	import { councilStage } from './council-bridge.svelte';
	import { debrisScale, heightField, stepDebris, type Debris } from './debris';
	import { burstFor, EXPLODE_GRAVITY, EXPLODE_MS, withinRadius } from './explode';
	import { fxState } from './fx';
	import { gazeOffset, idleGaze, pointerToNdc } from './gaze';
	import { morphSlot, type Pose } from './morph';
	import { memberAngle, orbitPoint, spinToFront, type Point } from './orbit';
	import type { SceneQuality } from './quality';
	import { assembly, cameraPose, mascotPose, type CameraPose, type MascotPose } from './rig';
	import { SAND_MS, sandGrains, sandPose } from './sand';
	import { CREAM, RED_300, RED_500, RED_600, RED_700, RED_800 } from './shapes/colors';
	import { councilVoxels } from './shapes/council';
	import { EYE_HALF_HEIGHT, IRIS_Z, PUPIL_RADIUS, SHAPES } from './shapes/index';
	import { fitShape, mulberry32, scatterSlots } from './slots';
	import { COUNCIL_STATION, MAT, STATIONS } from './stations';
	import type { Slot } from './types';

	/**
	 * O mundo 3D: uma bancada por seção, a câmera que voa entre elas conforme a rolagem
	 * e o olho (mascote) que acompanha. Toda a matemática vem de módulos puros e testados
	 * (rig, morph, blink, gaze); aqui só ligamos isso ao three.js.
	 */
	type Props = {
		quality: SceneQuality;
		/** estação mostrada quando as animações estão pausadas */
		staticIndex: number;
		onready?: () => void;
		onlost?: () => void;
	};
	let { quality: qualityProp, staticIndex, onready, onlost }: Props = $props();
	// o nível de detalhe define geometrias e buffers: vale o valor da montagem
	const quality = untrack(() => qualityProp);

	const CAMERA_FOV = 32;
	const DESKTOP_MIN_WIDTH = 900;
	const POINTER_IDLE_MS = 4000;
	const DOUBLE_BLINK_GAP_MS = 120;
	const LOOSE_RADIUS = 13;
	const IRIS_PARTS = new Set(['iris', 'pupil', 'glint']);
	/** Cor do céu/névoa: vermelho no início, escurecendo ao longo da primeira viagem. */
	const SKY_START = new Color(RED_500);
	const SKY_END = new Color('#2b0d0e');
	const GROUND_Y = -MAT.height;

	const { renderer, scene, size, invalidate } = useThrelte();

	const disposables: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(item: T): T => {
		disposables.push(item);
		return item;
	};

	const scratchColor = new Color();
	const noise = mulberry32(99);
	/** Converte para o espaço de cor do renderizador e varia de leve o tom de cada cubo (cara de feito à mão). */
	const toLinear = (slot: Slot): Slot => {
		const shade = 0.94 + noise() * 0.1;
		scratchColor.setRGB(slot.r, slot.g, slot.b, SRGBColorSpace);
		return { ...slot, r: scratchColor.r * shade, g: scratchColor.g * shade, b: scratchColor.b * shade };
	};
	const toSlots = (id: keyof typeof SHAPES) =>
		fitShape(SHAPES[id].voxels, SHAPES[id].voxels.length).map(toLinear);

	// cubo de lado 1; cada instância é escalada para o tamanho do seu voxel
	const cubeGeometry = keep(
		quality.bevel ? new RoundedBoxGeometry(0.94, 0.94, 0.94, 1, 0.09) : new BoxGeometry(0.92, 0.92, 0.92)
	);
	const cubeMaterial = keep(new MeshStandardMaterial({ roughness: 0.62, metalness: 0.02 }));
	const dummy = new Object3D();
	const pose: Pose = { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, scale: 0, rotX: 0, rotY: 0 };

	// ---- o olho ----
	const eyeUnit = SHAPES.eye.unit;
	const eyeSlots = toSlots('eye');
	const eyeCount = eyeSlots.length;
	// entrada: o olho é construído como areia caindo, de baixo para cima
	const eyeGrains = sandGrains(eyeSlots, mulberry32(7));
	// surpresa: clicar na pupila explode o olho
	const eyeBursts = burstFor(eyeSlots, mulberry32(11));
	// depois da explosão cada cubo vira um destroço solto no mundo, que cai e bate no cenário
	const eyeDebris: Debris[] = eyeSlots.map(() => ({
		x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rotX: 0, rotY: 0, spin: 0, half: 0, resting: true
	}));
	let debrisGravity = 0;
	const eyeMesh = new InstancedMesh(cubeGeometry, cubeMaterial, eyeCount);
	eyeMesh.frustumCulled = false;
	eyeMesh.castShadow = quality.shadows;
	// o olho projeta sombra no chão mas não recebe: sombra própria em cubos tão pequenos vira mancha
	eyeMesh.receiveShadow = false;
	const mascot = new Group();
	mascot.add(eyeMesh);
	const lid = new Color(RED_500);
	const lidLine = new Color(RED_700);

	// ---- conselho: um desenho de voxels por membro, girando em volta do olho na estação dele ----
	const ORBIT_RADIUS = 13;
	const ORBIT_SPEED = 0.22; // radianos por segundo: uma volta a cada ~28 s
	const MEMBER_UNIT = 0.3;
	const MEMBER_CELLS = 9;
	const councilGroup = new Group();
	{
		const home = STATIONS[COUNCIL_STATION];
		councilGroup.position.set(home.center.x + home.mascot.x, home.center.y + home.mascot.y, home.center.z + home.mascot.z);
	}
	councilGroup.visible = false;
	const members = council.members.map((member) => {
		const voxels = councilVoxels(member.id);
		const slots = fitShape(voxels, voxels.length).map(toLinear);
		const mesh = new InstancedMesh(cubeGeometry, cubeMaterial, slots.length);
		slots.forEach((slot, i) => {
			dummy.position.set(slot.x, slot.y, slot.z);
			dummy.rotation.set(0, 0, 0);
			dummy.scale.setScalar(1);
			dummy.updateMatrix();
			mesh.setMatrixAt(i, dummy.matrix);
			mesh.setColorAt(i, scratchColor.setRGB(slot.r, slot.g, slot.b));
		});
		mesh.frustumCulled = false;
		mesh.castShadow = quality.shadows;
		const group = new Group();
		group.add(mesh);
		councilGroup.add(group);
		return { group, grow: 1 };
	});
	const orbit: Point = { x: 0, y: 0, z: 0 };
	let spin = 0;
	let spinEase = 1;

	// ---- objetos das estações: um único InstancedMesh, com uma faixa de cubos por estação ----
	type Detail = { index: number; off: Color | null };
	type PropRange = {
		station: number;
		start: number;
		home: Slot[];
		loose: Slot[];
		drawn: number;
		/** cubos com animação própria (código digitado, luzes, vapor…) */
		details: Detail[];
	};
	const ranges: PropRange[] = [];
	let propCount = 0;
	STATIONS.forEach((station, index) => {
		if (!station.prop) return;
		const { x, y, z } = station.center;
		const unit = SHAPES[station.prop].unit;
		const home = toSlots(station.prop).map((slot) => ({
			...slot,
			x: slot.x * unit + x,
			y: slot.y * unit + y,
			z: slot.z * unit + z,
			scale: unit
		}));
		// soltos, os cubos flutuam em volta da estação, acima da bancada
		const loose = scatterSlots(home.length, LOOSE_RADIUS, mulberry32(31 + index)).map((slot, i) => ({
			...home[i],
			x: slot.x + x,
			y: Math.abs(slot.y) + 2.5 + y,
			z: slot.z * 0.7 + z,
			scale: unit * 0.8
		}));
		const details: Detail[] = [];
		home.forEach((slot, i) => {
			if (!slot.fx) return;
			const off = 'off' in slot.fx ? new Color(slot.fx.off) : null;
			details.push({ index: i, off });
		});
		ranges.push({ station: index, start: propCount, home, loose, drawn: -1, details });
		propCount += home.length;
	});
	// mapa de alturas do cenário, para os cubos do olho baterem nele: chão, bancadas e objetos
	const terrain = heightField(
		ranges.flatMap((range) => range.home.map((slot) => ({ x: slot.x, y: slot.y, z: slot.z, size: slot.scale }))),
		(x, z) =>
			STATIONS.some((s) => Math.abs(x - s.center.x) < MAT.width / 2 && Math.abs(z - s.center.z) < MAT.depth / 2)
				? 0
				: -MAT.height
	);
	const propMesh = new InstancedMesh(cubeGeometry, cubeMaterial, propCount);
	propMesh.frustumCulled = false;
	propMesh.castShadow = quality.shadows;
	propMesh.receiveShadow = quality.shadows;

	const world = new Group();
	world.add(propMesh);

	// ---- chão contínuo, com grade que some na névoa ----
	{
		const length = (STATIONS.length - 1) * 64;
		const ground = new Mesh(
			keep(new PlaneGeometry(length + 900, 700)),
			keep(new MeshStandardMaterial({ color: new Color('#1d0909'), roughness: 1 }))
		);
		ground.rotation.x = -Math.PI / 2;
		ground.position.set(length / 2, GROUND_Y, -120);
		ground.receiveShadow = quality.shadows;
		world.add(ground);

		const points: number[] = [];
		for (let gx = -240; gx <= length + 240; gx += 8) points.push(gx, 0, -330, gx, 0, 110);
		for (let gz = -330; gz <= 110; gz += 8) points.push(-240, 0, gz, length + 240, 0, gz);
		const gridGeometry = keep(new BufferGeometry());
		gridGeometry.setAttribute('position', new Float32BufferAttribute(points, 3));
		const grid = new LineSegments(
			gridGeometry,
			keep(new LineBasicMaterial({ color: new Color(RED_600), transparent: true, opacity: 0.32 }))
		);
		grid.position.y = GROUND_Y + 0.03;
		world.add(grid);
	}

	// ---- bancadas ----
	{
		const matGeometry = keep(
			quality.bevel
				? new RoundedBoxGeometry(MAT.width, MAT.height, MAT.depth, 2, 0.25)
				: new BoxGeometry(MAT.width, MAT.height, MAT.depth)
		);
		const matMaterial = keep(new MeshStandardMaterial({ color: new Color('#3a1214'), roughness: 0.85 }));
		const edgeGeometry = keep(new EdgesGeometry(new BoxGeometry(MAT.width - 1.5, 0.01, MAT.depth - 1.5)));
		const edgeMaterial = keep(new LineBasicMaterial({ color: new Color(RED_300), transparent: true, opacity: 0.55 }));
		const lineMaterial = keep(new LineBasicMaterial({ color: new Color(RED_500), transparent: true, opacity: 0.4 }));
		const points: number[] = [];
		const halfW = MAT.width / 2 - 0.75;
		const halfD = MAT.depth / 2 - 0.75;
		for (let gx = -halfW + 2; gx < halfW; gx += 2) points.push(gx, 0, -halfD, gx, 0, halfD);
		for (let gz = -halfD + 2; gz < halfD; gz += 2) points.push(-halfW, 0, gz, halfW, 0, gz);
		const lineGeometry = keep(new BufferGeometry());
		lineGeometry.setAttribute('position', new Float32BufferAttribute(points, 3));

		for (const station of STATIONS) {
			const mat = new Group();
			mat.position.set(station.center.x, station.center.y - MAT.height / 2, station.center.z);
			const slab = new Mesh(matGeometry, matMaterial);
			slab.receiveShadow = quality.shadows;
			const edge = new LineSegments(edgeGeometry, edgeMaterial);
			const lines = new LineSegments(lineGeometry, lineMaterial);
			edge.position.y = lines.position.y = MAT.height / 2 + 0.03;
			mat.add(slab, edge, lines);
			world.add(mat);
		}
	}

	// ---- cenário: prédios ao longe, blocos flutuando e a trilha entre as bancadas ----
	{
		const random = mulberry32(2026);
		type Block = { x: number; y: number; z: number; w: number; h: number; d: number; color: string };
		const blocks: Block[] = [];
		const length = (STATIONS.length - 1) * 64;

		// skyline: três fileiras, mais altas e escuras quanto mais longe
		for (let row = 0; row < 3; row++) {
			const z = -88 - row * 46;
			for (let x = -150; x < length + 150; x += 9 + random() * 9) {
				const w = 5 + random() * 8;
				const h = (8 + random() * 26) * (1 + row * 0.6);
				blocks.push({ x, y: GROUND_Y + h / 2, z: z - random() * 22, w, h, d: 5 + random() * 8, color: row === 0 ? RED_700 : RED_800 });
				// alguns prédios têm um bloco menor no topo
				if (random() > 0.6) blocks.push({ x: x + 1, y: GROUND_Y + h + 2, z, w: w * 0.5, h: 4, d: 3, color: RED_600 });
			}
		}
		// blocos grandes flutuando entre o skyline e as bancadas
		for (let i = 0; i < 26; i++) {
			const s = 1.5 + random() * 4;
			blocks.push({ x: -60 + random() * (length + 120), y: 12 + random() * 38, z: -30 - random() * 55, w: s, h: s, d: s, color: random() > 0.5 ? RED_600 : RED_300 });
		}
		// trilha: pedras entre uma bancada e a próxima
		for (let i = 0; i < STATIONS.length - 1; i++) {
			const a = STATIONS[i].center;
			const b = STATIONS[i + 1].center;
			for (let t = 0.44; t < 0.57; t += 0.045) {
				blocks.push({ x: a.x + (b.x - a.x) * t, y: GROUND_Y + 0.15, z: a.z + (b.z - a.z) * t, w: 1.6, h: 0.3, d: 1.6, color: RED_300 });
			}
		}

		const decor = new InstancedMesh(keep(new BoxGeometry(1, 1, 1)), keep(new MeshStandardMaterial({ roughness: 0.9 })), blocks.length);
		blocks.forEach((block, i) => {
			dummy.position.set(block.x, block.y, block.z);
			dummy.rotation.set(0, 0, 0);
			dummy.scale.set(block.w, block.h, block.d);
			dummy.updateMatrix();
			decor.setMatrixAt(i, dummy.matrix);
			decor.setColorAt(i, scratchColor.set(block.color).multiplyScalar(0.85 + random() * 0.3));
		});
		decor.frustumCulled = false;
		world.add(decor);
	}

	// ---- partículas: poeira de cubinhos no ar, dá profundidade quando a câmera se move ----
	const dust = new Group();
	{
		const random = mulberry32(404);
		const length = (STATIONS.length - 1) * 64;
		const motes = new InstancedMesh(
			keep(new BoxGeometry(1, 1, 1)),
			keep(new MeshBasicMaterial({ color: new Color(CREAM), transparent: true, opacity: 0.55, fog: true })),
			quality.particles
		);
		for (let i = 0; i < quality.particles; i++) {
			dummy.position.set(-70 + random() * (length + 140), 1 + random() * 46, -70 + random() * 115);
			dummy.rotation.set(random() * 3, random() * 3, 0);
			dummy.scale.setScalar(0.12 + random() * 0.26);
			dummy.updateMatrix();
			motes.setMatrixAt(i, dummy.matrix);
		}
		motes.frustumCulled = false;
		dust.add(motes);
	}

	// ---- luz ----
	const sun = new DirectionalLight(0xfff1e6, 2.4);
	if (quality.shadows) {
		sun.castShadow = true;
		sun.shadow.mapSize.set(2048, 2048);
		sun.shadow.camera.left = sun.shadow.camera.bottom = -48;
		sun.shadow.camera.right = sun.shadow.camera.top = 48;
		sun.shadow.camera.near = 1;
		sun.shadow.camera.far = 220;
		sun.shadow.bias = -0.0006;
		sun.shadow.normalBias = 0.05;
	}
	// uma luz quente junto de cada bancada, como um abajur
	const lamps = new Group();
	for (const station of STATIONS) {
		const lamp = new PointLight(new Color('#ffb199'), 260, 70, 2);
		lamp.position.set(station.center.x + 12, 18, station.center.z + 14);
		lamps.add(lamp);
	}

	const fog = new Fog(SKY_START.clone(), 70, 300);
	const sky = new Color();

	const camera = new PerspectiveCamera(CAMERA_FOV, 1, 1, 700);
	const cam: CameraPose = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };
	const mas: MascotPose = { x: 0, y: 0, z: 0, scale: 1 };
	const target = new Vector3();
	const projected = new Vector3();

	// ---- estado da animação (fora da reatividade: muda todo quadro) ----
	const rng = mulberry32(Date.now() >>> 0);
	let position = 0; // posição contínua entre estações: 1.5 = meio do voo da 1 para a 2
	let introStart = -1; // início da construção em areia (entrada ou reconstrução)
	let buildIsIntro = true; // a entrada é cancelada se a pessoa rolar; a reconstrução não
	let explodeStart = -1;
	let eyeReady = false;
	let blinkStart = -1;
	let nextBlinkAt = 0;
	let pendingDouble = false;
	let pointerX = 0; // ponteiro em coordenadas de tela normalizadas (-1..1)
	let pointerY = 0;
	let lastPointerAt = -Infinity;
	let finePointer = true;
	let tiltX = 0;
	let tiltY = 0;
	let gazeX = 0;
	let gazeY = 0;
	let clock = 0;
	let announced = false;

	let framedWidth = 0;
	let framedHeight = 0;
	let framedFocus = -1;

	/**
	 * Enquadramento: o assunto fica à direita no desktop; no celular fica no alto, atrás do texto
	 * centralizado. Na estação do conselho (`focus` = 1) ele vem para o meio da tela.
	 */
	function layout(): void {
		const { width, height } = size.current;
		if (width === 0 || height === 0) return;
		const focus = assembly(position, COUNCIL_STATION);
		if (width >= DESKTOP_MIN_WIDTH) {
			camera.setViewOffset(width, height, -0.2 * width * (1 - focus), -0.045 * height * focus, width, height);
		} else {
			camera.setViewOffset(width, height, 0, (0.3 * (1 - focus) - 0.05 * focus) * height, width, height);
		}
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		framedWidth = width;
		framedHeight = height;
		framedFocus = focus;
	}

	function placeCamera(): void {
		if (assembly(position, COUNCIL_STATION) !== framedFocus) layout();
		cameraPose(position, cam);
		target.set(cam.tx, cam.ty, cam.tz);
		camera.position.set(cam.x, cam.y, cam.z);
		// em tela estreita a câmera recua: o assunto precisa caber na largura e na faixa de cima da tela
		const { width, height } = size.current;
		const aspect = height > 0 ? width / height : 1;
		const reach = width >= DESKTOP_MIN_WIDTH ? 1.2 : 1.4;
		if (aspect < reach) camera.position.sub(target).multiplyScalar(Math.min(3.2, reach / aspect)).add(target);
		camera.lookAt(target);
		camera.updateMatrixWorld(); // para projetar pontos na tela ainda neste quadro

		// o sol acompanha a câmera, para a sombra ter resolução onde se está olhando
		sun.position.set(target.x - 26, 52, target.z + 34);
		sun.target.position.copy(target);
		sun.target.updateMatrixWorld();

		// céu e névoa: vermelho no início, escuro depois
		sky.copy(SKY_START).lerp(SKY_END, Math.min(1, Math.max(0, position / 0.9)));
		fog.color.copy(sky);
		renderer.setClearColor(sky, 1);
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

	/**
	 * Desenha o olho. `building` é o tempo (ms) desde o início da construção em areia e
	 * `exploding` o tempo desde o clique na pupila; os dois null = olho pronto.
	 */
	function writeEye(
		building: number | null,
		exploding: number | null,
		lookX: number,
		lookY: number,
		closed: number,
		step = 0
	): void {
		const shrink = exploding !== null ? debrisScale(exploding, EXPLODE_MS) : 1;
		// a linha onde as pálpebras se encontram fica mais escura, como cílios
		const seam = (EYE_HALF_HEIGHT + 0.5) * (1 - Math.min(1, closed));
		for (let i = 0; i < eyeCount; i++) {
			const slot = eyeSlots[i];
			if (exploding !== null) {
				// destroço: já está em coordenadas do mundo (o grupo do olho fica neutro durante a explosão)
				const piece = eyeDebris[i];
				stepDebris(piece, step, debrisGravity, terrain);
				pose.x = piece.x;
				pose.y = piece.y;
				pose.z = piece.z;
				pose.r = slot.r;
				pose.g = slot.g;
				pose.b = slot.b;
				pose.rotX = piece.rotX;
				pose.rotY = piece.rotY;
				pose.scale = piece.half * 2 * shrink;
			} else if (building !== null) {
				sandPose(slot, eyeGrains[i], building, pose);
			} else {
				morphSlot(slot, slot, 0, i, pose);
				if (IRIS_PARTS.has(slot.part)) {
					// a íris desliza sobre a esclera; o que passar da abertura fica atrás da pálpebra, que é mais alta
					pose.x += lookX;
					pose.y += lookY;
				}
				if (closed > 0 && slot.part !== 'frame' && lidCovers(slot.y, EYE_HALF_HEIGHT, closed)) {
					const tint = Math.abs(slot.y) - seam < 0.6 ? lidLine : lid;
					pose.r = tint.r;
					pose.g = tint.g;
					pose.b = tint.b;
				}
			}
			writeInstance(eyeMesh, i);
		}
		eyeMesh.instanceMatrix.needsUpdate = true;
		if (eyeMesh.instanceColor) eyeMesh.instanceColor.needsUpdate = true;
	}

	const cursorColor = new Color(0xffffff);

	/** Anima os detalhes de um objeto já montado: código sendo digitado, luzes, vapor, bandeira… */
	function writeDetails(range: PropRange, still: boolean): void {
		for (const detail of range.details) {
			const slot = range.home[detail.index];
			const state = fxState(slot.fx!, clock, still);
			const tint = state.light === 'cursor' ? cursorColor : state.light === 'off' ? detail.off : null;
			pose.x = slot.x + state.dx * slot.scale;
			pose.y = slot.y + state.dy * slot.scale;
			pose.z = slot.z + state.dz * slot.scale;
			pose.r = tint ? tint.r : slot.r;
			pose.g = tint ? tint.g : slot.g;
			pose.b = tint ? tint.b : slot.b;
			pose.scale = slot.scale * state.scale;
			pose.rotX = pose.rotY = 0;
			writeInstance(propMesh, range.start + detail.index);
		}
	}

	/** Desenha os objetos: montados perto da câmera, cubos soltos girando longe dela. */
	function writeProps(animated: boolean): void {
		let changed = false;
		for (const range of ranges) {
			const built = assembly(position, range.station);
			const near = Math.abs(position - range.station) < 1.6;
			if (built === 1 && range.drawn === 1) {
				// montado: só os detalhes se mexem, e só quando dá para ver
				if (animated && Math.abs(position - range.station) < 0.8 && range.details.length > 0) {
					writeDetails(range, false);
					changed = true;
				}
				continue;
			}
			// longe demais para se ver o giro dos cubos soltos: não precisa redesenhar
			if (built === range.drawn && (!animated || !near)) continue;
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
			if (built === 1 && !animated) writeDetails(range, true);
		}
		if (changed) {
			propMesh.instanceMatrix.needsUpdate = true;
			if (propMesh.instanceColor) propMesh.instanceColor.needsUpdate = true;
		}
	}

	/** Os membros do conselho giram em volta do olho; a posição de cada um na tela vai para a seção. */
	function writeCouncil(delta: number): void {
		const focus = assembly(position, COUNCIL_STATION);
		councilGroup.visible = focus > 0.01;
		councilStage.presence = focus;
		if (!councilGroup.visible) return;

		const chosen = councilStage.selected;
		if (chosen >= 0) {
			// o membro escolhido vem para a frente, embaixo do olho, e o giro para ali
			spin += spinToFront(chosen, members.length, spin) * (1 - Math.exp(-delta * 5));
			spinEase = 0;
		} else {
			// o giro segura enquanto o ponteiro está em cima de um membro
			spinEase += ((councilStage.hold ? 0 : 1) - spinEase) * (1 - Math.exp(-delta * 3));
			spin += delta * ORBIT_SPEED * spinEase;
		}

		const width = window.innerWidth;
		const height = window.innerHeight;
		const narrow = width < DESKTOP_MIN_WIDTH;
		// inclinação baixa: a órbita fica abaixo do título e deixa espaço embaixo para o detalhe do membro
		const tilt = narrow ? 0.36 : 0.27;
		const pixelsPerRadian = height / ((CAMERA_FOV * Math.PI) / 180);
		const ease = 1 - Math.exp(-delta * 10);
		members.forEach((member, i) => {
			orbitPoint(memberAngle(i, members.length, spin), ORBIT_RADIUS, tilt, orbit);
			member.grow += ((councilStage.selected === i ? 1.15 : 1) - member.grow) * ease;
			const scale = MEMBER_UNIT * (narrow ? 1.6 : 1) * focus * member.grow;
			member.group.position.set(orbit.x, orbit.y + Math.sin(clock * 1.3 + i * 1.7) * 0.3, orbit.z);
			member.group.scale.setScalar(scale);
			member.group.quaternion.copy(camera.quaternion);
			member.group.rotateY(Math.sin(clock * 0.9 + i) * 0.35);

			projected.copy(member.group.position).add(councilGroup.position);
			const distance = projected.distanceTo(camera.position);
			projected.project(camera);
			const spot = councilStage.spots[i];
			spot.x = ((projected.x + 1) / 2) * width;
			spot.y = ((1 - projected.y) / 2) * height;
			spot.size = (MEMBER_CELLS * scale * pixelsPerRadian) / distance;
			spot.front = orbit.z >= 0;
		});
	}

	/** Solta os cubos do olho no mundo, cada um com a velocidade da explosão. */
	function startExplosion(): void {
		mascot.updateMatrixWorld(true);
		const cell = mascot.scale.z; // lado de um cubo do olho, no mundo
		debrisGravity = EXPLODE_GRAVITY * cell;
		eyeSlots.forEach((slot, i) => {
			const burst = eyeBursts[i];
			const moved = IRIS_PARTS.has(slot.part);
			const x = slot.x + (moved ? gazeX : 0);
			const y = slot.y + (moved ? gazeY : 0);
			const piece = eyeDebris[i];
			projected.set(x, y, slot.z);
			mascot.localToWorld(projected);
			piece.x = projected.x;
			piece.y = projected.y;
			piece.z = projected.z;
			// a velocidade nasce no espaço do olho (células por segundo) e é levada para o mundo
			projected.set(x + burst.vx, y + burst.vy, slot.z + burst.vz);
			mascot.localToWorld(projected);
			piece.vx = projected.x - piece.x;
			piece.vy = projected.y - piece.y;
			piece.vz = projected.z - piece.z;
			piece.rotX = piece.rotY = 0;
			piece.spin = burst.spin;
			piece.half = (cell * slot.scale) / 2;
			piece.resting = slot.scale === 0;
		});
		explodeStart = performance.now();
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

		// Se o canvas mudou de tamanho, reenquadra neste mesmo quadro. Esperar o aviso do store
		// atrasa um quadro, e durante o redimensionamento a cena aparece esticada (olho achatado).
		const canvasSize = size.current;
		if (canvasSize.width !== framedWidth || canvasSize.height !== framedHeight) layout();

		// a cena segue a rolagem de perto: só o bastante de suavização para não tremer
		const wanted = scroll.index + scroll.t;
		position += (wanted - position) * (1 - Math.exp(-delta * 14));
		if (Math.abs(wanted - position) < 0.0003) position = wanted;

		placeCamera();
		writeProps(true);
		writeCouncil(delta);
		if (!councilStage.live) councilStage.live = true;
		dust.position.y = Math.sin(clock * 0.25) * 1.2;
		dust.position.x = Math.sin(clock * 0.11) * 2;

		// surpresa: depois de explodir, o olho fica em pedaços por EXPLODE_MS e então se reconstrói
		let exploding: number | null = null;
		if (explodeStart >= 0) {
			exploding = now - explodeStart;
			if (exploding >= EXPLODE_MS) {
				explodeStart = -1;
				exploding = null;
				introStart = now;
				buildIsIntro = false;
			}
		}

		// construção em areia: na entrada (só se a página abriu no topo) e depois de uma explosão
		let building: number | null = null;
		if (introStart >= 0 && exploding === null) {
			building = now - introStart;
			if (building >= SAND_MS || (buildIsIntro && position > 0.02)) {
				introStart = -1;
				building = null;
				scheduleBlink(now);
			}
		}
		const ready = building === null && exploding === null;
		eyeReady = ready;

		// o olho voa com a câmera e fica sempre de frente para ela; ele "respira" de leve
		mascot.visible = true;
		mascotPose(position, mas);
		const breathe = 1 + Math.sin(clock * 1.7) * 0.012;
		mascot.position.set(mas.x, mas.y + Math.sin(clock * 1.2) * 0.35 * mas.scale, mas.z);
		mascot.scale.set(mas.scale * eyeUnit * breathe, (mas.scale * eyeUnit) / breathe, mas.scale * eyeUnit);

		// olhar: segue o ponteiro (em relação a onde o olho aparece na tela); sem ponteiro, passeia
		const followsPointer = finePointer && now - lastPointerAt < POINTER_IDLE_MS;
		let wantX = 0;
		let wantY = 0;
		let leanX = 0;
		let leanY = 0;
		if (ready) {
			if (followsPointer) {
				projected.copy(mascot.position).project(camera);
				leanX = pointerX - projected.x;
				leanY = pointerY - projected.y;
				const gaze = gazeOffset(leanX * 1.6, leanY * 1.6);
				wantX = gaze.dx;
				wantY = gaze.dy * 0.6; // menos para cima e para baixo: a abertura do olho é baixa
			} else {
				const gaze = idleGaze(now);
				wantX = gaze.dx;
				wantY = gaze.dy * 0.6;
			}
			// no conselho, o olho encara o membro escolhido
			const chosen = councilStage.selected;
			if (chosen >= 0 && councilStage.presence > 0.6) {
				const spot = councilStage.spots[chosen];
				const ndc = pointerToNdc(spot.x, spot.y, window.innerWidth, window.innerHeight);
				projected.copy(mascot.position).project(camera);
				leanX = ndc.x - projected.x;
				leanY = ndc.y - projected.y;
				const gaze = gazeOffset(leanX * 3, leanY * 3);
				wantX = gaze.dx;
				wantY = gaze.dy * 0.6;
			}
		}
		// a íris vai até o alvo num movimento rápido, como um olho de verdade
		const snap = 1 - Math.exp(-delta * 16);
		gazeX += (wantX - gazeX) * snap;
		gazeY += (wantY - gazeY) * snap;
		// durante a explosão os cubos vivem soltos no mundo: o grupo do olho fica neutro
		if (exploding !== null) {
			mascot.position.set(0, 0, 0);
			mascot.quaternion.identity();
			mascot.scale.setScalar(1);
		}
		writeEye(building, exploding, gazeX, gazeY, ready ? currentBlink(now) : 0, Math.min(delta, 1 / 30));

		const ease = 1 - Math.exp(-delta * 5);
		tiltY += (Math.max(-1, Math.min(1, leanX)) * 0.2 - tiltY) * ease;
		tiltX += (Math.max(-1, Math.min(1, -leanY)) * 0.14 - tiltX) * ease;
		if (exploding === null) {
			mascot.quaternion.copy(camera.quaternion);
			mascot.rotateX(tiltX);
			mascot.rotateY(tiltY);
		}

		announce();
	}

	/** Quadro parado, para quando as animações estão pausadas. */
	function drawStatic(stationIndex: number): void {
		position = Math.min(STATIONS.length - 1, Math.max(0, stationIndex));
		placeCamera();
		for (const range of ranges) range.drawn = -1;
		writeProps(false);
		// com as animações pausadas o olho sai de cena (parado, ele só fica encarando), e o conselho com ele
		mascot.visible = false;
		councilGroup.visible = false;
		councilStage.presence = 0;
		if (councilStage.live) councilStage.live = false;
		announce();
		invalidate();
	}

	const { start, stop } = useTask(animate, { autoStart: false });

	$effect(() => {
		if (motion.enabled) {
			start();
			return stop;
		}
		layout();
		drawStatic(staticIndex);
	});

	onMount(() => {
		scene.fog = fog;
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
			const pointer = pointerToNdc(event.clientX, event.clientY, window.innerWidth, window.innerHeight);
			pointerX = pointer.x;
			pointerY = pointer.y;
			lastPointerAt = performance.now();
		};
		// reenquadra ao redimensionar ou girar o aparelho (a câmera é controlada por nós, não pelo Threlte)
		const stopWatchingSize = size.subscribe(() => {
			layout();
			if (!motion.enabled) drawStatic(staticIndex);
		});

		const canvas = renderer.domElement;
		const onContextLost = (event: Event) => {
			event.preventDefault();
			onlost?.();
		};
		// Surpresa: clique (ou toque) na pupila explode o olho. O canvas não recebe eventos, então
		// ouvimos a janela e ignoramos cliques em links e botões que estejam por cima da cena.
		const onClick = (event: MouseEvent) => {
			if (!motion.enabled || !eyeReady || !mascot.visible) return;
			if (event.target instanceof Element && event.target.closest('a, button, input, [role="button"]')) return;
			const toScreen = (localX: number, localY: number) => {
				projected.set(localX, localY, IRIS_Z);
				mascot.localToWorld(projected).project(camera);
				return { x: ((projected.x + 1) / 2) * window.innerWidth, y: ((1 - projected.y) / 2) * window.innerHeight };
			};
			const center = toScreen(gazeX, gazeY);
			const edge = toScreen(gazeX + PUPIL_RADIUS + 0.6, gazeY);
			const radius = Math.hypot(edge.x - center.x, edge.y - center.y);
			if (withinRadius(event.clientX, event.clientY, center.x, center.y, radius)) startExplosion();
		};
		window.addEventListener('click', onClick);
		window.addEventListener('pointermove', onPointerMove, { passive: true });
		canvas.addEventListener('webglcontextlost', onContextLost);

		return () => {
			window.removeEventListener('pointermove', onPointerMove);
			window.removeEventListener('click', onClick);
			canvas.removeEventListener('webglcontextlost', onContextLost);
			stopWatchingSize();
			councilStage.live = false;
			councilStage.presence = 0;
			scene.fog = null;
			for (const item of disposables) item.dispose();
			sun.dispose();
		};
	});
</script>

<T is={camera} makeDefault manual />
<T.HemisphereLight args={[0xffe9dc, 0x3a0f10, 1.5]} />
<T is={sun} />
<T is={sun.target} />
<T is={lamps} />
<T is={world} />
<T is={dust} />
<T is={mascot} />
<T is={councilGroup} />
