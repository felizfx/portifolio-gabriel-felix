import { afterEach, describe, expect, test, vi } from 'vitest';
import { STOPS } from './content';
import {
	CUT_JUMP,
	DOOR_OPEN,
	followProgress,
	forward,
	frontDoorAngle,
	LEG_SCREENS,
	MAX_SCREENS,
	stopPose,
	tourPose,
	VIA,
	viewFor,
	type Pose
} from './path';
import { doorBetween, EYE_H, inward, room, slotCenter, walkable } from './plan';

const ASPECTS = [0.45, 0.6, 1, 16 / 9, 2.2];
const last = STOPS.length - 1;
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const indexOf = (id: string) => STOPS.findIndex((s) => s.id === id);
const walked = (a: Pose, b: Pose) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
/** Menor ângulo entre dois ângulos, sem contar voltas inteiras. */
const angleBetween = (a: number, b: number) =>
	Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
/** Índice de cada trecho: o trecho `i` vai da parada `i` à `i + 1`. */
const legs = STOPS.slice(1).map((_, i) => i);
const legName = (i: number) => `${STOPS[i].id} → ${STOPS[i + 1].id}`;
/** Yaw de quem atravessa a porta do trecho `i`, de frente para o cômodo de chegada; sem porta, null. */
function crossingYaw(i: number): number | null {
	const [from, to] = [STOPS[i].room, STOPS[i + 1].room];
	const door = doorBetween(from, to);
	if (!door) return null;
	const middle = (id: typeof from) => {
		if (id === 'fora') return door.line + 1; // a rua fica ao sul da porta da frente
		const r = room(id);
		return door.axis === 'z' ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2;
	};
	const way = Math.sign(middle(to) - middle(from));
	return door.axis === 'z' ? Math.atan2(0, -way) : Math.atan2(-way, 0);
}
const panels = STOPS.flatMap((stop, index) => (stop.slot ? [{ index, slot: stop.slot }] : []));

describe('paradas', () => {
	test('a fachada é vista da calçada, de frente para a porta', () => {
		const pose = stopPose(0, viewFor(1));
		const door = doorBetween('fora', 'entrada')!;
		expect(pose).toEqual({ x: door.center, y: EYE_H, z: 4.5, yaw: 0, pitch: -0.05 });
	});

	test('yaw cresce virando para a esquerda e pitch positivo olha para cima', () => {
		const at = { x: 0, y: 0, z: 0 };
		expect(forward({ ...at, yaw: 0, pitch: 0 }).z).toBeCloseTo(-1, 6);
		expect(forward({ ...at, yaw: Math.PI / 2, pitch: 0 }).x).toBeCloseTo(-1, 6);
		expect(forward({ ...at, yaw: 0, pitch: 0.3 }).y).toBeCloseTo(Math.sin(0.3), 6);
	});

	test('a tela em pé usa um campo de visão mais aberto', () => {
		expect(viewFor(1)).toEqual({ aspect: 1, vfov: 55 });
		expect(viewFor(0.99)).toEqual({ aspect: 0.99, vfov: 75 });
	});

	test.each(ASPECTS)('aspecto %f: em cada parada o painel inteiro está dentro da tela', (aspect) => {
		const view = viewFor(aspect);
		const tanV = Math.tan(rad(view.vfov) / 2);
		for (const { index, slot } of panels) {
			const pose = stopPose(index, view);
			const f = forward(pose);
			const right = { x: Math.cos(pose.yaw), z: -Math.sin(pose.yaw) };
			// cima = direita × frente
			const up = {
				x: -right.z * f.y,
				y: right.z * f.x - right.x * f.z,
				z: right.x * f.y
			};
			const c = slotCenter(slot);
			const n = inward(slot.side);
			for (const h of [-1, 1]) {
				for (const v of [-1, 1]) {
					const dx = c.x + (h * n.z * slot.width) / 2 - pose.x;
					const dy = c.y + (v * slot.height) / 2 - pose.y;
					const dz = c.z + (h * n.x * slot.width) / 2 - pose.z;
					const depth = dx * f.x + dy * f.y + dz * f.z;
					const across = dx * right.x + dz * right.z;
					const above = dx * up.x + dy * up.y + dz * up.z;
					expect(depth, slot.id).toBeGreaterThan(0);
					expect(Math.abs(across / depth), slot.id).toBeLessThanOrEqual(tanV * aspect);
					expect(Math.abs(above / depth), slot.id).toBeLessThanOrEqual(tanV);
				}
			}
		}
	});

	test.each(ASPECTS)(
		'aspecto %f: em cada parada a câmera olha para o centro do painel, de dentro do cômodo',
		(aspect) => {
			for (const { index, slot } of panels) {
				const pose = stopPose(index, viewFor(aspect));
				const c = slotCenter(slot);
				const [dx, dy, dz] = [c.x - pose.x, c.y - pose.y, c.z - pose.z];
				const f = forward(pose);
				const facing = (f.x * dx + f.y * dy + f.z * dz) / Math.hypot(dx, dy, dz);
				expect(facing, slot.id).toBeGreaterThan(0.9999);
				expect(walkable(pose.x, pose.z, 0.3), slot.id).toBe(true);
			}
		}
	);
});

describe('percurso', () => {
	test.each(ASPECTS)('aspecto %f: tourPose em s inteiro é exatamente a parada', (aspect) => {
		const view = viewFor(aspect);
		for (let i = 0; i <= last; i++) {
			const pose = tourPose(i, view);
			const stop = stopPose(i, view);
			for (const key of ['x', 'y', 'z', 'yaw', 'pitch'] as const) {
				expect(pose[key], `${STOPS[i].id}.${key}`).toBeCloseTo(stop[key], 9);
			}
		}
	});

	test.each(ASPECTS)('aspecto %f: o caminho inteiro é andável e nunca dá NaN', (aspect) => {
		const view = viewFor(aspect);
		for (let s = 0; s <= last; s += 0.005) {
			const p = tourPose(s, view);
			expect(Number.isFinite(p.x + p.y + p.z + p.yaw + p.pitch), `s=${s}`).toBe(true);
			expect(walkable(p.x, p.z, 0.25), `s=${s}`).toBe(true);
			expect(p.y).toBeCloseTo(EYE_H, 6);
		}
	});

	test.each(ASPECTS)(
		'aspecto %f: é contínuo: passos de 0.002 movem menos de 0.08 m e viram menos de 0.06 rad',
		(aspect) => {
			const view = viewFor(aspect);
			let before = tourPose(0, view);
			for (let k = 1; k <= last * 500; k++) {
				const now = tourPose(k / 500, view);
				expect(walked(before, now), `s=${k / 500}`).toBeLessThan(0.08);
				expect(angleBetween(before.yaw, now.yaw), `yaw s=${k / 500}`).toBeLessThan(0.06);
				expect(angleBetween(before.pitch, now.pitch), `pitch s=${k / 500}`).toBeLessThan(0.06);
				before = now;
			}
		}
	);

	test('acompanha a rolagem o tempo todo, sem trechos parados', () => {
		const view = viewFor(16 / 9);
		for (let k = 0; k <= 95; k++) {
			const s = k / 100;
			expect(walked(tourPose(s, view), tourPose(s + 0.05, view)), `s=${s}`).toBeGreaterThan(0.01);
		}
	});

	test.each(ASPECTS)('aspecto %f: ao passar por uma porta olha reto para dentro do cômodo seguinte', (aspect) => {
		const view = viewFor(aspect);
		for (const i of legs) {
			const yaw = crossingYaw(i);
			if (yaw === null) continue;
			const { axis, line } = doorBetween(STOPS[i].room, STOPS[i + 1].room)!;
			const side = (t: number) => Math.sign(tourPose(i + t, view)[axis] - line);
			let t = 0;
			while (side(t) === side(0)) t += 0.001;
			const pose = tourPose(i + t, view);
			expect(angleBetween(pose.yaw, yaw), legName(i)).toBeLessThan(rad(2));
			expect(Math.abs(pose.pitch), legName(i)).toBeLessThan(rad(1));
		}
	});

	test.each(ASPECTS)('aspecto %f: em cada trecho a câmera só vira o necessário: parede, porta, parede', (aspect) => {
		const view = viewFor(aspect);
		for (const i of legs) {
			const yaws = [stopPose(i, view).yaw, crossingYaw(i), stopPose(i + 1, view).yaw].filter(
				(yaw) => yaw !== null
			);
			const needed = yaws
				.slice(1)
				.reduce((sum, yaw, k) => sum + angleBetween(yaws[k], yaw), 0);
			let turned = 0;
			for (let k = 0; k < 500; k++) {
				turned += Math.abs(
					tourPose(i + (k + 1) / 500, view).yaw - tourPose(i + k / 500, view).yaw
				);
			}
			expect(turned, legName(i)).toBeLessThanOrEqual(needed + rad(10));
		}
	});

	test.each(ASPECTS)(
		'aspecto %f: dois centésimos de tela de rolagem viram no máximo 5° e andam no máximo 0.14 m',
		(aspect) => {
			const view = viewFor(aspect);
			for (const i of legs) {
				const step = 0.02 / LEG_SCREENS[i];
				for (let k = 0; k <= 400; k++) {
					const s = i + ((1 - step) * k) / 400;
					const [a, b] = [tourPose(s, view), tourPose(s + step, view)];
					const where = `${legName(i)} s=${s}`;
					expect(Math.abs(b.yaw - a.yaw), where).toBeLessThanOrEqual(rad(5));
					expect(walked(a, b), where).toBeLessThanOrEqual(0.14);
				}
			}
		}
	);

	test.each(ASPECTS)(
		'aspecto %f: perto de cada parada a vista fica firme para a leitura, sem travar',
		(aspect) => {
			const view = viewFor(aspect);
			for (const i of legs) {
				for (let k = 0; k <= 20; k++) {
					const t = k / 200;
					for (const [stop, s] of [
						[i, i + t],
						[i + 1, i + 1 - t]
					]) {
						const [at, pose] = [stopPose(stop, view), tourPose(s, view)];
						const where = `${legName(i)} s=${s}`;
						expect(walked(at, pose), where).toBeLessThanOrEqual(0.15);
						expect(Math.abs(at.yaw - pose.yaw), where).toBeLessThanOrEqual(rad(2));
						expect(Math.abs(at.pitch - pose.pitch), where).toBeLessThanOrEqual(rad(2));
					}
				}
				for (let k = 0; k < 100; k++) {
					const s = i + k / 100;
					expect(walked(tourPose(s, view), tourPose(s + 0.01, view)), `s=${s}`).toBeGreaterThan(0);
				}
			}
		}
	);

	test('uma meia-volta gira sempre para o mesmo lado, em qualquer tela', () => {
		for (const i of legs) {
			const turns = Array.from({ length: 201 }, (_, k) => {
				const view = viewFor(0.4 + k / 100);
				return stopPose(i + 1, view).yaw - stopPose(i, view).yaw;
			});
			for (const turn of turns) expect(turn, legName(i)).toBeCloseTo(turns[0], 9);
		}
		// fatos → skills dá meia-volta exata: o caso em que um arredondamento decidiria o lado
		const from = indexOf('fatos');
		const view = viewFor(1);
		expect(angleBetween(stopPose(from, view).yaw, crossingYaw(from)!)).toBeCloseTo(Math.PI, 9);
	});

	test.each([
		['membros-1', 'membros-2'],
		['empresa-0', 'empresa-1']
	])('entre dois painéis da mesma parede (%s → %s) a câmera continua de frente para a parede', (a, b) => {
		const from = indexOf(a);
		expect(indexOf(b)).toBe(from + 1);
		for (const aspect of ASPECTS) {
			const view = viewFor(aspect);
			for (let k = 0; k <= 100; k++) {
				const { yaw } = tourPose(from + k / 100, view);
				expect(angleBetween(yaw, stopPose(from, view).yaw)).toBeLessThanOrEqual(0.3);
				expect(angleBetween(yaw, stopPose(from + 1, view).yaw)).toBeLessThanOrEqual(0.3);
			}
		}
	});

	test('fora do intervalo, prende na primeira e na última parada', () => {
		const view = viewFor(1);
		expect(tourPose(-3, view)).toEqual(tourPose(0, view));
		expect(tourPose(last + 3, view)).toEqual(tourPose(last, view));
		expect(tourPose(NaN, view)).toEqual(tourPose(0, view));
	});

	test('trocar o tamanho da tela troca o percurso, e voltar o recupera', () => {
		const wide = tourPose(1.5, viewFor(16 / 9));
		expect(tourPose(1.5, viewFor(0.45))).not.toEqual(wide);
		expect(tourPose(1.5, viewFor(16 / 9))).toEqual(wide);
	});
});

test('cada chave de VIA é um par de paradas seguidas do percurso', () => {
	const pairs = legs.map((i) => `${STOPS[i].id}>${STOPS[i + 1].id}`);
	for (const key of Object.keys(VIA)) expect(pairs).toContain(key);
});

describe('LEG_SCREENS', () => {
	test('cada trecho tem de 1 até o máximo de telas de rolagem, e a última parada tem 1', () => {
		expect(LEG_SCREENS).toHaveLength(STOPS.length);
		for (const screens of LEG_SCREENS) {
			expect(screens).toBeGreaterThanOrEqual(1);
			expect(screens).toBeLessThanOrEqual(MAX_SCREENS);
			expect(screens).toBeCloseTo(Math.round(screens * 100) / 100, 9);
		}
		expect(LEG_SCREENS[last]).toBe(1);
	});

	test('o percurso inteiro cabe em 28 telas', () => {
		expect(LEG_SCREENS.reduce((sum, screens) => sum + screens, 0)).toBeLessThanOrEqual(28);
	});

	test('quem anda e vira mais ganha mais rolagem', () => {
		// meia-volta e troca de cômodo contra um passo de lado diante da mesma parede
		expect(LEG_SCREENS[indexOf('fatos')]).toBeGreaterThan(LEG_SCREENS[indexOf('membros-1')]);
	});
});

describe('percurso com outras paradas', () => {
	afterEach(() => {
		vi.doUnmock('./content');
		vi.resetModules();
	});

	async function pathWith(ids: string[]) {
		vi.resetModules();
		vi.doMock('./content', () => ({ STOPS: ids.map((id) => STOPS[indexOf(id)]) }));
		return import('./path');
	}

	test('duas paradas no mesmo lugar não geram NaN', async () => {
		const path = await pathWith(['fachada', 'entrada', 'entrada']);
		const view = path.viewFor(1);
		const stop = path.stopPose(1, view);
		for (let s = 1; s <= 2; s += 0.05) {
			const pose = path.tourPose(s, view);
			// toBeCloseTo falha com NaN
			for (const key of ['x', 'y', 'z', 'yaw', 'pitch'] as const) {
				expect(pose[key], `${key} s=${s}`).toBeCloseTo(stop[key], 9);
			}
		}
	});

	test('cômodos sem porta entre eles dão um erro claro', async () => {
		// LEG_SCREENS percorre a casa ao carregar o módulo: o erro já aparece aí
		await expect(pathWith(['fachada', 'skills'])).rejects.toThrow(/porta.*fachada.*skills/);
	});
});

describe('porta da frente e suavização', () => {
	test('a porta da frente já está toda aberta quando a câmera chega nela', () => {
		for (const aspect of ASPECTS) {
			for (let s = 0; s <= 1; s += 0.01) {
				if (tourPose(s, viewFor(aspect)).z < 1) {
					expect(frontDoorAngle(s), `s=${s}`).toBeCloseTo(DOOR_OPEN, 6);
				}
			}
		}
		expect(frontDoorAngle(0)).toBe(0);
		expect(frontDoorAngle(0.25)).toBeCloseTo(DOOR_OPEN / 2, 6);
	});

	test('followProgress: no primeiro quadro já está no destino; depois se aproxima sem passar', () => {
		expect(followProgress(null, 7.3, 0.016)).toBe(7.3);
		const next = followProgress(2, 3, 0.016);
		expect(next).toBeGreaterThan(2);
		expect(next).toBeLessThan(3);
		expect(followProgress(2, 3, 10)).toBeCloseTo(3, 3);
	});

	test.each([1, -1])('followProgress: salto maior que CUT_JUMP é um corte; até ele, desliza (sentido %i)', (way) => {
		const from = 6;
		const far = from + way * (CUT_JUMP + 0.01);
		expect(followProgress(from, far, 0.016)).toBe(far);
		const near = from + way * CUT_JUMP;
		const next = followProgress(from, near, 0.016);
		expect(Math.abs(next - from)).toBeGreaterThan(0);
		expect(Math.abs(next - from)).toBeLessThan(CUT_JUMP / 2);
		// a parada vizinha é sempre um deslize
		expect(CUT_JUMP).toBeGreaterThan(1);
	});

	test('followProgress: leva uns 0.2 s para cobrir dois terços da distância, escondendo os degraus da roda', () => {
		expect(followProgress(0, 1, 0.2)).toBeCloseTo(1 - Math.exp(-1), 6);
	});
});
