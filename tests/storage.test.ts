import { expect, test } from 'vitest';
import { newScenario } from '../src/data/scenario';
import { parseSnapshot } from '../src/store/storage';

test('migrates a valid v1 file and rejects duplicates, invalid shares and newer versions', () => {
  const exportedAt = '2026-12-19T00:00:00.000Z';
  const base = newScenario('shanghai', 'first', 'Sample', exportedAt);
  const legacy = { app: 'wastesim', schemaVersion: 1, exportedAt, scenarios: [{ ...base, schemaVersion: 1 }], settings: { language: 'en', currentId: 'first' } };
  const migrated = parseSnapshot(legacy);
  expect(migrated.scenarios[0].schemaVersion).toBe(2);
  expect(migrated.settings.language).toBe('en');
  expect(() => parseSnapshot({ ...migrated, scenarios: [base, base] })).toThrow('Duplicate scenario ID');
  expect(() => parseSnapshot({ ...migrated, scenarios: [{ ...base, overrides: { ageShares: { child: 1, adult: 1, elder: 1 } } }] })).toThrow('Shares must sum to 1');
  expect(() => parseSnapshot({ ...migrated, schemaVersion: 100 })).toThrow();
});

