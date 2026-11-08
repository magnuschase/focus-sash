import moves from '../data/moves.json';
import type { IMoveData } from '../model/MoveData.interface';

export const MOVES = moves as unknown as Record<string, IMoveData>;
