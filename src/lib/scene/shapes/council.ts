import type { MemberId } from '../../content/council';
import type { Voxel } from '../types';
import { sprite } from './build';
import { CREAM, CREAM_SHADE, RED_300, RED_400 } from './colors';

/** Cores dos desenhos: # claro, s sombra do claro, o vermelho claro, x vermelho. */
export const COUNCIL_PALETTE: Record<string, string> = { '#': CREAM, s: CREAM_SHADE, o: RED_300, x: RED_400 };

/** Um desenho de 9×9 por membro do conselho. Linha 0 é o topo. */
export const COUNCIL_SPRITES: Record<MemberId, string[]> = {
	// lupa: procura o que quebra
	cetico: [
		'..###....',
		'.#ooo#...',
		'#ooooo#..',
		'#ooooo#..',
		'#ooooo#..',
		'.#ooo#...',
		'..####...',
		'.....ss..',
		'......ss.'
	],
	// interrogação: é o problema certo?
	questionador: [
		'..#####..',
		'.##...##.',
		'.##...##.',
		'.....##..',
		'....##...',
		'...##....',
		'...##....',
		'.........',
		'...oo....'
	],
	// sirene: quem está de plantão
	plantonista: [
		'....#....',
		'.#..#..#.',
		'..#...#..',
		'...ooo...',
		'..oo#oo..',
		'..o#ooo..',
		'..ooooo..',
		'.#######.',
		'.sssssss.'
	],
	// picareta: garimpa o código
	garimpeiro: [
		'.#####...',
		'#...####.',
		'.....###.',
		'....oo.##',
		'...oo...#',
		'..oo.....',
		'.oo......',
		'oo.......',
		'o........'
	],
	// broto: acabou de chegar
	novato: [
		'.##...##.',
		'####.####',
		'.#######.',
		'..##.##..',
		'....#....',
		'....#....',
		'..ooooo..',
		'..ooooo..',
		'...xxx...'
	],
	// selo com visto: prova ou derruba
	verificador: [
		'ooooooooo',
		'o.......o',
		'o.....#.o',
		'o....##.o',
		'o.#.##..o',
		'o.###...o',
		'o..#....o',
		'o.......o',
		'ooooooooo'
	]
};

const SIZE = 9;
const DEPTH = 2;

/** Voxels do desenho de um membro, centrados na origem. */
export function councilVoxels(id: MemberId): Voxel[] {
	return sprite(-SIZE / 2, -SIZE / 2, -DEPTH / 2, COUNCIL_SPRITES[id], COUNCIL_PALETTE, DEPTH);
}
