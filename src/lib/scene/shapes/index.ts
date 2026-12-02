import type { Shape, ShapeId } from '../types';
import { envelope } from './envelope';
import { eye } from './eye';
import { laptop } from './laptop';
import { stack } from './stack';
import { stairs } from './stairs';

export const SHAPES: Record<ShapeId, Shape> = { eye, laptop, stairs, stack, envelope };

export { EYE_CELLS, EYE_HALF_HEIGHT, EYE_SIZE, IRIS_Z, PUPIL_RADIUS, type EyeCell } from './eye';
