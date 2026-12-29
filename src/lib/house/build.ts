/**
 * Da planta para o three.js: geometrias e texturas da casa, todas feitas em código (só navegador).
 * O que vai pendurado nas paredes fica em `panels.ts`.
 */

import {
	BoxGeometry,
	BufferGeometry,
	CanvasTexture,
	Color,
	Float32BufferAttribute,
	PlaneGeometry,
	RepeatWrapping,
	SphereGeometry,
	SRGBColorSpace
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../scene/slots';
import {
	CREAM,
	CREAM_SHADE,
	RED_700,
	RED_900,
	SKY_HORIZON,
	SKY_TOP,
	TERRACOTTA,
	TILE,
	WOOD,
	WOOD_DARK
} from './colors';
import { WALL_T, type Room } from './plan';
import type { Footprint } from './shadows';
import { ROOF_BASE, type Box, type Roof } from './shell';

export type FloorKind = Room['floor'];

const scratch = new Color();

/** Pinta a geometria inteira de uma cor só (cor por vértice, no espaço de cor do renderizador). */
function paint(geometry: BufferGeometry, color: string): BufferGeometry {
	const { count } = geometry.getAttribute('position');
	const { r, g, b } = scratch.set(color);
	const colors = new Float32Array(count * 3);
	for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
	geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
	return geometry;
}

/** Junta geometrias de cor por vértice numa só e libera as partes. */
export function joinGeometries(parts: BufferGeometry[]): BufferGeometry {
	if (parts.length === 0) return new BufferGeometry();
	const merged = mergeGeometries(parts);
	for (const part of parts) part.dispose();
	// o three devolve null (e só avisa no console) quando as partes não têm os mesmos atributos
	if (!merged) {
		throw new Error(
			`Não deu para juntar ${parts.length} geometrias da casa: elas não têm os mesmos atributos`
		);
	}
	return merged;
}

function boxGeometry(w: number, h: number, d: number, color: string): BufferGeometry {
	const geometry = new BoxGeometry(w, h, d);
	geometry.deleteAttribute('uv');
	return paint(geometry, color);
}

/** Todas as caixas numa geometria só, com a cor de cada uma nos vértices. */
export function boxesToGeometry(boxes: Box[]): BufferGeometry {
	return joinGeometries(
		boxes.map((b) => boxGeometry(b.w, b.h, b.d, b.color).translate(b.x, b.y, b.z))
	);
}

// ---- telhado ----

const ROOF_T = 0.1;
const EAVE = 0.4;

/** Triângulo da empena, de frente para +z. */
function gable(halfSpan: number, height: number): BufferGeometry {
	const geometry = new BufferGeometry();
	const corners = [-halfSpan, 0, 0, halfSpan, 0, 0, 0, height, 0];
	geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
	geometry.setAttribute('normal', new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
	geometry.setIndex([0, 1, 2]);
	return paint(geometry, RED_700);
}

/**
 * Um telhado de duas águas, montado com a cumeeira no eixo z e depois virado se ela correr em x:
 * duas placas inclinadas apoiadas no topo das paredes de fora, com beiral, e as duas empenas.
 */
function roofGeometry(roof: Roof): BufferGeometry {
	const alongZ = roof.ridge === 'z';
	// largura atravessada pela cumeeira e comprimento ao longo dela
	const [span, length] = alongZ
		? [roof.x1 - roof.x0, roof.z1 - roof.z0]
		: [roof.z1 - roof.z0, roof.x1 - roof.x0];
	const half = span / 2 + WALL_T;
	const slope = roof.rise / (span / 2);
	const angle = Math.atan(slope);
	const run = (half + EAVE) / Math.cos(angle);
	const peak = half * slope;
	// na frente sempre há beiral; atrás, ou beiral ou o trecho que entra sob o telhado vizinho
	const behind = roof.tuck || EAVE;
	const depth = length + 2 * WALL_T + EAVE + behind;
	const offset = (EAVE - behind) / 2;

	const parts = [-1, 1].map((side) => {
		const plate = boxGeometry(run, ROOF_T, depth, TERRACOTTA);
		// a face de baixo da placa passa pela quina de fora da parede e sobe até a cumeeira
		plate.translate(-run / 2, ROOF_T / 2, offset);
		plate.rotateZ(angle);
		plate.translate(0, peak, 0);
		if (side === 1) plate.rotateY(Math.PI).translate(0, 0, 2 * offset);
		return plate;
	});
	// a cumeeira cobre o encontro das duas placas
	const cap = boxGeometry(0.26, ROOF_T, depth, TERRACOTTA);
	cap.translate(0, peak + ROOF_T * Math.cos(angle), offset);
	const front = gable(half, peak).translate(0, 0, length / 2 + WALL_T);
	const back = gable(half, peak)
		.rotateY(Math.PI)
		.translate(0, 0, -length / 2 - WALL_T);
	const geometry = joinGeometries([...parts, cap, front, back]);
	if (!alongZ) geometry.rotateY(Math.PI / 2);
	return geometry.translate((roof.x0 + roof.x1) / 2, ROOF_BASE, (roof.z0 + roof.z1) / 2);
}

export function roofsToGeometry(roofs: Roof[]): BufferGeometry {
	return joinGeometries(roofs.map(roofGeometry));
}

// ---- pisos ----

const TEXTURE_PX = 1024;
/** Quantos metros de chão uma repetição da textura cobre. */
const FLOOR_SPAN: Record<FloorKind, number> = { wood: 2.88, tile: 3.2, deck: 2.4 };

const shade = (from: string, to: string, t: number) =>
	scratch.set(from).lerp(new Color(to), t).getStyle();

type Painter = (ctx: CanvasRenderingContext2D, rng: () => number) => void;

/** Retângulo que dá a volta na borda direita, para a textura repetir sem emenda. */
function wrapRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
	ctx.fillRect(x, y, w, h);
	if (x + w > TEXTURE_PX) ctx.fillRect(x - TEXTURE_PX, y, w, h);
}

/** Fileiras de tábuas de comprimentos variados, cada uma num tom, com veios e frestas. */
function boards(options: {
	rows: number;
	length: [number, number];
	tone: string;
	spread: number;
	gap: number;
	gapColor: string;
}): Painter {
	return (ctx, rng) => {
		const rowH = TEXTURE_PX / options.rows;
		for (let row = 0; row < options.rows; row++) {
			const y = row * rowH;
			let x = rng() * options.length[0];
			const end = x + TEXTURE_PX;
			while (x < end - 1) {
				const wanted = options.length[0] + rng() * (options.length[1] - options.length[0]);
				// a última tábua da fileira fecha a volta exatamente onde a primeira começou
				const w = end - x - wanted < options.length[0] / 2 ? end - x : wanted;
				const lighter = rng() < 0.5;
				ctx.fillStyle = shade(options.tone, lighter ? CREAM : RED_900, rng() * options.spread);
				wrapRect(ctx, x, y, w, rowH);
				ctx.fillStyle = shade(options.tone, RED_900, 0.55);
				for (let k = 0; k < 5; k++) {
					const from = rng() * w * 0.3;
					ctx.globalAlpha = 0.05 + rng() * 0.1;
					wrapRect(ctx, x + from, y + rng() * rowH, (w - from) * (0.4 + rng() * 0.6), 1.5);
				}
				ctx.globalAlpha = 1;
				ctx.fillStyle = options.gapColor;
				wrapRect(ctx, x + w - options.gap, y, options.gap, rowH);
				x += w;
			}
			ctx.fillStyle = options.gapColor;
			ctx.fillRect(0, y, TEXTURE_PX, options.gap);
		}
	};
}

/** Azulejos em xadrez de dois tons próximos, com rejunte. */
function tiles(perSide: number): Painter {
	return (ctx, rng) => {
		const side = TEXTURE_PX / perSide;
		ctx.fillStyle = shade(TILE, WOOD_DARK, 0.45);
		ctx.fillRect(0, 0, TEXTURE_PX, TEXTURE_PX);
		for (let row = 0; row < perSide; row++) {
			for (let column = 0; column < perSide; column++) {
				const tone = (row + column) % 2 ? TILE : CREAM_SHADE;
				ctx.fillStyle = shade(tone, rng() < 0.5 ? CREAM : WOOD, rng() * 0.1);
				ctx.fillRect(column * side + 2, row * side + 2, side - 4, side - 4);
			}
		}
	};
}

const PAINTERS: Record<FloorKind, Painter> = {
	wood: boards({
		rows: 16,
		length: [260, 620],
		tone: WOOD,
		spread: 0.16,
		gap: 2,
		gapColor: shade(WOOD_DARK, RED_900, 0.3)
	}),
	tile: tiles(8),
	deck: boards({
		rows: 16,
		length: [700, 1024],
		tone: shade(WOOD, WOOD_DARK, 0.45),
		spread: 0.12,
		gap: 5,
		gapColor: RED_900
	})
};

/** Textura do piso desenhada em canvas: tábuas, azulejos ou deck. Repete sem emenda. */
export function floorTexture(kind: FloorKind): CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = TEXTURE_PX;
	const ctx = canvas.getContext('2d')!;
	PAINTERS[kind](ctx, mulberry32(7));
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	texture.wrapS = texture.wrapT = RepeatWrapping;
	return texture;
}

/** O plano do piso de um cômodo, com a textura medida em metros (as tábuas correm de sul a norte). */
export function floorGeometry(r: Room): BufferGeometry {
	const [w, d] = [r.x1 - r.x0, r.z1 - r.z0];
	const geometry = new PlaneGeometry(w, d).rotateX(-Math.PI / 2);
	geometry.translate((r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2);
	const position = geometry.getAttribute('position');
	const uv = geometry.getAttribute('uv');
	const span = FLOOR_SPAN[r.floor];
	for (let i = 0; i < uv.count; i++) {
		uv.setXY(i, position.getZ(i) / span, position.getX(i) / span);
	}
	return geometry;
}

// ---- sombras de contato ----

/** Quanto a mancha passa da borda do móvel, em metros. */
const SHADOW_SPREAD = 0.14;
const SHADOW_LIFT = 0.003;

/** Um retângulo no chão por mancha, todos numa geometria só. */
export function shadowGeometry(spots: Footprint[]): BufferGeometry {
	return joinGeometries(
		spots.map((s) => {
			const [w, d] = [s.x1 - s.x0 + 2 * SHADOW_SPREAD, s.z1 - s.z0 + 2 * SHADOW_SPREAD];
			return new PlaneGeometry(w, d)
				.rotateX(-Math.PI / 2)
				.translate((s.x0 + s.x1) / 2, s.y + SHADOW_LIFT, (s.z0 + s.z1) / 2);
		})
	);
}

/** Mancha escura que some para as bordas, para esticar sobre cada retângulo de `shadowGeometry`. */
export function shadowTexture(): CanvasTexture {
	const SIZE = 64;
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = SIZE;
	const ctx = canvas.getContext('2d')!;
	const image = ctx.createImageData(SIZE, SIZE);
	const { r, g, b } = new Color(RED_900).convertLinearToSRGB();
	const edge = (i: number) => Math.min(1, Math.min(i + 0.5, SIZE - i - 0.5) / (SIZE * 0.32));
	const smooth = (v: number) => v * v * (3 - 2 * v);
	for (let y = 0; y < SIZE; y++) {
		for (let x = 0; x < SIZE; x++) {
			const at = (y * SIZE + x) * 4;
			image.data[at] = r * 255;
			image.data[at + 1] = g * 255;
			image.data[at + 2] = b * 255;
			image.data[at + 3] = smooth(edge(x)) * smooth(edge(y)) * 255;
		}
	}
	ctx.putImageData(image, 0, 0);
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	return texture;
}

// ---- lado de fora ----

/** Cúpula do céu, vista por dentro: do horizonte (`SKY_HORIZON`) ao alto (`SKY_TOP`). */
export function skyGeometry(radius: number): BufferGeometry {
	const geometry = new SphereGeometry(radius, 24, 32);
	geometry.deleteAttribute('uv');
	geometry.deleteAttribute('normal');
	const position = geometry.getAttribute('position');
	const horizon = new Color(SKY_HORIZON);
	const top = new Color(SKY_TOP);
	const colors = new Float32Array(position.count * 3);
	for (let i = 0; i < position.count; i++) {
		const elevation = Math.asin(Math.max(0, position.getY(i) / radius)) / (Math.PI / 2);
		scratch.copy(horizon).lerp(top, Math.pow(elevation, 0.7));
		scratch.toArray(colors, i * 3);
	}
	geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
	return geometry;
}

/**
 * Serra ao longe: um anel de morros suaves em volta de (cx, cz), com alturas entre `height[0]` e
 * `height[1]`. `haze` (0..1) é quanto a cor deles já se desfez na cor do horizonte.
 */
export function hillsGeometry(options: {
	cx: number;
	cz: number;
	radius: number;
	height: [number, number];
	haze: number;
	seed: number;
}): BufferGeometry {
	const SEGMENTS = 96;
	const rng = mulberry32(options.seed);
	const [low, high] = options.height;
	// soma de ondas de frequências diferentes: sobe e desce sem repetir
	const waves = [3, 7, 13].map((turns, i) => ({
		turns,
		phase: rng() * Math.PI * 2,
		size: 1 / (i + 1)
	}));
	const total = waves.reduce((sum, wave) => sum + wave.size, 0);
	const positions: number[] = [];
	const index: number[] = [];
	for (let i = 0; i <= SEGMENTS; i++) {
		const angle = (i / SEGMENTS) * Math.PI * 2;
		const swell = waves.reduce((sum, w) => sum + w.size * Math.sin(w.turns * angle + w.phase), 0);
		const top = low + (high - low) * (0.5 + (0.5 * swell) / total);
		const x = options.cx + Math.cos(angle) * options.radius;
		const z = options.cz + Math.sin(angle) * options.radius;
		positions.push(x, -1, z, x, top, z);
		if (i < SEGMENTS) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
	geometry.setIndex(index);
	return paint(geometry, shade(RED_700, SKY_HORIZON, options.haze));
}
