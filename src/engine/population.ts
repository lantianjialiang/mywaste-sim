import { ages, type AgeGroup, type AgeShares } from '../data/schema';
import { record, sum, fraction } from './math';

export function distributePopulation(total: number, shares: AgeShares) {
  return { total, byAge: record(ages, age => total * shares[age]) };
}

export function adjustAge(shares: AgeShares, target: AgeGroup, request: number, locked: readonly AgeGroup[] = []) {
  if (locked.includes(target)) return shares;
  const remaining = ages.filter(age => age !== target && !locked.includes(age));
  if (remaining.length === 0) return shares;
  const fixed = sum(locked.map(age => shares[age]));
  const desired = Math.min(1 - fixed, fraction(request));
  const available = sum(remaining.map(age => shares[age]));
  const next = { ...shares, [target]: desired };
  for (const age of remaining) {
    next[age] = (1 - fixed - desired) * (available ? shares[age] / available : 1 / remaining.length);
  }
  return next;
}

