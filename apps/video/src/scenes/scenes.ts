import type { ComponentType } from 'react';
import { BAR } from '../lib/time';
import { AnywhereScene } from './AnywhereScene';
import { ArchetypesScene } from './ArchetypesScene';
import { CalculatorScene } from './CalculatorScene';
import { HookScene } from './HookScene';
import { LogoScene } from './LogoScene';
import { NotebookScene } from './NotebookScene';
import { OutroScene } from './OutroScene';
import { PlannerScene } from './PlannerScene';
import { ReplaysScene } from './ReplaysScene';
import { TeamScene } from './TeamScene';
import { TeamSheetScene } from './TeamSheetScene';
import { TournamentsScene } from './TournamentsScene';
import { UsageScene } from './UsageScene';

/** The video's scenes in order, each a whole number of bars long. */
export const SCENES: Array<{ id: string; length: number; scene: ComponentType }> = [
	{ id: 'hook', length: 4 * BAR, scene: HookScene },
	{ id: 'logo', length: 2 * BAR, scene: LogoScene },
	{ id: 'team', length: 3 * BAR, scene: TeamScene },
	{ id: 'replays', length: 4 * BAR, scene: ReplaysScene },
	{ id: 'notebook', length: 5 * BAR, scene: NotebookScene },
	{ id: 'usage', length: 4 * BAR, scene: UsageScene },
	{ id: 'archetypes', length: 3 * BAR, scene: ArchetypesScene },
	{ id: 'planner', length: 5 * BAR, scene: PlannerScene },
	{ id: 'calculator', length: 4 * BAR, scene: CalculatorScene },
	{ id: 'tournaments', length: 3 * BAR, scene: TournamentsScene },
	{ id: 'team-sheet', length: 3 * BAR, scene: TeamSheetScene },
	{ id: 'anywhere', length: 3 * BAR, scene: AnywhereScene },
	{ id: 'outro', length: 3 * BAR, scene: OutroScene },
];
