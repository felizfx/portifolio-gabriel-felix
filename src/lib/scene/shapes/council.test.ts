import { expect, test } from 'vitest';
import { council } from '../../content/council';
import { COUNCIL_PALETTE, COUNCIL_SPRITES, councilVoxels } from './council';

test('cada membro do conselho tem um desenho próprio', () => {
	for (const member of council.members) expect(COUNCIL_SPRITES[member.id], member.id).toBeDefined();
	const drawings = council.members.map((m) => COUNCIL_SPRITES[m.id].join('\n'));
	expect(new Set(drawings).size).toBe(council.members.length);
});

test('os desenhos são quadrados de 9 por 9 e só usam cores da paleta', () => {
	for (const [id, rows] of Object.entries(COUNCIL_SPRITES)) {
		expect(rows, id).toHaveLength(9);
		for (const row of rows) {
			expect(row.length, id).toBe(9);
			for (const char of row) if (char !== '.') expect(COUNCIL_PALETTE[char], `${id}: ${char}`).toBeDefined();
		}
	}
});

test('os voxels de um membro ficam centrados na origem, para girar no próprio eixo', () => {
	for (const member of council.members) {
		const voxels = councilVoxels(member.id);
		expect(voxels.length, member.id).toBeGreaterThan(20);
		const xs = voxels.map((v) => v.x);
		const ys = voxels.map((v) => v.y);
		expect(Math.min(...xs), member.id).toBeGreaterThanOrEqual(-4.5);
		expect(Math.max(...xs), member.id).toBeLessThanOrEqual(4.5);
		expect(Math.min(...ys), member.id).toBeGreaterThanOrEqual(-4.5);
		expect(Math.max(...ys), member.id).toBeLessThanOrEqual(4.5);
	}
});
