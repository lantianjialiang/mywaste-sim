import { recyclables, organics } from '../data/components';
import { shareTolerance, type Composition, type TreatmentMix } from '../data/schema';
import { sum } from './math';

export type WarningCode = 'recyclingLimit' | 'biologicalLimit' | 'chinaLhv' | 'incomeLhv' | 'chinaNetKWh' | 'combined';
export type Warning = { severity: 'error' | 'warning'; code: WarningCode; region?: string };

export function validate(composition: Composition, mix: TreatmentMix, collected: number): Warning[] {
  const warnings: Warning[] = [];
  if (collected === 0) return warnings;
  const tolerance = shareTolerance * Math.max(1, collected);
  if (collected * mix.recycling > collected * sum(recyclables.map(key => composition[key])) + tolerance) {
    warnings.push({ severity: 'error', code: 'recyclingLimit' });
  }
  if (collected * mix.biological > collected * sum(organics.map(key => composition[key])) + tolerance) {
    warnings.push({ severity: 'error', code: 'biologicalLimit' });
  }
  return warnings;
}
export function canExport(warnings: Warning[]) {
  return warnings.every(warning => warning.severity !== 'error');
}

