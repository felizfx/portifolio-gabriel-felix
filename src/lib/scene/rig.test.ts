import { describe, expect, test } from 'vitest';
import { assembly, cameraPose, mascotPose, type CameraPose, type MascotPose } from './rig';
import { STATIONS } from './stations';

const cam = (): CameraPose => ({ x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 });
const mas = (): MascotPose => ({ x: 0, y: 0, z: 0, scale: 0 });
const last = STATIONS.length - 1;

describe('cameraPose', () => {
	test.each(STATIONS.map((_, i) => i))('parada na estação %i, a câmera está no ponto definido para ela', (i) => {
		const s = STATIONS[i];
		const pose = cameraPose(i, cam());
		expect(pose.x).toBeCloseTo(s.center.x + s.camera.x, 6);
		expect(pose.y).toBeCloseTo(s.center.y + s.camera.y, 6);
		expect(pose.z).toBeCloseTo(s.center.z + s.camera.z, 6);
		expect(pose.tx).toBeCloseTo(s.center.x + s.target.x, 6);
		expect(pose.ty).toBeCloseTo(s.center.y + s.target.y, 6);
	});

	test('acompanha a rolagem o tempo todo, sem trechos parados nem arrancadas', () => {
		const steps: number[] = [];
		for (let i = 0; i < last * 10; i++) {
			steps.push(cameraPose((i + 1) / 10, cam()).x - cameraPose(i / 10, cam()).x);
		}
		expect(Math.min(...steps)).toBeGreaterThan(0);
		// a saída do topo e a chegada no fim são mais suaves; no meio a velocidade é parelha
		const cruise = steps.slice(3, -3);
		expect(Math.max(...cruise) / Math.min(...cruise)).toBeLessThan(2);
	});

	test('no meio do caminho está entre as duas estações e voa mais alto', () => {
		const a = cameraPose(0, cam());
		const b = cameraPose(1, cam());
		const mid = cameraPose(0.5, cam());
		expect(mid.x).toBeGreaterThan(Math.min(a.x, b.x));
		expect(mid.x).toBeLessThan(Math.max(a.x, b.x));
		expect(mid.y).toBeGreaterThan((a.y + b.y) / 2);
	});

	test.each([
		[-3, 0],
		[99, last],
		[Number.NaN, 0]
	])('posição %d é tratada como %d', (position, clamped) => {
		expect(cameraPose(position, cam())).toEqual(cameraPose(clamped, cam()));
	});

	test('escreve em out e devolve o mesmo objeto', () => {
		const out = cam();
		expect(cameraPose(1.3, out)).toBe(out);
	});
});

describe('mascotPose', () => {
	test.each(STATIONS.map((_, i) => i))('na estação %i o olho está no lugar e tamanho definidos', (i) => {
		const s = STATIONS[i];
		const pose = mascotPose(i, mas());
		expect(pose.x).toBeCloseTo(s.center.x + s.mascot.x, 6);
		expect(pose.y).toBeCloseTo(s.center.y + s.mascot.y, 6);
		expect(pose.scale).toBeCloseTo(s.mascotScale, 6);
	});

	test('viaja em arco entre as estações, sem encostar no chão', () => {
		for (let p = 0; p <= last; p += 0.05) expect(mascotPose(p, mas()).y).toBeGreaterThan(3);
		const a = mascotPose(1, mas());
		const b = mascotPose(2, mas());
		expect(mascotPose(1.5, mas()).y).toBeGreaterThan((a.y + b.y) / 2);
	});

	test('posição inválida vira início', () => {
		expect(mascotPose(Number.NaN, mas())).toEqual(mascotPose(0, mas()));
	});
});

describe('assembly', () => {
	test('o objeto está montado perto da estação e solto longe dela', () => {
		expect(assembly(2, 2)).toBe(1);
		expect(assembly(2.25, 2)).toBe(1);
		expect(assembly(1.75, 2)).toBe(1);
		expect(assembly(1.1, 2)).toBe(0);
		expect(assembly(3, 2)).toBe(0);
	});

	test('monta aos poucos conforme a câmera chega', () => {
		let previous = 0;
		for (let p = 1; p <= 2; p += 0.05) {
			const now = assembly(p, 2);
			expect(now).toBeGreaterThanOrEqual(previous);
			previous = now;
		}
		expect(assembly(1.5, 2)).toBeGreaterThan(0);
		expect(assembly(1.5, 2)).toBeLessThan(1);
	});

	test('posição inválida: desmontado', () => {
		expect(assembly(Number.NaN, 2)).toBe(0);
	});
});
