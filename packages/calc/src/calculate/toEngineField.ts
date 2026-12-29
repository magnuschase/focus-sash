import { Side } from '../engine/engine';
import type { ICalcField } from '../model/CalcField.interface';
import type { ICalcSideField } from '../model/CalcSideField.interface';

const NEITHER = [false, false];

/** The page's Field(): the side indexes follow it, some effects count for the opposite side. */
export const toEngineField = ({
	format,
	gravity,
	neutralizingGas,
	sides: [left, right],
	...field
}: ICalcField) => {
	let { weather, terrain } = field;
	const both = (read: (side: ICalcSideField) => boolean) => [read(left), read(right)];
	const opposite = (read: (side: ICalcSideField) => boolean) => [read(right), read(left)];
	const unlessGas = <TValue>(value: TValue) => (neutralizingGas ? [] : value);

	const spikes = [left.spikes, right.spikes];
	const tailwind = both((side) => side.tailwind);
	const friendGuard = unlessGas(both((side) => side.friendGuard)) as boolean[];
	const steelySpirit = unlessGas(opposite((side) => side.steelySpirit)) as boolean[];
	const stealthRock = both((side) => side.stealthRock);
	const reflect = both((side) => side.reflect);
	const lightScreen = both((side) => side.lightScreen);
	const helpingHand = opposite((side) => side.helpingHand);
	const protect = both((side) => side.protect);
	const saltCure = both((side) => side.saltCure);
	const auroraVeil = both((side) => side.auroraVeil);
	const charge = opposite((side) => side.charge);
	const leechSeed = both((side) => side.leechSeed);
	const ingrain = both((side) => side.ingrain);
	const curse = both((side) => side.curse);
	const binding = both((side) => side.binding);
	const aquaRing = both((side) => side.aquaRing);
	const flashFireBoost = opposite((side) => side.flashFireBoost);
	const singleTarget = opposite((side) => side.singleTarget);

	return {
		getNeutralGas: () => neutralizingGas,
		getTailwind: (index: number) => tailwind[index],
		getWeather: () => weather,
		getTerrain: () => terrain,
		getSwamp: () => false,
		clearWeather: () => {
			weather = '';
		},
		clearTerrain: () => {
			terrain = '';
		},
		getSide: (index: number) =>
			new Side(
				format,
				terrain,
				weather,
				gravity,
				stealthRock[index],
				spikes[index],
				reflect[index],
				lightScreen[index],
				NEITHER[index],
				helpingHand[index],
				friendGuard[index],
				NEITHER[index],
				protect[index],
				NEITHER[index],
				steelySpirit[index],
				neutralizingGas,
				NEITHER[index],
				NEITHER[index],
				NEITHER[index],
				tailwind[index],
				saltCure[index],
				auroraVeil[index],
				NEITHER[index],
				NEITHER[index],
				NEITHER[index],
				NEITHER[index],
				charge[index],
				leechSeed[index],
				ingrain[index],
				curse[index],
				binding[index],
				aquaRing[index],
				NEITHER[index],
				flashFireBoost[index],
				singleTarget[index]
			) as unknown as { isLeechSeed: boolean },
	};
};
