import type { DataPoint } from '../data/schema';
import type { UncertaintyCase } from '../data/scenario';

export function record<K extends string, V>(keys: readonly K[], compute: (key: K) => V) {
  return Object.fromEntries(keys.map(key => [key, compute(key)])) as Record<K, V>;
}

export const sum = (values: Iterable<number>) => {
  let result = 0;
  for (const value of values) result += value;
  return result;
};

export function fraction(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function normalize<K extends string>(keys: readonly K[], values: Record<K, number>) {
  const total = sum(keys.map(key => Math.max(0, values[key])));
  return record(keys, key => total > 0 ? Math.max(0, values[key]) / total : 1 / keys.length);
}

export function estimate(point: DataPoint, choice: UncertaintyCase) {
  if (choice === 'base' || !point.range) return point.value;
  return point.range[choice === 'low' ? 0 : 1];
}

export function combine<T>(values: T[], mergeNumbers: (values: number[]) => number): T {
  const sample = values[0];
  if (typeof sample === 'number') return mergeNumbers(values as number[]) as T;
  if (sample && typeof sample === 'object') {
    const entries = Object.keys(sample).map(key => [
      key, combine(values.map(value => (value as Record<string, unknown> | undefined)?.[key]), mergeNumbers),
    ]);
    return Object.fromEntries(entries) as T;
  }
  const numeric = values.filter((value): value is T & number => typeof value === 'number');
  return numeric.length ? mergeNumbers(numeric) as T : sample;
}

