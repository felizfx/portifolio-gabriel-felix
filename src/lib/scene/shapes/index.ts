import type { Shape, ShapeId } from '../types';
import { code } from './code';
import { cube } from './cube';
import { eye } from './eye';
import { stairs } from './stairs';

export const SHAPES: Record<ShapeId, Shape> = { eye, code, stairs, cube };

/** Forma mostrada em cada seção da página, na ordem das seções. */
export const SECTION_SHAPES: ShapeId[] = ['eye', 'code', 'stairs', 'cube', 'eye'];

export { EYE_HALF_HEIGHT, EYE_PALETTE, EYE_ROWS } from './eye';
