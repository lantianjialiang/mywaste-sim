import { units } from '../data/constants';
import { ages, type AgeShares } from '../data/schema';
import { record, sum } from './math';

export function ageCalibratedRates(base: number, baseline: AgeShares, actual: AgeShares, factors: AgeShares) {
  const reference = sum(ages.map(age => baseline[age] * factors[age]));
  const rates = record(ages, age => base * factors[age] / reference);
  const average = ages.every(age => baseline[age] === actual[age])
    ? base
    : sum(ages.map(age => actual[age] * rates[age]));
  return { ...rates, average };
}

export function generation(population: number, perCapita: number) {
  const day = population * perCapita / units.kilogramsPerTonne;
  return {
    day,
    week: day * units.daysPerWeek,
    month: day * (units.daysPerYear / units.monthsPerYear),
    year: day * units.daysPerYear,
  };
}

