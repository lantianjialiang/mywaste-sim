import { units } from '../data/constants';
import { posterReferences as reference } from '../data/posterEquivalents';

export function posterEquivalents(dailyWasteTonnes: number, dailyTrucks: number, dailyIncineratedTonnes: number) {
  const annualReferenceCapacity = reference.incineratorCapacity.value * reference.incineratorOperatingDays.value;
  return {
    hamburgers: dailyWasteTonnes * units.gramsPerTonne / reference.burgerGrams.value,
    collectionShifts: dailyTrucks * reference.collectionCrew.value,
    incinerationStaff: dailyIncineratedTonnes * units.daysPerYear / annualReferenceCapacity * reference.incineratorStaff.value,
  };
}
