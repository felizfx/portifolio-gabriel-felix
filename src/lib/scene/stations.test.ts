import { expect, test } from 'vitest';
import { SHAPES } from './shapes/index';
import { COUNCIL_STATION, MAT, STATIONS } from './stations';

test('há uma estação por seção, com o olho grande na primeira', () => {
	expect(STATIONS).toHaveLength(6);
	expect(STATIONS[0].prop).toBeNull();
	expect(STATIONS[0].mascotScale).toBe(1);
	expect(STATIONS.slice(1).map((s) => s.prop)).toEqual(['laptop', 'stairs', null, 'stack', 'envelope']);
});

test('no conselho o olho fica no centro do enquadramento, de frente para a câmera', () => {
	const station = STATIONS[COUNCIL_STATION];
	expect(station.prop).toBeNull();
	expect(station.mascot.x).toBe(station.target.x);
	expect(station.mascot.y).toBe(station.target.y);
	expect(station.camera.x).toBe(station.target.x);
});

test('os tapetes das estações não se sobrepõem', () => {
	for (let i = 1; i < STATIONS.length; i++) {
		expect(STATIONS[i].center.x - STATIONS[i - 1].center.x).toBeGreaterThan(MAT.width);
	}
});

test('o olho nunca fica dentro do objeto da estação', () => {
	for (const station of STATIONS) {
		if (!station.prop) continue;
		const halfW = (21 * station.mascotScale) / 2;
		const halfH = (13 * station.mascotScale) / 2;
		const { voxels, unit } = SHAPES[station.prop];
		const hit = voxels.some(
			(v) =>
				Math.abs(v.x * unit - station.mascot.x) < halfW &&
				Math.abs(v.y * unit - station.mascot.y) < halfH &&
				Math.abs(v.z * unit - station.mascot.z) < 2.5
		);
		expect(hit, station.prop).toBe(false);
	}
});
