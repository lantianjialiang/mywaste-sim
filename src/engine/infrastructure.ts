import { units } from '../data/constants';
import type { TechValues } from '../data/scenario';
import type { Energy } from './energy';
import type { Flows } from './treatment';

export function infrastructure(flows: Flows, energy: Energy, tech: TechValues, household?: number) {
  const landfilled = flows.feedMass.sanitaryLandfill + flows.feedMass.controlledDump + flows.landfilledBottomAsh;
  const landfillM3PerDay = landfilled / tech.landfillDensity;
  return {
    trucks: Math.ceil(flows.collected / (tech.truckCapacity * tech.truckTrips)),
    landfillM3PerDay,
    landfillAreaHaPerYear: landfillM3PerDay * units.daysPerYear / tech.landfillHeight / units.squareMetersPerHectare,
    wtePlants: Math.ceil(flows.feedMass.incineration * units.daysPerYear / (tech.wteCapacity * tech.wteDays)),
    householdsPowered: household ? energy.recoveredKWh.total * units.daysPerYear / household : undefined,
  };
}

